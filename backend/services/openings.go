package services

import (
	"errors"
	"fmt"
	"regexp"
	"slices"
)

// openingID is the shape of a launch opening's id: what the frontend's lists
// name, and all a settings file may hold of one.
var openingID = regexp.MustCompile(`^[a-z][a-z0-9-]{0,31}$`)

// maxOpenings bounds the lists the frontend sends, both together.
const maxOpenings = 32

// ValidateOpeningIDs checks the frontend's two lists of openings, the minimal
// ones and the screen-filling ones: one to 32 ids in all with at least one
// minimal, each of the opening id shape, none twice across both.
func ValidateOpeningIDs(minimal, full []string) error {
	n := len(minimal) + len(full)
	if len(minimal) == 0 || n > maxOpenings {
		return fmt.Errorf("openings: %d minimal of %d ids, want 1 to %d with one minimal", len(minimal), n, maxOpenings)
	}
	seen := make(map[string]bool, n)
	for _, id := range slices.Concat(minimal, full) {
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

// OpeningRotation is what the settings keep between starts: Bag, the openings
// still to play before a new bag; Full, the screen-filling ones still to get a
// place in a bag; and Last, the one that played last.
type OpeningRotation struct {
	Bag  []string
	Full []string
	Last string
}

// NextOpening draws the opening to play. A bag holds every minimal opening
// once and one screen-filling one, in a random order, so a screen-filling
// opening plays once in len(minimal)+1 starts, and each takes its turn before
// any has a second. A new bag never starts with r.Last, so no opening plays
// twice in a row. A stored id the lists no longer name is dropped; an opening
// new to them joins the next bag. intn(n) is a random number in [0, n).
func NextOpening(minimal, full []string, r OpeningRotation, intn func(int) int) (string, OpeningRotation) {
	bag := keep(r.Bag, slices.Concat(minimal, full))
	fulls := keep(r.Full, full)
	if len(bag) == 0 {
		if len(fulls) == 0 {
			fulls = shuffle(full, "", intn)
		}
		bag = slices.Clone(minimal)
		if len(fulls) > 0 {
			bag, fulls = append(bag, fulls[0]), fulls[1:]
		}
		bag = shuffle(bag, r.Last, intn)
	}
	return bag[0], OpeningRotation{Bag: bag[1:], Full: fulls, Last: bag[0]}
}

// keep returns the ids of list that known names, in order.
func keep(list, known []string) []string {
	out := make([]string, 0, len(list))
	for _, id := range list {
		if slices.Contains(known, id) {
			out = append(out, id)
		}
	}
	return out
}

// shuffle returns ids in a random order that does not start with first,
// unless ids holds nothing else.
func shuffle(ids []string, first string, intn func(int) int) []string {
	out := slices.Clone(ids)
	for i := len(out) - 1; i > 0; i-- {
		j := intn(i + 1)
		out[i], out[j] = out[j], out[i]
	}
	if len(out) > 1 && out[0] == first {
		j := 1 + intn(len(out)-1)
		out[0], out[j] = out[j], out[0]
	}
	return out
}
