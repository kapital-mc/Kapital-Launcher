//go:build darwin && cgo

package services

/*
#cgo CFLAGS: -x objective-c -fobjc-arc
#cgo LDFLAGS: -framework AppKit
#include <stdlib.h>
#include "appicon_darwin.h"
*/
import "C"

import (
	_ "embed"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"unsafe"
)

//go:embed appicon/classic.png
var classicPNG []byte

// customIconFile is the file macOS keeps a bundle's custom icon in, at the
// bundle's root. The picture is in its resource fork.
const customIconFile = "Icon\r"

// ShowAppIcon sets the Dock's and the app switcher's icon while the launcher runs.
func ShowAppIcon(_, icon string) error {
	data, size := iconData(icon)
	C.kapitalShowAppIcon(data, size)
	return nil
}

// keepAppIcon gives the bundle a custom icon, as pasting one into Finder's Get
// Info does, or takes it off again: what Finder, Launchpad and the Dock show
// while the launcher is closed. Nothing inside Contents changes. An update
// replaces the whole bundle, so the next start puts the icon back.
func keepAppIcon(_, icon string) error {
	exe, err := os.Executable()
	if err != nil {
		return fmt.Errorf("app icon: %w", err)
	}
	bundle, err := bundleTarget(exe)
	if err != nil {
		return fmt.Errorf("app icon: %w", err)
	}
	return setBundleIcon(bundle, icon)
}

func setBundleIcon(bundle, icon string) error {
	_, err := os.Lstat(filepath.Join(bundle, customIconFile))
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return fmt.Errorf("app icon: %w", err)
	}
	if (err == nil) == (icon == AppIconClassic) {
		return nil
	}
	path := C.CString(bundle)
	defer C.free(unsafe.Pointer(path))
	data, size := iconData(icon)
	if C.kapitalSetBundleIcon(path, data, size) == 0 {
		return fmt.Errorf("app icon: macOS did not set the icon of %s", bundle)
	}
	return nil
}

// iconData is the picture for the calls below, nil for the bundle's own.
func iconData(icon string) (unsafe.Pointer, C.int) {
	if icon != AppIconClassic {
		return nil, 0
	}
	return unsafe.Pointer(&classicPNG[0]), C.int(len(classicPNG))
}
