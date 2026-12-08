package services

import (
	"archive/zip"
	"context"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"log/slog"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"time"

	"kapital/backend/models"
)

// A chapter's world as one zip downloaded into the instance's saves (issue
// 387). Everything it writes goes through an os.Root on the instance folder:
//
//	<instance>/kapital-world-download/<sha256>.zip   the zip, resumed by Range
//	<instance>/kapital-world-download/unpack/<save>/ the zip unpacked
//	<instance>/<game>/saves/<save>/                  the save
//
// The staging folder sits beside the game folder, on the same volume, so
// placing the save is a rename. The zip is unpacked only once its size and
// SHA-256 match the manifest, and only entries under the one top folder named
// after the save, as plain files and folders, are written. A save already
// there is renamed to a backup folder beside it, never deleted.

// EventWorldDownload is the Wails event carrying a models.WorldDownloadProgress.
const EventWorldDownload = "world:download"

const (
	worldStaging = "kapital-world-download"
	worldUnpack  = worldStaging + "/unpack"
	// worldMaxBytes bounds the zip a manifest may name.
	worldMaxBytes = 64 << 30
	// worldMaxUnpacked and worldMaxEntries bound what a zip may unpack to.
	worldMaxUnpacked = 160 << 30
	worldMaxEntries  = 1_000_000
	worldAttempts    = 3
)

var sha256Shape = regexp.MustCompile(`^[0-9a-f]{64}$`)

// checkWorld holds a chapter's world to what a manifest may say: an https zip
// on an allowlisted host with no query or fragment, its SHA-256 and size, on a
// chapter whose name can be a save folder.
func checkWorld(field, chapterName string, w models.WorldDownload) error {
	if err := checkURL(field+".url", w.URL); err != nil {
		return err
	}
	u, err := url.Parse(w.URL)
	if err != nil {
		return fmt.Errorf("manifest: %s.url: %w", field, err)
	}
	if u.RawQuery != "" || u.Fragment != "" || strings.Contains(w.URL, "#") {
		return fmt.Errorf("manifest: %s.url: %q carries a query or a fragment", field, w.URL)
	}
	if !strings.HasSuffix(u.Path, ".zip") || path.Clean(u.Path) != u.Path || strings.Contains(u.Path, "//") {
		return fmt.Errorf("manifest: %s.url: %q is not a plain path ending in .zip", field, w.URL)
	}
	if !sha256Shape.MatchString(w.SHA256) {
		return fmt.Errorf("manifest: %s.sha256 is not a lowercase SHA-256", field)
	}
	if w.Bytes <= 0 || w.Bytes > worldMaxBytes {
		return fmt.Errorf("manifest: %s.bytes %d is outside 1 to %d", field, w.Bytes, int64(worldMaxBytes))
	}
	if !prismZipChapterName.MatchString(chapterName) {
		return fmt.Errorf("manifest: %s: chapter name %q cannot be a save folder", field, chapterName)
	}
	return nil
}

// WorldSource downloads world zips. Every request is a GET on the manifest's
// host, over https, with no redirect followed.
type WorldSource struct {
	client *http.Client
	// stall and backoff are fields so a test does not wait them out.
	stall   time.Duration
	backoff time.Duration
}

// NewWorldSource is the source the app uses.
func NewWorldSource() *WorldSource {
	return NewWorldSourceWith(&http.Client{Transport: downloadTransport})
}

// NewWorldSourceWith reads through the given client, a test server's for one,
// with redirects turned off on it.
func NewWorldSourceWith(client *http.Client) *WorldSource {
	client.CheckRedirect = func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }
	return &WorldSource{client: client, stall: dhStall, backoff: 2 * time.Second}
}

// WorldDownloadRequest is one download.
type WorldDownloadRequest struct {
	// InstanceDir is the chapter's instance folder, the one holding instance.cfg.
	InstanceDir string
	// Save is the save's folder name, the chapter's name, checked by checkWorld.
	Save  string
	World models.WorldDownload
	// Progress hears each phase and the bytes so far.
	Progress func(phase string, received, total int64)
	// BeforePlace is asked just before the save moves into saves/; an error
	// stops there and keeps the download.
	BeforePlace func() error
	// Now names the backup of a save already there.
	Now time.Time
}

// WorldSave is the save's folder in the instance, "" without a game folder.
func WorldSave(instanceDir, save string) string {
	game := gameFolder(instanceDir)
	if game == "" {
		return ""
	}
	return filepath.Join(game, "saves", save)
}

// WorldPartialBytes is what an interrupted download of this zip left.
func WorldPartialBytes(instanceDir string, w models.WorldDownload) int64 {
	fi, err := os.Lstat(filepath.Join(instanceDir, worldZipName(w)))
	if err != nil || !fi.Mode().IsRegular() || fi.Size() > w.Bytes {
		return 0
	}
	return fi.Size()
}

