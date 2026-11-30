package main

import (
	"archive/zip"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"kapital/backend/models"
	"kapital/backend/services"
)

// worldApp is an app with Frangfurd installed and played once, whose manifest
// names a world zip (Frangfurd/level.dat) on a TLS test server.
func worldApp(t *testing.T) (*App, string, *[]models.WorldDownloadProgress) {
	t.Helper()
	app, cfg, _ := modsApp(t)
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	w, err := zw.Create("Frangfurd/level.dat")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := w.Write([]byte("level")); err != nil {
		t.Fatal(err)
	}
	if err := zw.Close(); err != nil {
		t.Fatal(err)
	}
	data := buf.Bytes()
	srv := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.ServeContent(w, r, "world.zip", time.Time{}, bytes.NewReader(data))
	}))
	t.Cleanup(srv.Close)
	app.worlds.source = services.NewWorldSourceWith(srv.Client())
	sum := sha256.Sum256(data)
	world := &models.WorldDownload{URL: srv.URL + "/world.zip", SHA256: hex.EncodeToString(sum[:]), Bytes: int64(len(data))}
	for i := range app.manifest.Chapters {
		if app.manifest.Chapters[i].ID == "frangfurd" {
			app.manifest.Chapters[i].Pack.World = world
		}
	}
	var events []models.WorldDownloadProgress
	app.worlds.emit = func(p models.WorldDownloadProgress) { events = append(events, p) }
	return app, filepath.Join(filepath.Dir(cfg), "minecraft", "saves"), &events
}

func TestDownloadWorldPlacesTheSave(t *testing.T) {
	app, saves, events := worldApp(t)
	info, err := app.GetWorld("frangfurd")
	if err != nil || !info.Available || info.Exists || info.SaveName != "Frangfurd" {
		t.Fatalf("before: %+v %v", info, err)
	}
	info, err = app.DownloadWorld("frangfurd", false)
	if err != nil {
		t.Fatal(err)
	}
	got, err := os.ReadFile(filepath.Join(saves, "Frangfurd", "level.dat"))
	if err != nil || string(got) != "level" {
		t.Fatalf("%q %v", got, err)
	}
	if !info.Exists || info.Downloading || info.PartialBytes != 0 {
		t.Errorf("after: %+v", info)
	}
	phases := make([]string, 0, len(*events))
	for _, e := range *events {
		phases = append(phases, e.Phase)
	}
	if phases[0] != "checking" || phases[len(phases)-1] != "done" {
		t.Errorf("phases %v", phases)
	}
}

func TestDownloadWorldAsksBeforeReplacing(t *testing.T) {
	app, saves, _ := worldApp(t)
	if err := os.MkdirAll(filepath.Join(saves, "Frangfurd"), 0o755); err != nil {
		t.Fatal(err)
	}
	if _, err := app.DownloadWorld("frangfurd", false); err == nil || !strings.Contains(err.Error(), "confirm") {
		t.Fatalf("replaced without asking: %v", err)
	}
	if _, err := app.DownloadWorld("frangfurd", true); err != nil {
		t.Fatal(err)
	}
	names, err := os.ReadDir(saves)
	if err != nil || len(names) != 2 || !strings.HasPrefix(names[1].Name(), "Frangfurd backup ") {
		t.Fatalf("saves: %v %v", names, err)
	}
}

// Issue 413: a second download of a chapter's world answered an empty error.
func TestDownloadWorldRefusesASecondByName(t *testing.T) {
	app, _, _ := worldApp(t)
	_, done, err := app.worlds.begin(t.Context(), "frangfurd", nil)
	if err != nil {
		t.Fatal(err)
	}
	defer done()
	if _, err := app.DownloadWorld("frangfurd", false); err == nil || !strings.Contains(err.Error(), "already under way") {
		t.Errorf("a second download: %v", err)
	}
}

func TestGetWorldForAChapterWithoutOne(t *testing.T) {
	app := newTestApp(t)
	info, err := app.GetWorld("frangfurd")
	if err != nil || info.Available || info.Reason == "" {
		t.Errorf("%+v %v", info, err)
	}
	if _, err := app.GetWorld("atlantis"); err == nil {
		t.Error("an unknown chapter answered")
	}
	if ok, err := app.CancelWorld("frangfurd"); ok || err != nil {
		t.Errorf("cancel with nothing running: %v %v", ok, err)
	}
}
