//go:build windows

package services

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"unsafe"

	"github.com/go-ole/go-ole"
	"github.com/go-ole/go-ole/oleutil"
	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

// The launcher's shortcuts, read and written through Explorer's scripting objects.
// https://learn.microsoft.com/windows/win32/shell/shelllinkobject-object

var procSHChangeNotify = windows.NewLazySystemDLL("shell32.dll").NewProc("SHChangeNotify")

const (
	shcneUpdateItem = 0x00002000
	shcnfPathW      = 0x0005
)

// shellObject is the object a scripting call returned; the shell answers with
// an empty value, and no error, for one that does not exist.
func shellObject(v *ole.VARIANT, err error) (*ole.IDispatch, error) {
	if err != nil {
		return nil, err
	}
	if object := v.ToIDispatch(); object != nil {
		return object, nil
	}
	return nil, errors.New("not found")
}

func newShellObject(program string) (*ole.IDispatch, error) {
	unknown, err := oleutil.CreateObject(program)
	if err != nil {
		return nil, fmt.Errorf("%s: %w", program, err)
	}
	defer unknown.Release()
	return unknown.QueryInterface(ole.IID_IDispatch)
}

// openShortcut is the ShellLinkObject of a .lnk.
func openShortcut(shell *ole.IDispatch, path string) (*ole.IDispatch, error) {
	folder, err := shellObject(oleutil.CallMethod(shell, "NameSpace", filepath.Dir(path)))
	if err != nil {
		return nil, err
	}
	defer folder.Release()
	item, err := shellObject(oleutil.CallMethod(folder, "ParseName", filepath.Base(path)))
	if err != nil {
		return nil, err
	}
	defer item.Release()
	return shellObject(oleutil.GetProperty(item, "GetLink"))
}

// shortcutIcon is the file a shortcut takes its icon from, "" for its target's own.
func shortcutIcon(link *ole.IDispatch) (string, error) {
	var icon string
	if _, err := oleutil.CallMethod(link, "GetIconLocation", &icon); err != nil {
		return "", err
	}
	return registry.ExpandString(icon)
}

// appShortcuts lists the shortcuts in the places the launcher's own can be. The
// taskbar's folders are Explorer's; Chromium's docs/windows_shortcut_and_taskbar_handling.md
// describes both.
func appShortcuts() ([]string, error) {
	var found []string
	var errs []error
	for _, place := range []struct {
		folder  *windows.KNOWNFOLDERID
		pattern string
	}{
		{windows.FOLDERID_Programs, "*.lnk"},
		{windows.FOLDERID_Desktop, "*.lnk"},
		{windows.FOLDERID_UserPinned, "TaskBar/*.lnk"},
		{windows.FOLDERID_ImplicitAppShortcuts, "*/*.lnk"},
	} {
		dir, err := windows.KnownFolderPath(place.folder, windows.KF_FLAG_DONT_VERIFY)
		if err != nil {
			errs = append(errs, fmt.Errorf("app icon: shortcuts: %w", err))
			continue
		}
		names, err := fs.Glob(os.DirFS(dir), place.pattern)
		if err != nil {
			errs = append(errs, fmt.Errorf("app icon: shortcuts: %w", err))
		}
		for _, name := range names {
			found = append(found, filepath.Join(dir, filepath.FromSlash(name)))
		}
	}
	return found, errors.Join(errs...)
}

// setShortcutIcons gives icon to each of the shortcuts that starts exe. One
// whose icon the player chose, neither the exe's nor the classic one, keeps it.
func setShortcutIcons(shortcuts []string, exe, classic, icon string) error {
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	// S_FALSE, already initialised on this thread, counts as success too.
	if err := windows.CoInitializeEx(0, windows.COINIT_APARTMENTTHREADED); err == nil || errors.Is(err, windows.Errno(1)) {
		defer windows.CoUninitialize()
	}
	shell, err := newShellObject("Shell.Application")
	if err != nil {
		return fmt.Errorf("app icon: %w", err)
	}
	defer shell.Release()
	want := exe
	if icon == AppIconClassic {
		want = classic
	}
	var errs []error
	for _, path := range shortcuts {
		if err := setShortcutIcon(shell, path, exe, classic, want); err != nil {
			errs = append(errs, fmt.Errorf("app icon: shortcut %s: %w", path, err))
		}
	}
	return errors.Join(errs...)
}

func setShortcutIcon(shell *ole.IDispatch, path, exe, classic, want string) error {
	link, err := openShortcut(shell, path)
	if err != nil {
		return err
	}
	defer link.Release()
	// A shortcut to something other than a program may have no path at all.
	target, err := oleutil.GetProperty(link, "Path")
	if err != nil || !sameFile(target.ToString(), exe) {
		return nil //nolint:nilerr // not the launcher's
	}
	now, err := shortcutIcon(link)
	if err != nil {
		return err
	}
	if now == "" {
		now = exe
	}
	if sameFile(now, want) || (!sameFile(now, exe) && !sameFile(now, classic)) {
		return nil
	}
	if _, err := oleutil.CallMethod(link, "SetIconLocation", want, 0); err != nil {
		return err
	}
	if _, err := oleutil.CallMethod(link, "Save"); err != nil {
		return err
	}
	// Has Explorer draw it again.
	name, err := windows.UTF16PtrFromString(path)
	if err != nil {
		return err
	}
	call(procSHChangeNotify, shcneUpdateItem, shcnfPathW, uintptr(unsafe.Pointer(name)), 0)
	return nil
}

// sameFile reports whether two paths name one file. A shortcut gives the long
// form of a path that may have come in as a short one (RUNNER~1).
func sameFile(a, b string) bool {
	if strings.EqualFold(a, b) {
		return true
	}
	infoA, errA := os.Stat(a)
	infoB, errB := os.Stat(b)
	return errA == nil && errB == nil && os.SameFile(infoA, infoB)
}
