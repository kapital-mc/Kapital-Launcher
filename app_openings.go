package main

import (
	"math/rand/v2"

	"kapital/backend/models"
	"kapital/backend/services"
)

// NextOpening picks the launch opening to play on this start from ids, the
// openings this build has, and records it: the shuffle bag and the last one
// played are kept in settings (services.NextOpening), so each plays once
// before any repeats, across starts.
func (a *App) NextOpening(ids []string) (string, error) {
	if err := services.ValidateOpeningIDs(ids); err != nil {
		return "", err
	}
	var pick string
	err := a.settings.Update(func(s *models.AppSettings) error {
		pick, s.OpeningBag = services.NextOpening(ids, s.OpeningBag, s.OpeningLast, rand.IntN)
		s.OpeningLast = pick
		return nil
	})
	return pick, err
}
