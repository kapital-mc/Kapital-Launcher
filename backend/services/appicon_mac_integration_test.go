//go:build darwin && macintegration

package services

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"
	"time"
)

// TestMacAppIcon starts the installed launcher with the classic icon stored
// (ADR-19) and checks what a player keeps: the bundle has a custom icon, its
// signature still verifies, it starts again with it, and the default takes the
// icon off with nothing left, which codesign's strict check confirms. That
// check refuses any custom icon, for its com.apple.FinderInfo attribute, so
// with the classic icon the plain one is asked. With KAPITAL_IT_SHOTS set it keeps pictures of
// the Dock while the launcher runs and of Finder once it is closed.
func TestMacAppIcon(t *testing.T) {
	app := itEnv(t, "KAPITAL_IT_APP")
	itDisposable(t) // /Applications and the real data folder
	installed := filepath.Join("/Applications", launcherBundleName)
	if err := os.RemoveAll(installed); err != nil {
		t.Fatal(err)
	}
	runTool(t, "/usr/bin/ditto", app, installed)
	t.Cleanup(func() { _ = os.RemoveAll(installed) }) //nolint:errcheck // a test copy

	settings := filepath.Join(DataDir(), SettingsFileName)
	before, readErr := os.ReadFile(settings)
	t.Cleanup(func() {
		if readErr != nil {
			_ = os.Remove(settings) //nolint:errcheck // as it was found
			return
		}
		if err := os.WriteFile(settings, before, 0o600); err != nil {
			t.Error(err)
		}
	})
	if err := writeFileAtomic(settings, []byte(`{"theme":"dark","appIcon":"classic"}`), 0o600); err != nil {
		t.Fatal(err)
	}

	shot := func(name string) {
		if dir := os.Getenv("KAPITAL_IT_SHOTS"); dir != "" {
			if out, err := exec.Command("/usr/sbin/screencapture", "-x", filepath.Join(dir, name+".png")).CombinedOutput(); err != nil {
				t.Logf("screencapture: %v: %s", err, out)
			}
		}
	}
	verify := func(when string, flags ...string) {
		t.Helper()
		args := append([]string{"--verify", "--deep", "--verbose=2"}, flags...)
		if out, err := exec.Command("/usr/bin/codesign", append(args, installed)...).CombinedOutput(); err != nil {
			t.Errorf("codesign, %s: %v: %s", when, err, out)
		}
	}
	run := func(name string) {
		t.Helper()
		cmd := exec.Command(filepath.Join(installed, "Contents", "MacOS", "kapital-launcher"))
		if err := cmd.Start(); err != nil {
			t.Fatal(err)
		}
		done := make(chan error, 1)
		go func() { done <- cmd.Wait() }()
		select {
		case err := <-done:
			t.Fatalf("the launcher exited at start: %v", err)
		case <-time.After(12 * time.Second):
		}
		shot(name)
		if err := terminateProcess(cmd.Process.Pid, true); err != nil {
			t.Log(err)
		}
		<-done
	}

	custom := filepath.Join(installed, customIconFile)
	run("icon-classic-first-start")
	if _, err := os.Lstat(custom); err != nil {
		t.Fatalf("the bundle has no custom icon: %v", err)
	}
	verify("with the classic icon")
	run("icon-classic-second-start")
	runTool(t, "/usr/bin/open", "-R", installed)
	time.Sleep(15 * time.Second) // macOS 26 draws a placeholder first
	shot("icon-classic-finder")

	if err := setBundleIcon(installed, AppIconDefault); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Lstat(custom); !os.IsNotExist(err) {
		t.Fatalf("the custom icon is still there: %v", err)
	}
	verify("back on the default icon", "--strict")
	time.Sleep(4 * time.Second)
	shot("icon-default-finder")
}
