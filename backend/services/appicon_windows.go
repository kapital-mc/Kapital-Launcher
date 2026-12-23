//go:build windows

package services

import (
	"bytes"
	_ "embed"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"unsafe"

	"golang.org/x/sys/windows"
)

//go:embed appicon/classic.ico
var classicICO []byte

const (
	// appIconResource is the id Wails gives icon.ico in the exe (winc.AppIconID).
	appIconResource = 3
	imageIcon       = 1
	lrLoadFromFile  = 0x0010
	lrShared        = 0x8000
	wmSetIcon       = 0x0080
	iconSmall       = 0
	iconBig         = 1
	smCxIcon        = 11
	smCxSmIcon      = 49
)

var (
	procLoadImageW       = user32.NewProc("LoadImageW")
	procGetSystemMetrics = user32.NewProc("GetSystemMetrics")
	procOwnModule        = kernel32.NewProc("GetModuleHandleW")
)

// classicIconFile writes the classic icon where the shortcuts can point at it,
// if it is not there yet, and returns its path.
func classicIconFile(dataDir string) (string, error) {
	path := filepath.Join(dataDir, "app-icon", "classic.ico")
	if have, err := os.ReadFile(path); err == nil && bytes.Equal(have, classicICO) {
		return path, nil
	}
	if err := writeFileAtomic(path, classicICO, 0o644); err != nil {
		return "", fmt.Errorf("app icon: %w", err)
	}
	return path, nil
}

// showAppIcon gives every top-level window of the launcher the icon: its title
// bar's and its taskbar button's.
func showAppIcon(dataDir, icon string) error {
	var module, name uintptr = call(procOwnModule, 0), appIconResource
	flags := uintptr(lrShared)
	var path *uint16
	if icon == AppIconClassic {
		file, err := classicIconFile(dataDir)
		if err != nil {
			return err
		}
		if path, err = windows.UTF16PtrFromString(file); err != nil {
			return fmt.Errorf("app icon: %w", err)
		}
		module, flags = 0, lrLoadFromFile
	}
	// shortcut: an icon loaded from the file is never freed, as windows may
	// still show it; two small handles per switch or start.
	load := func(metric uintptr) (uintptr, error) {
		size := call(procGetSystemMetrics, metric)
		var handle uintptr
		var err error
		if path != nil {
			handle, err = callErr(procLoadImageW, module, uintptr(unsafe.Pointer(path)), imageIcon, size, size, flags)
		} else {
			handle, err = callErr(procLoadImageW, module, name, imageIcon, size, size, flags)
		}
		if handle == 0 {
			return 0, fmt.Errorf("app icon: load: %w", err)
		}
		return handle, nil
	}
	big, bigErr := load(smCxIcon)
	small, smallErr := load(smCxSmIcon)
	if err := errors.Join(bigErr, smallErr); err != nil {
		return err
	}
	own := windows.GetCurrentProcessId()
	enumWindows(func(hwnd windows.HWND) {
		var pid uint32
		if _, err := windows.GetWindowThreadProcessId(hwnd, &pid); err != nil || pid != own {
			return
		}
		// Posted, so a window that is busy never holds the caller up.
		call(procPostMessageW, uintptr(hwnd), wmSetIcon, iconBig, big)
		call(procPostMessageW, uintptr(hwnd), wmSetIcon, iconSmall, small)
	})
	return nil
}

// keepAppIcon points the launcher's own shortcuts at the icon: the Start menu's
// and the desktop's, which the setup made, and the taskbar's, which Windows
// copied from them when the player pinned the launcher. The exe keeps the icon
// it was built with, and so does its file in Explorer.
func keepAppIcon(dataDir, icon string) error {
	exe, err := os.Executable()
	if err != nil {
		return fmt.Errorf("app icon: %w", err)
	}
	classic, err := classicIconFile(dataDir)
	if err != nil {
		return err
	}
	shortcuts, err := appShortcuts()
	return errors.Join(err, setShortcutIcons(shortcuts, exe, classic, icon))
}
