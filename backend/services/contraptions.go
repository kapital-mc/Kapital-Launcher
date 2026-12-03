package services

import (
	"archive/zip"
	"errors"
	"fmt"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"unicode"
	"unicode/utf8"

	"kapital/backend/models"
)

// A chapter's saved contraptions: the Tool Gun's blueprints
// (create_aeronautics_toolgun 0.3.6 keeps each in
// <game>/enxv_aeronautics_structures/<name>.excraft, BlueprintFileRepository)
// and Create's schematics (<game>/schematics/<name>.nbt). The launcher lists
// them with the facts each file carries, and renames, deletes, imports and
// exports them whole. It never writes inside a file. Every write goes through
// an os.Root on the kind's folder and touches only a regular file named by a
// plain file name, so nothing outside that folder is reached.

const (
	toolgunDir    = "enxv_aeronautics_structures"
	schematicsDir = "schematics"
	toolgunExt    = ".excraft"
	schematicExt  = ".nbt"
	// maxContraptionFile is the Tool Gun's own cap on an archive
	// (BlueprintArchiveCodec, 64 MiB); a schematic gets the same.
	maxContraptionFile = 64 << 20
	// maxContraptionName is in characters. The Tool Gun sets none; a file name
	// this long is already past what its list shows.
	maxContraptionName = 64
	// maxContraptions bounds a listing; each file is read for its facts.
	maxContraptions = 500
)

// contraptionKind is one kind's folder under the game folder and its extension.
type contraptionKind struct{ kind, dir, ext string }

// contraptionKinds are the kinds in the order the page lists them.
var contraptionKinds = []contraptionKind{
	{models.ContraptionToolgun, toolgunDir, toolgunExt},
	{models.ContraptionSchematic, schematicsDir, schematicExt},
}

// contraptionFolder is a kind's folder under the game folder and its extension.
func contraptionFolder(kind string) (dir, ext string, err error) {
	for _, k := range contraptionKinds {
		if k.kind == kind {
			return k.dir, k.ext, nil
		}
	}
	return "", "", fmt.Errorf("%q is not a kind of contraption", kind)
}

// ContraptionFolder is the folder a kind's files live in, under gameDir.
func ContraptionFolder(gameDir, kind string) (string, error) {
	dir, _, err := contraptionFolder(kind)
	if err != nil {
		return "", err
	}
	return filepath.Join(gameDir, dir), nil
}

// ListContraptions lists both kinds' files in gameDir, newest first. A folder
// that is not there holds nothing; a file whose facts cannot be read is listed
// with Unread set.
func ListContraptions(gameDir string) ([]models.Contraption, error) {
	out := []models.Contraption{}
	for _, k := range contraptionKinds {
		entries, err := os.ReadDir(filepath.Join(gameDir, k.dir))
		if errors.Is(err, fs.ErrNotExist) {
			continue
		}
		if err != nil {
			return nil, err
		}
		for _, e := range entries {
			if len(out) >= maxContraptions {
				break
			}
			if !e.Type().IsRegular() || !strings.EqualFold(filepath.Ext(e.Name()), k.ext) {
				continue
			}
			info, err := e.Info()
			if err != nil {
				continue
			}
			out = append(out, contraptionEntry(filepath.Join(gameDir, k.dir), k.kind, info))
		}
	}
	sort.SliceStable(out, func(i, j int) bool { return out[i].Modified > out[j].Modified })
	return out, nil
}

func contraptionEntry(dir, kind string, info fs.FileInfo) models.Contraption {
	c := models.Contraption{
		Kind:       kind,
		File:       info.Name(),
		Name:       strings.TrimSuffix(info.Name(), filepath.Ext(info.Name())),
		Bytes:      info.Size(),
		Modified:   info.ModTime().UnixMilli(),
		Blocks:     -1,
		BlockTypes: -1,
		SubLevels:  -1,
		Materials:  []models.MaterialCount{},
		Items:      []models.MaterialCount{},
	}
	if info.Size() > maxContraptionFile {
		c.Unread = true
		return c
	}
	data, err := os.ReadFile(filepath.Join(dir, info.Name()))
	if err == nil {
		err = readContraptionFacts(kind, data, &c)
	}
	c.Unread = err != nil
	return c
}

// ContraptionName checks a name the player typed and returns it trimmed. The
// rule is the Tool Gun's own (BlueprintFileRepository.normalizeName): letters,
// digits, spaces, '_' and '-', so a renamed file still loads in game.
func ContraptionName(name string) (string, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return "", errors.New("a name is needed")
	}
	if utf8.RuneCountInString(name) > maxContraptionName {
		return "", fmt.Errorf("a name has at most %d characters", maxContraptionName)
	}
	for _, r := range name {
		if !contraptionRune(r) {
			return "", fmt.Errorf("%q is not allowed in a name: letters, digits, spaces, _ and - only", r)
		}
	}
	return name, nil
}

func contraptionRune(r rune) bool {
	return unicode.IsLetter(r) || unicode.IsDigit(r) || r == ' ' || r == '_' || r == '-'
}

