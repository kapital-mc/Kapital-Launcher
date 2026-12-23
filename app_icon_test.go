package main

import (
	"errors"
	"slices"
	"testing"

	"kapital/backend/models"
	"kapital/backend/services"
)

// recordIcons swaps the calls that reach the system for a list of what they
// were asked for.
func recordIcons(app *App) *[]string {
	var got []string
	app.applyIcon = func(_, icon string) error {
		got = append(got, "apply "+icon)
		return errors.New("a failure is logged, not returned")
	}
	app.showIcon = func(_, icon string) error {
		got = append(got, "show "+icon)
		return nil
	}
	return &got
}

func TestSaveSettingsAppliesAChangedAppIcon(t *testing.T) {
	app := newTestApp(t)
	got := recordIcons(app)
	for _, s := range []models.AppSettings{
		{Theme: "dark"},
		{Theme: "dark", AppIcon: services.AppIconDefault},
		{Theme: "dark", AppIcon: services.AppIconClassic},
		{Theme: "light", AppIcon: services.AppIconClassic},
		{Theme: "light", AppIcon: services.AppIconDefault},
	} {
		if err := app.SaveSettings(s); err != nil {
			t.Fatal(err)
		}
	}
	if want := []string{"apply classic", "apply default"}; !slices.Equal(*got, want) {
		t.Fatalf("got %v, want %v", *got, want)
	}
}

func TestStartRestoresOnlyTheClassicIcon(t *testing.T) {
	for icon, want := range map[string][]string{
		services.AppIconDefault: nil,
		services.AppIconClassic: {"apply classic", "show classic"},
	} {
		app := newTestApp(t)
		s := models.AppSettings{Theme: "dark", AppIcon: icon}
		if err := app.settings.Save(s); err != nil {
			t.Fatal(err)
		}
		got := recordIcons(app)
		app.syncAppIcon(true)
		app.showCardIcon(s)
		if !slices.Equal(*got, want) {
			t.Errorf("%s: got %v, want %v", icon, *got, want)
		}
	}
}
