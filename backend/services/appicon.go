package services

import (
	"errors"
	"slices"
	"sync"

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

// appIconMu keeps two changes of the icon apart; macOS allows setIcon on one
// thread at a time.
var appIconMu sync.Mutex

// ApplyAppIcon shows icon on the running launcher and leaves it where the
// system looks while the launcher is closed: its shortcuts on Windows, its
// bundle on macOS. Each half is tried whatever the other came to.
func ApplyAppIcon(dataDir, icon string) error {
	appIconMu.Lock()
	defer appIconMu.Unlock()
	return errors.Join(showAppIcon(dataDir, icon), keepAppIcon(dataDir, icon))
}

// ShowAppIcon is ApplyAppIcon's first half alone, for a window opened since.
func ShowAppIcon(dataDir, icon string) error {
	appIconMu.Lock()
	defer appIconMu.Unlock()
	return showAppIcon(dataDir, icon)
}

func validAppIcon(icon string) bool { return icon == "" || slices.Contains(appIcons, icon) }