// contraptionFile checks a file name the page passed back: a plain name with
// the kind's extension, nothing that could leave the folder.
func contraptionFile(file, ext string) error {
	if file == "" || file != filepath.Base(file) || strings.ContainsAny(file, "/\\:\x00") ||
		!strings.EqualFold(filepath.Ext(file), ext) || file == ext {
		return fmt.Errorf("%q is not a contraption file", file)
	}
	return nil
}

// openContraptionRoot opens a kind's folder, checks file names a regular file
// in it and returns that file's info.
func openContraptionRoot(gameDir, kind, file string) (*os.Root, string, fs.FileInfo, error) {
	dir, ext, err := contraptionFolder(kind)
	if err != nil {
		return nil, "", nil, err
	}
	if err := contraptionFile(file, ext); err != nil {
		return nil, "", nil, err
	}
	root, err := os.OpenRoot(filepath.Join(gameDir, dir))
	if err != nil {
		return nil, "", nil, err
	}
	info, err := root.Lstat(file)
	if err != nil {
		root.Close() //nolint:errcheck // read only, nothing to flush
		return nil, "", nil, err
	}
	if !info.Mode().IsRegular() {
		root.Close() //nolint:errcheck // read only, nothing to flush
		return nil, "", nil, fmt.Errorf("%s is not a regular file", file)
	}
	return root, ext, info, nil
}

// RenameContraption gives a file a new name (without extension) and returns
// its new file name. A name another file already has is refused; a change of
// case alone is allowed where the disk ignores case, since the new name is
// then the file itself.
func RenameContraption(gameDir, kind, file, name string) (string, error) {
	name, err := ContraptionName(name)
	if err != nil {
		return "", err
	}
	root, ext, info, err := openContraptionRoot(gameDir, kind, file)
	if err != nil {
		return "", err
	}
	defer root.Close() //nolint:errcheck // a rename has nothing to flush
	target := name + ext
	if target == file {
		return file, nil
	}
	if other, err := root.Lstat(target); err == nil && !os.SameFile(other, info) {
		return "", fmt.Errorf("%s already exists", name)
	}
	if err := root.Rename(file, target); err != nil {
		return "", err
	}
	return target, nil
}

// DeleteContraption removes one file.
func DeleteContraption(gameDir, kind, file string) error {
	root, _, _, err := openContraptionRoot(gameDir, kind, file)
	if err != nil {
		return err
	}
	defer root.Close() //nolint:errcheck // a removal has nothing to flush
	return root.Remove(file)
}

// ExportContraption copies one file to dest, a path the player picked in the
// save dialog. The dialog suggests the file's own name, so dest can be the
// file itself (through any path); that is already done, and creating it would
// empty it. A file over maxContraptionFile is refused, as the zip refuses it.
func ExportContraption(gameDir, kind, file, dest string) error {
	root, _, info, err := openContraptionRoot(gameDir, kind, file)
	if err != nil {
		return err
	}
	defer root.Close() //nolint:errcheck // read only, nothing to flush
	if info.Size() > maxContraptionFile {
		return fmt.Errorf("%s is not a file of at most 64 MB", file)
	}
	if there, err := os.Stat(dest); err == nil && os.SameFile(there, info) {
		return nil
	}
	src, err := root.Open(file)
	if err != nil {
		return err
	}
	defer src.Close() //nolint:errcheck // read only, nothing to flush
	out, err := os.Create(dest)
	if err != nil {
		return err
	}
	n, err := io.Copy(out, io.LimitReader(src, maxContraptionFile+1))
	if err == nil && n > maxContraptionFile {
		err = fmt.Errorf("%s is not a file of at most 64 MB", file)
	}
	if cerr := out.Close(); err == nil {
		err = cerr
	}
	if err != nil {
		os.Remove(dest) //nolint:errcheck // best effort: a cut copy is worse than none
	}
	return err
}

// ExportContraptionsZip writes the picked files into one zip at dest, a path
// the player chose in the save dialog, each kind in a folder named as in the
// game folder so the zip unpacks into one. A pick is checked as a file name
// from the listing is, before anything is written; a bad pick, or a file that
// is gone or not a regular file, fails the whole zip.
// The files are gzip already, so they are stored, not deflated.
func ExportContraptionsZip(gameDir string, picks []models.ContraptionRef, dest string) (int, error) {
	if len(picks) == 0 || len(picks) > 2*maxContraptions {
		return 0, fmt.Errorf("%d contraptions picked", len(picks))
	}
	for _, p := range picks {
		_, ext, err := contraptionFolder(p.Kind)
		if err == nil {
			err = contraptionFile(p.File, ext)
		}
		if err != nil {
			return 0, err
		}
	}
	out, err := os.Create(dest)
	if err != nil {
		return 0, err
	}
	zw := zip.NewWriter(out)
	n, err := zipContraptions(gameDir, picks, zw)
	if err == nil {
		err = zw.Close()
	}
	if cerr := out.Close(); err == nil {
		err = cerr
	}
	if err != nil {
		os.Remove(dest) //nolint:errcheck // best effort: a half zip is worse than none
		return 0, err
	}
	return n, nil
}

