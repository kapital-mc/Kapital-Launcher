package services

import (
	"os"
	"path/filepath"
	"testing"

	"kapital/backend/models"
)

func TestAppIconDefaultsToTheBuiltInOne(t *testing.T) {
	for stored, want := range map[string]string{
		"": AppIconDefault, "nonsense": AppIconDefault,
		AppIconDefault: AppIconDefault, AppIconClassic: AppIconClassic,
	} {
		if got := AppIcon(models.AppSettings{AppIcon: stored}); got != want {
			t.Errorf("%q: got %q want %q", stored, got, want)
		}
	}
}

func TestSettingsValidateTheAppIcon(t *testing.T) {
	for icon, ok := range map[string]bool{
		"": true, AppIconDefault: true, AppIconClassic: true,
		"Classic": false, "../icon.png": false,
	} {
		if err := ValidateSettings(models.AppSettings{Theme: "dark", AppIcon: icon}); (err == nil) != ok {
			t.Errorf("%q: %v", icon, err)
		}
	}
}

func TestSettingsDropAnUnknownAppIcon(t *testing.T) {
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, SettingsFileName), []byte(`{"theme":"dark","appIcon":"gold"}`), 0o600); err != nil {
		t.Fatal(err)
	}
	if got, err := NewSettingsService(dir).Load(); err != nil || got.AppIcon != "" {
		t.Fatalf("got %q, %v", got.AppIcon, err)
	}
}
