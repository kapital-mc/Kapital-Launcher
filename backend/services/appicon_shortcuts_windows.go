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
	"syscall"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

// The launcher's shortcuts, read and written through the shell's own objects
// (IShellLinkW and IPersistFile), which keep everything else a .lnk holds.
// https://learn.microsoft.com/windows/win32/api/shobjidl_core/nn-shobjidl_core-ishelllinkw

var (
	ole32                = windows.NewLazySystemDLL("ole32.dll")
	shell32              = windows.NewLazySystemDLL("shell32.dll")
	procCoCreateInstance = ole32.NewProc("CoCreateInstance")
	procSHChangeNotify   = shell32.NewProc("SHChangeNotify")

	clsidShellLink  = windows.GUID{Data1: 0x00021401, Data4: [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
	iidShellLinkW   = windows.GUID{Data1: 0x000214F9, Data4: [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
	iidIPersistFile = windows.GUID{Data1: 0x0000010B, Data4: [8]byte{0xC0, 0, 0, 0, 0, 0, 0, 0x46}}
)

const (
	clsctxInprocServer = 1
	stgmReadWrite      = 2
	shcneUpdateItem    = 0x00002000
	shcnfPathW         = 0x0005
	linkTextCapacity   = 4096

	// Slots in the vtables, IUnknown's three first.
	comQueryInterface   = 0
	comRelease          = 2
	linkGetPath         = 3
	linkGetIconLocation = 16
	linkSetIconLocation = 17
	fileLoad            = 5
	fileSave            = 6
)

// comObject is any COM object: a pointer to its table of methods.
type comObject struct{ vtbl *[32]uintptr }

// call runs the method in a slot; a negative HRESULT is an error.
//
//go:uintptrescapes
func (o *comObject) call(slot int, args ...uintptr) error {
	r, _, _ := syscall.SyscallN(o.vtbl[slot], append([]uintptr{uintptr(unsafe.Pointer(o))}, args...)...) //nolint:errcheck // the HRESULT is the result
	if int32(r) < 0 {
		return windows.Errno(uint32(r))
	}
	return nil
}

func (o *comObject) release() { _ = o.call(comRelease) } //nolint:errcheck // Release returns a count

// shortcut is one .lnk, open.
type shortcut struct {
	path       string
	link, file *comObject
}

func newShellLink() (*shortcut, error) {
	var s shortcut
	if r := call(procCoCreateInstance, uintptr(unsafe.Pointer(&clsidShellLink)), 0, clsctxInprocServer,
		uintptr(unsafe.Pointer(&iidShellLinkW)), uintptr(unsafe.Pointer(&s.link))); int32(r) < 0 {
		return nil, fmt.Errorf("shell link: %w", windows.Errno(uint32(r)))
	}
	if err := s.link.call(comQueryInterface, uintptr(unsafe.Pointer(&iidIPersistFile)), uintptr(unsafe.Pointer(&s.file))); err != nil {
		s.link.release()
		return nil, fmt.Errorf("shell link file: %w", err)
	}
	return &s, nil
}

func openShortcut(path string) (*shortcut, error) {
	s, err := newShellLink()
	if err != nil {
		return nil, err
	}
	s.path = path
	p, err := windows.UTF16PtrFromString(path)
	if err == nil {
		err = s.file.call(fileLoad, uintptr(unsafe.Pointer(p)), stgmReadWrite)
	}
	if err != nil {
		s.close()
		return nil, fmt.Errorf("open %s: %w", path, err)
	}
	return s, nil
}

func (s *shortcut) close() {
	s.file.release()
	s.link.release()
}

// target is the program the shortcut starts, "" for one that starts none.
func (s *shortcut) target() string {
	buf := make([]uint16, linkTextCapacity)
	if err := s.link.call(linkGetPath, uintptr(unsafe.Pointer(&buf[0])), linkTextCapacity, 0, 0); err != nil {
		return ""
	}
	return windows.UTF16ToString(buf)
}

// icon is the file the shortcut takes its icon from, "" for the target's own.
func (s *shortcut) icon() (string, error) {
	buf := make([]uint16, linkTextCapacity)
	var index int32
	if err := s.link.call(linkGetIconLocation, uintptr(unsafe.Pointer(&buf[0])), linkTextCapacity, uintptr(unsafe.Pointer(&index))); err != nil {
		return "", err
	}
	return registry.ExpandString(windows.UTF16ToString(buf))
}

// setIcon saves the shortcut with a file's first icon and has Explorer draw it.
func (s *shortcut) setIcon(file string) error {
	icon, err := windows.UTF16PtrFromString(file)
	if err != nil {
		return err
	}
	path, err := windows.UTF16PtrFromString(s.path)
	if err != nil {
		return err
	}
	if err := s.link.call(linkSetIconLocation, uintptr(unsafe.Pointer(icon)), 0); err != nil {
		return err
	}
	if err := s.file.call(fileSave, uintptr(unsafe.Pointer(path)), 1); err != nil {
		return err
	}
	call(procSHChangeNotify, shcneUpdateItem, shcnfPathW, uintptr(unsafe.Pointer(path)), 0)
	return nil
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
	want := exe
	if icon == AppIconClassic {
		want = classic
	}
	var errs []error
	for _, path := range shortcuts {
		if err := setShortcutIcon(path, exe, classic, want); err != nil {
			errs = append(errs, fmt.Errorf("app icon: shortcut %s: %w", path, err))
		}
	}
	return errors.Join(errs...)
}

func setShortcutIcon(path, exe, classic, want string) error {
	s, err := openShortcut(path)
	if err != nil {
		return err
	}
	defer s.close()
	if !sameFile(s.target(), exe) {
		return nil
	}
	now, err := s.icon()
	if err != nil {
		return err
	}
	if now == "" {
		now = exe
	}
	if sameFile(now, want) || (!sameFile(now, exe) && !sameFile(now, classic)) {
		return nil
	}
	return s.setIcon(want)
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
