//go:build windows

package services

import (
	"os"
	"path/filepath"
	"runtime"
	"testing"
	"unsafe"

	"github.com/go-ole/go-ole"
	"github.com/go-ole/go-ole/oleutil"
	"golang.org/x/sys/windows"

	"kapital/backend/testwindows"
)

// makeShortcut writes a .lnk to target, with an icon of its own unless icon is
// "", as an installer does.
func makeShortcut(t *testing.T, path, target, icon string) {
	t.Helper()
	shell, err := newShellObject("WScript.Shell")
	if err != nil {
		t.Fatal(err)
	}
	defer shell.Release()
	link, err := shellObject(oleutil.CallMethod(shell, "CreateShortcut", path))
	if err != nil {
		t.Fatal(err)
	}
	defer link.Release()
	_, err = oleutil.PutProperty(link, "TargetPath", target)
	if icon != "" && err == nil {
		_, err = oleutil.PutProperty(link, "IconLocation", icon+",0")
	}
	if err == nil {
		_, err = oleutil.CallMethod(link, "Save")
	}
	if err != nil {
		t.Fatal(err)
	}
}

func iconOf(t *testing.T, shell *ole.IDispatch, path string) string {
	t.Helper()
	link, err := openShortcut(shell, path)
	if err != nil {
		t.Fatal(err)
	}
	defer link.Release()
	icon, err := shortcutIcon(link)
	if err != nil {
		t.Fatal(err)
	}
	return icon
}

// The launcher's own shortcuts follow the choice there and back; another
// program's, and one whose icon the player picked, stay as they are.
func TestShortcutIconsFollowTheChoice(t *testing.T) {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	if err := windows.CoInitializeEx(0, windows.COINIT_APARTMENTTHREADED); err == nil {
		defer windows.CoUninitialize()
	}
	shell, err := newShellObject("Shell.Application")
	if err != nil {
		t.Fatal(err)
	}
	defer shell.Release()
	dir := t.TempDir()
	file := func(name string) string {
		path := filepath.Join(dir, name)
		if err := os.WriteFile(path, nil, 0o600); err != nil {
			t.Fatal(err)
		}
		return path
	}
	exe, other, picked := file("Kapital Launcher.exe"), file("other.exe"), file("picked.ico")
	classic, err := classicIconFile(dir)
	if err != nil {
		t.Fatal(err)
	}
	link := func(name string) string { return filepath.Join(dir, name+".lnk") }
	makeShortcut(t, link("own"), exe, "")
	// A name outside the code page of the CI machine.
	if err := os.Rename(link("own"), link("Капитал")); err != nil {
		t.Fatal(err)
	}
	makeShortcut(t, link("other"), other, "")
	makeShortcut(t, link("picked"), exe, picked)
	links := []string{link("Капитал"), link("other"), link("picked")}

	for _, step := range []struct{ icon, own string }{
		{AppIconClassic, classic}, {AppIconDefault, exe}, {AppIconClassic, classic},
	} {
		if err := setShortcutIcons(links, exe, classic, step.icon); err != nil {
			t.Fatal(err)
		}
		if got := iconOf(t, shell, link("Капитал")); !sameFile(got, step.own) {
			t.Errorf("%s: own shortcut has %q, want %q", step.icon, got, step.own)
		}
		if got := iconOf(t, shell, link("other")); got != "" {
			t.Errorf("%s: another program's shortcut has %q", step.icon, got)
		}
		if got := iconOf(t, shell, link("picked")); !sameFile(got, picked) {
			t.Errorf("%s: the picked icon became %q", step.icon, got)
		}
	}
}

func TestShowAppIconReachesTheWindow(t *testing.T) {
	testwindows.Require(t, "opens a hidden window")
	const wmGetIcon = 0x007F
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	class, err := windows.UTF16PtrFromString("STATIC")
	if err != nil {
		t.Fatal(err)
	}
	// Hidden: a real window of this process that nobody sees.
	hwnd, err := callErr(procCreateWindowExW, 0, uintptr(unsafe.Pointer(class)), 0, 0, 0, 0, 10, 10, 0, 0, 0, 0)
	if hwnd == 0 {
		t.Fatal(err)
	}
	defer call(user32.NewProc("DestroyWindow"), hwnd)

	if err := ShowAppIcon(t.TempDir(), AppIconClassic); err != nil {
		t.Fatal(err)
	}
	var msg winMsg
	for call(procPeekMessageW, uintptr(unsafe.Pointer(&msg)), 0, 0, 0, 1) != 0 {
		call(procDispatchMessageW, uintptr(unsafe.Pointer(&msg)))
	}
	send := user32.NewProc("SendMessageW")
	for name, kind := range map[string]uintptr{"small": iconSmall, "big": iconBig} {
		if call(send, hwnd, wmGetIcon, kind, 0) == 0 {
			t.Errorf("the window has no %s icon", name)
		}
	}
}
