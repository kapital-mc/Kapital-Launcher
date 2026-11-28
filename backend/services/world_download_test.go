package services

import (
	"bytes"
	"io/fs"
	"maps"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"sync"
	"testing"
	"time"

	"kapital/backend/models"
)

// worldFixture is a world zip on a TLS test server that answers Range
// requests, and an instance with a game folder to download it into.
type worldFixture struct {
	srv      *httptest.Server
	source   *WorldSource
	instance string
	zip      []byte
	world    models.WorldDownload

	mu     sync.Mutex
	ranges []string
}

// worldZip is a zip of plain files, in name order.
func worldZip(t *testing.T, files map[string]string) []byte {
	t.Helper()
	var entries []zipEntry
	for _, name := range slices.Sorted(maps.Keys(files)) {
		entries = append(entries, zipEntry{name: name, body: files[name]})
	}
	return buildZip(t, entries)
}

var luxemburgFiles = map[string]string{
	"Luxemburg/level.dat":          "level",
	"Luxemburg/region/r.0.0.mca":   strings.Repeat("chunk", 400),
	"Luxemburg/DIM-1/region/a.mca": "nether",
}

func newWorldFixture(t *testing.T, data []byte) *worldFixture {
	t.Helper()
	f := &worldFixture{zip: data, instance: t.TempDir()}
	f.srv = httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		f.mu.Lock()
		f.ranges = append(f.ranges, r.Header.Get("Range"))
		f.mu.Unlock()
		http.ServeContent(w, r, "world.zip", time.Time{}, bytes.NewReader(f.zip))
	}))
	t.Cleanup(f.srv.Close)
	f.source = NewWorldSourceWith(f.srv.Client())
	f.source.backoff = time.Millisecond
	f.world = models.WorldDownload{URL: f.srv.URL + "/world.zip", SHA256: sha(data), Bytes: int64(len(data))}
	if err := os.Mkdir(filepath.Join(f.instance, "minecraft"), 0o755); err != nil {
		t.Fatal(err)
	}
	return f
}

func (f *worldFixture) download(t *testing.T) error {
	t.Helper()
	return f.source.Download(t.Context(), WorldDownloadRequest{
		InstanceDir: f.instance, Save: "Luxemburg", World: f.world,
		Now: time.Date(2026, 11, 28, 20, 15, 0, 0, time.UTC),
	})
}

