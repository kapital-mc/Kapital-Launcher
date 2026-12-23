package main

import (
	"log/slog"

	"kapital/backend/models"
	"kapital/backend/services"
)

// syncAppIcon puts the stored icon choice in place (ADR-19). It reads the file
// rather than taking the choice, so of two quick saves the last one stands. An
// icon the system would not take is logged and the choice stays: the next
// start tries again.
func (a *App) syncAppIcon() {
	a.iconMu.Lock()
	defer a.iconMu.Unlock()
	settings, err := a.settings.Load()
	if err != nil {
		slog.Warn("settings for the app icon", "error", err)
		return
	}
	icon := services.AppIcon(settings)
	if err := a.applyIcon(a.dataDir, icon); err != nil {
		slog.Warn("app icon not applied everywhere", "icon", icon, "error", err)
		return
	}
	slog.Info("app icon applied", "icon", icon)
}

// restoreAppIcon is syncAppIcon at a start, for a window that opened with the
// built-in icon and an app or shortcut an update replaced. The built-in icon
// needs nothing, and an icon the player gave the app by hand stays.
func (a *App) restoreAppIcon() {
	settings, err := a.settings.Load()
	if err != nil {
		slog.Warn("settings for the app icon", "error", err)
		return
	}
	if services.AppIcon(settings) != services.AppIconDefault {
		a.syncAppIcon()
	}
}

// showCardIcon gives the loading card's window, which opened with the built-in
// icon, the chosen one.
func (a *App) showCardIcon(settings models.AppSettings) {
	icon := services.AppIcon(settings)
	if icon == services.AppIconDefault {
		return
	}
	if err := a.showIcon(a.dataDir, icon); err != nil {
		slog.Warn("app icon of the loading card", "error", err)
	}
}
