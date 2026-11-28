package main

import (
	"testing"

	"kapital/backend/models"
)

// The bag is kept across starts, and a save from the settings screen leaves it.
func TestNextOpeningKeepsTheBagAcrossSaves(t *testing.T) {
	app := newTestApp(t)
	minimal := []string{"current", "maglev"}
	first, err := app.NextOpening(minimal, nil)
	if err != nil {
		t.Fatal(err)
	}
	if err := app.SaveSettings(models.AppSettings{Theme: "light", OpeningBag: []string{"x"}, OpeningFull: []string{"x"}, OpeningLast: "x"}); err != nil {
		t.Fatal(err)
	}
	second, err := app.NextOpening(minimal, nil)
	if err != nil || second == first {
		t.Fatalf("first %q, second %q, %v", first, second, err)
	}
	got, err := app.GetSettings()
	if err != nil || got.OpeningBag != nil || got.OpeningFull != nil || got.OpeningLast != "" {
		t.Fatalf("GetSettings handed back %+v, %v", got, err)
	}
}

func TestNextOpeningRefusesABadList(t *testing.T) {
	app := newTestApp(t)
	if _, err := app.NextOpening([]string{"current"}, []string{"../settings"}); err == nil {
		t.Fatal("accepted")
	}
}
