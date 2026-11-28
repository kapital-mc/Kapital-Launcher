package services

import (
	"errors"
	"fmt"
	"regexp"
)

// openingID is the shape of a launch opening's id: what the frontend's list
// names, and all a settings file may hold of one.
var openingID = regexp.MustCompile(`^[a-z][a-z0-9-]{0,31}$`)

// maxOpenings bounds the list the frontend sends.
const maxOpenings = 32

// ValidateOpeningIDs checks the frontend's list of openings: one to 32 ids,
// each of the opening id shape, none twice.
func ValidateOpeningIDs(ids []string) error {
	if len(ids) == 0 || len(ids) > maxOpenings {
		return fmt.Errorf("openings: %d ids, want 1 to %d", len(ids), maxOpenings)
	}
	seen := make(map[string]bool, len(ids))
	for _, id := range ids {
		if !openingID.MatchString(id) {
			return errors.New("openings: an id is not an opening id")
		}
		if seen[id] {
			return fmt.Errorf("openings: %q listed twice", id)
		}
		seen[id] = true
	}
	return nil
}

// NextOpening draws the opening to play from the shuffle bag: every opening of
// ids plays once, in a random order, before any plays again. A bag entry ids no
// longer lists is dropped; an opening new to ids joins the next bag. A new bag
// never starts with last, the one that played before it, so no opening plays
// twice in a row. intn(n) is a random number in [0, n). It returns the opening
// and the bag left after it.
func NextOpening(ids, bag []string, last string, intn func(int) int) (string, []string) {
	known := make(map[string]bool, len(ids))
	for _, id := range ids {
		known[id] = true
	}
	rest := make([]string, 0, len(bag))
	for _, id := range bag {
		if known[id] {
			rest = append(rest, id)
		}
	}
	if len(rest) == 0 {
		rest = append(rest, ids...)
		for i := len(rest) - 1; i > 0; i-- {
			j := intn(i + 1)
			rest[i], rest[j] = rest[j], rest[i]
		}
		if len(rest) > 1 && rest[0] == last {
			j := 1 + intn(len(rest)-1)
			rest[0], rest[j] = rest[j], rest[0]
		}
	}
	return rest[0], rest[1:]
}