func worldZipName(w models.WorldDownload) string {
	return filepath.Join(worldStaging, w.SHA256+".zip")
}

// Download fetches what the staged zip lacks, checks it, unpacks it and puts
// the save in place.
func (s *WorldSource) Download(ctx context.Context, req WorldDownloadRequest) error {
	game := gameFolder(req.InstanceDir)
	if game == "" {
		return errors.New("the instance has no game folder yet")
	}
	root, err := os.OpenRoot(req.InstanceDir)
	if err != nil {
		return err
	}
	defer root.Close() //nolint:errcheck // nothing was written through the handle itself
	if err := clearWorldStaging(root, req.World); err != nil {
		return err
	}
	p := &dhProgress{report: req.Progress, total: req.World.Bytes, received: WorldPartialBytes(req.InstanceDir, req.World)}
	// The zip and its unpacked save are on disk together, and region files are
	// compressed already, so a save is at least as big as its zip. unpackWorld
	// checks the exact size once the zip's directory can be read.
	if err := checkDHSpace(req.InstanceDir, req.World.Bytes-p.received+req.World.Bytes); err != nil {
		return err
	}
	p.phase("downloading")
	if err := s.fetchWorld(ctx, root, req.World, p); err != nil {
		return err
	}
	p.phase("verifying")
	if err := verifyWorldZip(ctx, root, req.World); err != nil {
		return err
	}
	if err := unpackWorld(ctx, root, req, p); err != nil {
		return err
	}
	if req.BeforePlace != nil {
		if err := req.BeforePlace(); err != nil {
			return err
		}
	}
	p.phase("placing")
	if err := placeWorld(root, filepath.Base(game), req.Save, req.Now); err != nil {
		return err
	}
	if err := root.RemoveAll(worldStaging); err != nil {
		slog.Warn("world download: staging not removed", "error", err)
	}
	p.phase("done")
	return nil
}

// clearWorldStaging keeps only this zip's download in the staging folder: a
// zip of another world, or an earlier unpack, goes.
func clearWorldStaging(root *os.Root, w models.WorldDownload) error {
	if err := root.MkdirAll(worldStaging, 0o755); err != nil {
		return err
	}
	f, err := root.Open(worldStaging)
	if err != nil {
		return err
	}
	names, err := f.Readdirnames(-1)
	f.Close() //nolint:errcheck // read only
	if err != nil {
		return err
	}
	keep := filepath.Base(worldZipName(w))
	for _, n := range names {
		if n == keep {
			continue
		}
		if err := root.RemoveAll(filepath.Join(worldStaging, n)); err != nil {
			return err
		}
	}
	return nil
}

// fetchWorld appends to the staged zip until it holds every byte, asking the
// server for the rest with a Range. A cut connection or a server error is
// tried again from where it stopped; the download fails after worldAttempts
// tries in a row that brought no byte, so a slow, flaky line still finishes.
func (s *WorldSource) fetchWorld(ctx context.Context, root *os.Root, w models.WorldDownload, p *dhProgress) (err error) {
	u, err := url.Parse(w.URL)
	if err != nil {
		return err
	}
	f, err := root.OpenFile(worldZipName(w), os.O_RDWR|os.O_CREATE, 0o644)
	if err != nil {
		return err
	}
	defer func() { err = errors.Join(err, f.Close()) }()
	for failures := 0; ; {
		before := p.received
		err = s.fetchWorldOnce(ctx, u, w.Bytes, f, p)
		if errors.Is(err, errWrongSize) {
			// What is staged came from a zip other than the published one.
			return errors.Join(err, f.Truncate(0))
		}
		if err == nil || ctx.Err() != nil || !retryable(err) {
			return err
		}
		if p.received > before {
			failures = 0
		}
		failures++
		if failures >= worldAttempts {
			return err
		}
		slog.Warn("world download: retrying", "failures", failures, "error", err)
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(s.backoff * time.Duration(failures)):
		}
	}
}