func readSave(t *testing.T, dir string) map[string]string {
	t.Helper()
	got := map[string]string{}
	err := filepath.WalkDir(dir, func(p string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		data, err := os.ReadFile(p)
		rel, _ := filepath.Rel(filepath.Dir(dir), p)
		got[filepath.ToSlash(rel)] = string(data)
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	return got
}

func TestWorldDownloadPlacesTheSaveAndKeepsTheOld(t *testing.T) {
	f := newWorldFixture(t, worldZip(t, luxemburgFiles))
	saves := filepath.Join(f.instance, "minecraft", "saves")
	if err := os.MkdirAll(filepath.Join(saves, "Luxemburg"), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(saves, "Luxemburg", "mine.txt"), []byte("mine"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := f.download(t); err != nil {
		t.Fatal(err)
	}
	got := readSave(t, filepath.Join(saves, "Luxemburg"))
	if len(got) != len(luxemburgFiles) {
		t.Fatalf("save holds %v", got)
	}
	for name, body := range luxemburgFiles {
		if got[name] != body {
			t.Errorf("%s: %q", name, got[name])
		}
	}
	old, err := os.ReadFile(filepath.Join(saves, "Luxemburg backup 2026-11-28 2015", "mine.txt"))
	if err != nil || string(old) != "mine" {
		t.Fatalf("the earlier save was not kept: %q %v", old, err)
	}
	if _, err := os.Stat(filepath.Join(f.instance, worldStaging)); !os.IsNotExist(err) {
		t.Fatalf("staging left behind: %v", err)
	}
}

func TestWorldDownloadResumesWithARange(t *testing.T) {
	f := newWorldFixture(t, worldZip(t, luxemburgFiles))
	half := int64(len(f.zip) / 2)
	if err := os.MkdirAll(filepath.Join(f.instance, worldStaging), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(f.instance, worldZipName(f.world)), f.zip[:half], 0o644); err != nil {
		t.Fatal(err)
	}
	if got := WorldPartialBytes(f.instance, f.world); got != half {
		t.Fatalf("partial bytes %d, want %d", got, half)
	}
	if err := f.download(t); err != nil {
		t.Fatal(err)
	}
	if len(f.ranges) != 1 || f.ranges[0] != "bytes="+strconv.FormatInt(half, 10)+"-" {
		t.Fatalf("ranges asked: %q", f.ranges)
	}
	if got := readSave(t, filepath.Join(f.instance, "minecraft", "saves", "Luxemburg")); len(got) != len(luxemburgFiles) {
		t.Fatalf("save holds %v", got)
	}
}

func TestWorldDownloadRefusesAWrongHash(t *testing.T) {
	f := newWorldFixture(t, worldZip(t, luxemburgFiles))
	f.world.SHA256 = strings.Repeat("0", 64)
	if err := f.download(t); err == nil || !strings.Contains(err.Error(), "did not match") {
		t.Fatalf("a wrong hash: %v", err)
	}
	if WorldPartialBytes(f.instance, f.world) != 0 {
		t.Fatal("the zip that did not match was kept")
	}
	if _, err := os.Stat(filepath.Join(f.instance, "minecraft", "saves")); !os.IsNotExist(err) {
		t.Fatalf("saves was touched: %v", err)
	}
}

func TestWorldDownloadRefusesAnEntryOutsideTheSave(t *testing.T) {
	for name, files := range map[string]map[string]string{
		"parent":       {"Luxemburg/level.dat": "", "../evil.txt": "x"},
		"inner parent": {"Luxemburg/../evil.txt": "x"},
		"other folder": {"Other/level.dat": "x"},
		"absolute":     {"/Luxemburg/level.dat": "x"},
		"backslash":    {`Luxemburg\..\evil.txt`: "x"},
	} {
		t.Run(name, func(t *testing.T) {
			f := newWorldFixture(t, worldZip(t, files))
			if err := f.download(t); err == nil {
				t.Fatal("unpacked")
			}
			if _, err := os.Stat(filepath.Join(f.instance, "minecraft", "saves")); !os.IsNotExist(err) {
				t.Fatalf("saves was touched: %v", err)
			}
		})
	}
}

func TestWorldDownloadRefusesALink(t *testing.T) {
	data := buildZip(t, []zipEntry{{name: "Luxemburg/link", body: "/etc/passwd", mode: fs.ModeSymlink | 0o777}})
	f := newWorldFixture(t, data)
	if err := f.download(t); err == nil || !strings.Contains(err.Error(), "not a plain file") {
		t.Fatalf("a link: %v", err)
	}
}

func TestCheckWorldRefusesWhatAManifestMayNotSay(t *testing.T) {
	good := models.WorldDownload{URL: "https://luxemburg-dl.kapital.click/world-1.5.0.zip", SHA256: strings.Repeat("a", 64), Bytes: 10}
	if err := checkWorld("w", "Luxemburg", good); err != nil {
		t.Fatalf("a good world: %v", err)
	}
	for name, edit := range map[string]func(*models.WorldDownload, *string){
		"http":         func(w *models.WorldDownload, _ *string) { w.URL = "http://luxemburg-dl.kapital.click/w.zip" },
		"host":         func(w *models.WorldDownload, _ *string) { w.URL = "https://example.com/w.zip" },
		"query":        func(w *models.WorldDownload, _ *string) { w.URL += "?x=1" },
		"not a zip":    func(w *models.WorldDownload, _ *string) { w.URL = "https://luxemburg-dl.kapital.click/w.exe" },
		"dot segments": func(w *models.WorldDownload, _ *string) { w.URL = "https://luxemburg-dl.kapital.click/a/../w.zip" },
		"hash":         func(w *models.WorldDownload, _ *string) { w.SHA256 = strings.Repeat("A", 64) },
		"no bytes":     func(w *models.WorldDownload, _ *string) { w.Bytes = 0 },
		"too big":      func(w *models.WorldDownload, _ *string) { w.Bytes = worldMaxBytes + 1 },
		"name":         func(_ *models.WorldDownload, n *string) { *n = "../Luxemburg" },
	} {
		w, chapter := good, "Luxemburg"
		edit(&w, &chapter)
		if err := checkWorld("w", chapter, w); err == nil {
			t.Errorf("%s: accepted", name)
		}
	}
}
