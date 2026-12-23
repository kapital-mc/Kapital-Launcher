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
//
// At a start only the classic icon has to be put back, on the new window and on
// an app or shortcut an update replaced. An icon the player gave the app by hand
// stays then.
func (a *App) syncAppIcon(atStart bool) {
	a.iconMu.Lock()
	defer a.iconMu.Unlock()
	settings, err := a.settings.Load()
	if err != nil {
		slog.Warn("settings for the app icon", "error", err)
		return
	}
	icon := services.AppIcon(settings)
	if atStart && icon == services.AppIconDefault {
		return
	}
	if err := a.applyIcon(a.dataDir, icon); err != nil {
		slog.Warn("app icon not applied everywhere", "icon", icon, "error", err)
		return
	}
	slog.Info("app icon applied", "icon", icon)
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