// fetchWorldOnce asks for the bytes after what f holds and writes them on.
func (s *WorldSource) fetchWorldOnce(ctx context.Context, u *url.URL, size int64, f *os.File, p *dhProgress) error {
	have, err := f.Seek(0, io.SeekEnd)
	if err != nil {
		return err
	}
	if have > size {
		if err := f.Truncate(0); err != nil {
			return err
		}
		if have, err = f.Seek(0, io.SeekStart); err != nil {
			return err
		}
	}
	if have == size {
		return nil
	}
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()
	stalled := time.AfterFunc(s.stall, cancel)
	defer stalled.Stop()
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, u.String(), nil)
	if err != nil {
		return err
	}
	req.Header.Set("User-Agent", prismUserAgent)
	if have > 0 {
		req.Header.Set("Range", "bytes="+strconv.FormatInt(have, 10)+"-")
	}
	resp, err := s.client.Do(req)
	if err != nil {
		return fmt.Errorf("world: %w", err)
	}
	defer resp.Body.Close() //nolint:errcheck // read-only response
	switch {
	case resp.StatusCode == http.StatusPartialContent && have > 0:
		if err := checkWorldRange(resp.Header.Get("Content-Range"), have, size); err != nil {
			return err
		}
	case resp.StatusCode == http.StatusRequestedRangeNotSatisfiable && have > 0:
		// The server's zip ends before the bytes already staged.
		return fmt.Errorf("world: the server's zip is shorter than the %d bytes staged: %w", have, errWrongSize)
	case resp.StatusCode == http.StatusOK:
		// A whole zip whose length is announced is judged before any byte is
		// read; the rest of one is judged by its Content-Range above.
		if resp.ContentLength >= 0 && resp.ContentLength != size {
			return fmt.Errorf("world: the server's zip is %d bytes, the manifest says %d: %w", resp.ContentLength, size, errWrongSize)
		}
		// The whole zip from its first byte, a Range the server ignored
		// (lichdenstein-dl answered one so on 2026-11-29). The bytes already
		// kept are read past rather than thrown away, so a cut during this
		// answer loses nothing; the hash still checks them all.
		skip := &dhCounter{report: func(int64) { stalled.Reset(s.stall) }}
		if _, err := io.CopyN(skip, resp.Body, have); err != nil {
			if errors.Is(err, io.EOF) {
				// The body ended cleanly before the staged bytes: a cut
				// connection ends in io.ErrUnexpectedEOF or a read error.
				return fmt.Errorf("world: the server's zip is shorter than the %d bytes staged: %w", have, errWrongSize)
			}
			return fmt.Errorf("world: %w", err)
		}
	default:
		return &dhStatusError{path: u.Path, status: resp.StatusCode}
	}
	counter := &dhCounter{report: func(n int64) {
		stalled.Reset(s.stall)
		p.add(n)
	}}
	n, err := io.Copy(io.MultiWriter(f, counter), io.LimitReader(resp.Body, size-have+1))
	if err != nil {
		return fmt.Errorf("world: %w", err)
	}
	if have+n > size {
		return fmt.Errorf("world: the server's zip is longer than the %d bytes the manifest says: %w", size, errWrongSize)
	}
	if have+n != size {
		return fmt.Errorf("world: the zip is %d bytes, the manifest says %d", have+n, size)
	}
	return nil
}

// checkWorldRange judges a 206's Content-Range against the rest of the zip
// that was asked for. A total other than the manifest's is another zip at the
// same address, which no retry changes.
func checkWorldRange(got string, have, size int64) error {
	if got == fmt.Sprintf("bytes %d-%d/%d", have, size-1, size) {
		return nil
	}
	if i := strings.LastIndexByte(got, '/'); i >= 0 {
		if total, err := strconv.ParseInt(got[i+1:], 10, 64); err == nil && total != size {
			return fmt.Errorf("world: the server's zip is %d bytes, the manifest says %d: %w", total, size, errWrongSize)
		}
	}
	return fmt.Errorf("world: the server answered %q for the rest of the zip", got)
}

// verifyWorldZip checks the staged zip against the manifest's hash. One that
// does not match is removed, so the next download fetches it fresh.
func verifyWorldZip(ctx context.Context, root *os.Root, w models.WorldDownload) error {
	got, err := hashRootFile(ctx, root, worldZipName(w))
	if err == nil && got == w.SHA256 {
		return nil
	}
	if ctx.Err() != nil {
		// A cancel keeps the zip, so the next download continues from it.
		return ctx.Err()
	}
	if rerr := root.Remove(worldZipName(w)); rerr != nil && !errors.Is(rerr, fs.ErrNotExist) {
		err = errors.Join(err, rerr)
	}
	if err != nil {
		return err
	}
	return errors.New("the downloaded world did not match the published one; download again to fetch it fresh")
}

