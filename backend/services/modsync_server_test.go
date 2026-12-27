package services

import (
	"os"
	"path/filepath"
	"runtime"
	"testing"

	"kapital/backend/models"
)

func joinServer(t *testing.T, game string) string {
	t.Helper()
	data, err := os.ReadFile(filepath.Join(game, filepath.FromSlash(joinServerFile)))
	if os.IsNotExist(err) {
		return ""
	}
	if err != nil {
		t.Fatal(err)
	}
	return string(data)
}

// The file follows the settings on every start: the chapter's first address
// with no choice, then the chosen one.
func TestSyncWritesTheChosenServer(t *testing.T) {
	f := newSyncFixture(t, nil)
	addresses := bundledTestManifest(t).Chapters[2].Server.Addresses
	for _, tc := range []struct {
		choices map[string]string
		want    string
	}{
		{nil, addresses[0].Address},
		{map[string]string{"frangfurd": addresses[1].Label}, addresses[1].Address},
	} {
		f.settings(models.AppSettings{Theme: "dark", ServerChoices: tc.choices})
		if code := f.run(); code != 0 {
			t.Fatalf("exit %d: %s", code, f.say())
		}
		if got := joinServer(t, f.game); got != tc.want+"\n" {
			t.Fatalf("choices %v: %q, want %q", tc.choices, got, tc.want)
		}
	}
	f.rawSettings("{")
	f.run()
	if got := joinServer(t, f.game); got != addresses[1].Address+"\n" {
		t.Fatalf("unreadable settings keep the last address: %q", got)
	}
}

func TestSyncWritesNoServerForAnotherInstance(t *testing.T) {
	f := newSyncFixture(t, nil)
	f.env["INST_ID"] = "someone-elses"
	f.run()
	if got := joinServer(t, f.game); got != "" {
		t.Fatalf("wrote %q", got)
	}
}

func TestSyncWritesNoServerThroughALink(t *testing.T) {
	if runtime.GOOS == "windows" {
		t.Skip("a test runner cannot make links")
	}
	f, outside := newSyncFixture(t, nil), t.TempDir()
	if err := os.RemoveAll(filepath.Join(f.game, "config")); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(outside, filepath.Join(f.game, "config")); err != nil {
		t.Fatal(err)
	}
	if code := f.run(); code != 0 {
		t.Fatalf("the game still starts: %d", code)
	}
	if left, err := os.ReadDir(outside); err != nil || len(left) != 0 {
		t.Fatalf("%v %v", left, err)
	}
}
