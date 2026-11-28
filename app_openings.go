package main

import (
	"math/rand/v2"

	"kapital/backend/models"
	"kapital/backend/services"
)

// NextOpening picks the launch opening to play on this start from the
// openings this build has, minimal and screen-filling, and records it: the
// rotation is kept in settings (services.NextOpening), so a screen-filling
// opening plays once for every round of the minimal ones, across starts.
func (a *App) NextOpening(minimal, full []string) (string, error) {
	if err := services.ValidateOpeningIDs(minimal, full); err != nil {
		return "", err
	}
	var pick string
	err := a.settings.Update(func(s *models.AppSettings) error {
		var r services.OpeningRotation
		pick, r = services.NextOpening(minimal, full, services.OpeningRotation{
			Bag: s.OpeningBag, Full: s.OpeningFull, Last: s.OpeningLast,
		}, rand.IntN)
		s.OpeningBag, s.OpeningFull, s.OpeningLast = r.Bag, r.Full, r.Last
		return nil
	})
	return pick, err
}