func zipContraptions(gameDir string, picks []models.ContraptionRef, zw *zip.Writer) (int, error) {
	n := 0
	for _, k := range contraptionKinds {
		var files []string
		seen := map[string]bool{}
		for _, p := range picks {
			if p.Kind == k.kind && !seen[p.File] {
				seen[p.File] = true
				files = append(files, p.File)
			}
		}
		if len(files) == 0 {
			continue
		}
		added, err := zipKind(gameDir, k, files, zw)
		n += added
		if err != nil {
			return n, err
		}
	}
	return n, nil
}

// zipKind adds one kind's picked files, already checked, under "<dir>/" in
// the zip.
func zipKind(gameDir string, k contraptionKind, files []string, zw *zip.Writer) (int, error) {
	root, err := os.OpenRoot(filepath.Join(gameDir, k.dir))
	if err != nil {
		return 0, err
	}
	defer root.Close() //nolint:errcheck // read only, nothing to flush
	for i, file := range files {
		if err := zipFile(root, k.dir, file, zw); err != nil {
			return i, err
		}
	}
	return len(files), nil
}

func zipFile(root *os.Root, dir, file string, zw *zip.Writer) error {
	info, err := root.Lstat(file)
	if err != nil {
		return err
	}
	if !info.Mode().IsRegular() || info.Size() > maxContraptionFile {
		return fmt.Errorf("%s is not a file of at most 64 MB", file)
	}
	src, err := root.Open(file)
	if err != nil {
		return err
	}
	defer src.Close() //nolint:errcheck // read only, nothing to flush
	w, err := zw.CreateHeader(&zip.FileHeader{Name: dir + "/" + file, Method: zip.Store, Modified: info.ModTime()})
	if err != nil {
		return err
	}
	_, err = io.Copy(w, io.LimitReader(src, maxContraptionFile))
	return err
}

// ImportContraption copies a file the player picked into its kind's folder,
// the kind told by its extension. It is read whole and checked first: a
// gzipped NBT tree of the Tool Gun's format or a schematic's shape, at most
// maxContraptionFile. Its name is cleaned to the Tool Gun's rule and numbered
// when taken, so an import never replaces a file.
func ImportContraption(gameDir, src string) (models.Contraption, error) {
	ext := strings.ToLower(filepath.Ext(src))
	var k contraptionKind
	for _, c := range contraptionKinds {
		if c.ext == ext {
			k = c
		}
	}
	if k.kind == "" {
		return models.Contraption{}, fmt.Errorf("%s is not a .excraft or .nbt file", filepath.Base(src))
	}
	info, err := os.Lstat(src)
	if err != nil {
		return models.Contraption{}, err
	}
	if !info.Mode().IsRegular() || info.Size() > maxContraptionFile {
		return models.Contraption{}, fmt.Errorf("%s is not a file of at most 64 MB", filepath.Base(src))
	}
	data, err := os.ReadFile(src)
	if err != nil {
		return models.Contraption{}, err
	}
	probe := models.Contraption{}
	if err := readContraptionFacts(k.kind, data, &probe); err != nil {
		return models.Contraption{}, fmt.Errorf("%s: %w", filepath.Base(src), err)
	}
	dir := filepath.Join(gameDir, k.dir)
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return models.Contraption{}, err
	}
	root, err := os.OpenRoot(dir)
	if err != nil {
		return models.Contraption{}, err
	}
	defer root.Close() //nolint:errcheck // the file is closed on its own below
	file, err := writeNewContraption(root, cleanContraptionName(filepath.Base(src)), ext, data)
	if err != nil {
		return models.Contraption{}, err
	}
	written, err := root.Lstat(file)
	if err != nil {
		return models.Contraption{}, err
	}
	return contraptionEntry(dir, k.kind, written), nil
}

// writeNewContraption writes data as "<name><ext>", or "<name> 2<ext>" and on
// when the name is taken, never over an existing file.
func writeNewContraption(root *os.Root, name, ext string, data []byte) (string, error) {
	for n := 1; n <= 99; n++ {
		file := name + ext
		if n > 1 {
			file = fmt.Sprintf("%s %d%s", name, n, ext)
		}
		f, err := root.OpenFile(file, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o644)
		if errors.Is(err, fs.ErrExist) {
			continue
		}
		if err != nil {
			return "", err
		}
		if _, err := f.Write(data); err != nil {
			f.Close()         //nolint:errcheck // the write error is the one returned
			root.Remove(file) //nolint:errcheck // best effort: a half file is worse than none
			return "", err
		}
		return file, f.Close()
	}
	return "", fmt.Errorf("%s: too many files of that name", name)
}

// cleanContraptionName turns a picked file's name into one the Tool Gun
// accepts: its extension dropped, other characters removed, cut to length.
func cleanContraptionName(base string) string {
	base = strings.TrimSuffix(base, filepath.Ext(base))
	var b strings.Builder
	n := 0
	for _, r := range base {
		if contraptionRune(r) && n < maxContraptionName-3 {
			b.WriteRune(r)
			n++
		}
	}
	if name := strings.TrimSpace(b.String()); name != "" {
		return name
	}
	return "Imported"
}