// unpackWorld checks every entry of the verified zip, then writes them into
// the unpack folder. An entry outside the save's folder, a link, a device or
// anything but a plain file or folder refuses the whole zip before a byte is
// written.
func unpackWorld(ctx context.Context, root *os.Root, req WorldDownloadRequest, p *dhProgress) (err error) {
	f, err := root.Open(worldZipName(req.World))
	if err != nil {
		return err
	}
	defer func() { err = errors.Join(err, f.Close()) }()
	zr, err := zip.NewReader(f, req.World.Bytes)
	if err != nil {
		return fmt.Errorf("world: %w", err)
	}
	total, err := checkWorldEntries(zr.File, req.Save)
	if err != nil {
		return err
	}
	if err := checkDHSpace(req.InstanceDir, total); err != nil {
		return err
	}
	if err := root.RemoveAll(worldUnpack); err != nil {
		return err
	}
	if err := root.MkdirAll(worldUnpack, 0o755); err != nil {
		return err
	}
	p.total, p.received, p.last = total, 0, 0
	p.phase("unpacking")
	for _, e := range zr.File {
		if err := ctx.Err(); err != nil {
			return err
		}
		if err := unpackEntry(root, e, p); err != nil {
			return err
		}
	}
	return nil
}

// checkWorldEntries refuses a zip with anything but plain files and folders
// under save/, and returns what it unpacks to.
func checkWorldEntries(files []*zip.File, save string) (int64, error) {
	if len(files) == 0 || len(files) > worldMaxEntries {
		return 0, fmt.Errorf("world: the zip has %d entries", len(files))
	}
	var total uint64
	for _, e := range files {
		name := strings.TrimSuffix(e.Name, "/")
		mode := e.Mode()
		switch {
		case strings.Contains(e.Name, `\`) || !filepath.IsLocal(filepath.FromSlash(name)) || path.Clean(name) != name:
			return 0, fmt.Errorf("world: entry %q is not a plain relative path", e.Name)
		case name != save && !strings.HasPrefix(name, save+"/"):
			return 0, fmt.Errorf("world: entry %q is outside %s/", e.Name, save)
		case !mode.IsRegular() && !mode.IsDir():
			return 0, fmt.Errorf("world: entry %q is not a plain file or folder", e.Name)
		}
		total += e.UncompressedSize64
		if total > worldMaxUnpacked {
			return 0, errors.New("world: the zip unpacks to more than the launcher allows")
		}
	}
	return int64(total), nil
}

// unpackEntry writes one checked entry, holding it to the size its header
// gave, so a zip cannot unpack to more than was checked.
func unpackEntry(root *os.Root, e *zip.File, p *dhProgress) (err error) {
	name := filepath.Join(worldUnpack, filepath.FromSlash(strings.TrimSuffix(e.Name, "/")))
	if e.Mode().IsDir() {
		return root.MkdirAll(name, 0o755)
	}
	if err := root.MkdirAll(filepath.Dir(name), 0o755); err != nil {
		return err
	}
	in, err := e.Open()
	if err != nil {
		return fmt.Errorf("world: %s: %w", e.Name, err)
	}
	defer in.Close() //nolint:errcheck // read only
	out, err := root.OpenFile(name, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o644)
	if err != nil {
		return err
	}
	defer func() { err = errors.Join(err, out.Close()) }()
	n, err := io.Copy(io.MultiWriter(out, &dhCounter{report: p.add}), io.LimitReader(in, int64(e.UncompressedSize64)+1))
	if err != nil {
		return fmt.Errorf("world: %s: %w", e.Name, err)
	}
	if uint64(n) != e.UncompressedSize64 {
		return fmt.Errorf("world: %s unpacked to %d bytes, its header says %d", e.Name, n, e.UncompressedSize64)
	}
	if !e.Modified.IsZero() {
		if err := root.Chtimes(name, e.Modified, e.Modified); err != nil {
			slog.Debug("world download: time not set", "entry", e.Name, "error", err)
		}
	}
	return nil
}

// placeWorld moves a save already there to "<save> backup <date time>" and the
// unpacked save into saves/.
func placeWorld(root *os.Root, game, save string, now time.Time) error {
	saves := filepath.Join(game, "saves")
	if err := root.MkdirAll(saves, 0o755); err != nil {
		return err
	}
	dst := filepath.Join(saves, save)
	if _, err := root.Lstat(dst); err == nil {
		backup, err := freeBackupName(root, saves, save, now)
		if err != nil {
			return err
		}
		if err := root.Rename(dst, backup); err != nil {
			return err
		}
		slog.Info("world download: earlier save kept", "backup", filepath.Base(backup))
	} else if !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	return root.Rename(filepath.Join(worldUnpack, save), dst)
}

func freeBackupName(root *os.Root, saves, save string, now time.Time) (string, error) {
	base := filepath.Join(saves, save+" backup "+now.Format("2006-01-02 1504"))
	name := base
	for i := 2; i < 100; i++ {
		if _, err := root.Lstat(name); errors.Is(err, fs.ErrNotExist) {
			return name, nil
		}
		name = fmt.Sprintf("%s (%d)", base, i)
	}
	return "", errors.New("world: no free name for the earlier save's backup")
}
