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
// icon off with nothing left. With KAPITAL_IT_SHOTS set it keeps pictures of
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
	verify := func(when string) {
		t.Helper()
		if out, err := exec.Command("/usr/bin/codesign", "--verify", "--deep", "--strict", "--verbose=2", installed).CombinedOutput(); err != nil {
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
	note := func(name string, args ...string) {
		out, err := exec.Command(name, args...).CombinedOutput()
		t.Logf("%s %v: %v: %s", name, args, err, out)
	}
	lsregister := "/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister"
	note("/usr/bin/defaults", "write", "com.apple.dock", "persistent-apps", "-array", `<dict><key>tile-data</key><dict><key>file-data</key><dict><key>_CFURLString</key><string>/Applications/Kapital Launcher.app</string><key>_CFURLStringType</key><integer>0</integer></dict></dict></dict>`)
	note("/usr/bin/killall", "Dock")
	time.Sleep(6 * time.Second)
	shot("p0-pinned-default")
	run("p1-first-start")
	if _, err := os.Lstat(custom); err != nil {
		t.Fatalf("the bundle has no custom icon: %v", err)
	}
	time.Sleep(3 * time.Second)
	shot("p2-closed")
	note("/usr/bin/codesign", "--verify", "--deep", "--verbose=2", installed)
	note("/usr/bin/codesign", "--verify", "--strict", "--verbose=2", installed)
	note("/usr/sbin/spctl", "--assess", "--verbose=4", installed)
	note("/usr/bin/touch", installed)
	time.Sleep(3 * time.Second)
	shot("p3-touched")
	note(lsregister, "-f", installed)
	time.Sleep(3 * time.Second)
	shot("p4-lsregister")
	run("p5-second-start")
	time.Sleep(3 * time.Second)
	shot("p6-closed-again")
	note("/usr/bin/open", "-R", installed)
	time.Sleep(20 * time.Second)
	shot("p7-finder")
	note("/usr/bin/killall", "Dock")
	time.Sleep(8 * time.Second)
	shot("p8-dock-restarted")

	alive := func(when string) {
		note("/usr/bin/open", installed)
		time.Sleep(12 * time.Second)
		shot("q-" + when)
		note("/usr/bin/pgrep", "-fl", "kapital-launcher")
		note("/usr/bin/pkill", "-f", "Kapital Launcher.app/Contents/MacOS/kapital-launcher")
		time.Sleep(2 * time.Second)
	}
	alive("open-classic")
	note("/usr/bin/xattr", "-w", "com.apple.quarantine", "00c1;00000000;Safari;", installed)
	alive("quarantined-approved-classic")
	if err := setBundleIcon(installed, AppIconDefault); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Lstat(custom); !os.IsNotExist(err) {
		t.Fatalf("the custom icon is still there: %v", err)
	}
	verify("back on the default icon")
	time.Sleep(4 * time.Second)
	shot("p9-default")
	alive("quarantined-approved-default")
}
