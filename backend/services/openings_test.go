package services

import (
	"math/rand/v2"
	"slices"
	"testing"
)

var fourOpenings = []string{"current", "maglev", "sea", "castle"}

// Every opening plays once before any plays again, and none twice in a row
// across bags.
func TestNextOpeningPlaysEachOnceABag(t *testing.T) {
	r := rand.New(rand.NewPCG(1, 2))
	var bag []string
	last := ""
	for round := 0; round < 50; round++ {
		played := make([]string, 0, len(fourOpenings))
		for range fourOpenings {
			var pick string
			pick, bag = NextOpening(fourOpenings, bag, last, r.IntN)
			if pick == last {
				t.Fatalf("round %d: %q twice in a row", round, pick)
			}
			played = append(played, pick)
			last = pick
		}
		slices.Sort(played)
		want := slices.Sorted(slices.Values(fourOpenings))
		if !slices.Equal(played, want) {
			t.Fatalf("round %d played %v", round, played)
		}
		if len(bag) != 0 {
			t.Fatalf("round %d left %v", round, bag)
		}
	}
}

// A stored opening the list no longer names is dropped; a new one waits for
// the next bag.
func TestNextOpeningDropsUnknownIDs(t *testing.T) {
	first := func(n int) int { return 0 }
	pick, bag := NextOpening([]string{"sea", "loop"}, []string{"gone", "sea"}, "", first)
	if pick != "sea" || len(bag) != 0 {
		t.Fatalf("got %q, %v", pick, bag)
	}
	if pick, _ := NextOpening([]string{"sea"}, nil, "sea", first); pick != "sea" {
		t.Fatalf("a list of one plays it again, got %q", pick)
	}
}

func TestValidateOpeningIDs(t *testing.T) {
	for name, ids := range map[string][]string{
		"none":     nil,
		"too many": slices.Repeat([]string{"a"}, maxOpenings+1),
		"shape":    {"Sea"},
		"path":     {"../sea"},
		"twice":    {"sea", "sea"},
	} {
		t.Run(name, func(t *testing.T) {
			if ValidateOpeningIDs(ids) == nil {
				t.Fatalf("%v accepted", ids)
			}
		})
	}
	if err := ValidateOpeningIDs(fourOpenings); err != nil {
		t.Fatal(err)
	}
}
