package services

import (
	"errors"
	"slices"

	"kapital/backend/models"
)

// The launcher's own icon (AppSettings.AppIcon, ADR-19): the one built into the
// app, or the one it had until 2026-11-01.
const (
	AppIconDefault = "default"
	AppIconClassic = "classic"
)

var appIcons = []string{AppIconDefault, AppIconClassic}

// AppIcon is the icon the launcher shows: the stored choice, the built-in one
// when there is none.
func AppIcon(s models.AppSettings) string {
	if s.AppIcon == AppIconClassic {
		return AppIconClassic
	}
	return AppIconDefault
}

// ApplyAppIcon shows icon on the running launcher and leaves it where the
// system looks while the launcher is closed: its shortcuts on Windows, its
// bundle on macOS. Each half is tried whatever the other came to. One call at a
// time: macOS sets a bundle's icon on one thread only.
func ApplyAppIcon(dataDir, icon string) error {
	return errors.Join(ShowAppIcon(dataDir, icon), keepAppIcon(dataDir, icon))
}

func validAppIcon(icon string) bool { return icon == "" || slices.Contains(appIcons, icon) }
