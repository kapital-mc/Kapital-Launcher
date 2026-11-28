package services

import (
	"math/rand/v2"
	"slices"
	"testing"
)

var (
	nineMinimal = []string{"current", "buildsite", "airship", "maglev", "paste", "scaffold", "schematic", "outpost", "horizons"}
	fiveFull    = []string{"rocket", "sea", "ravana", "loop", "castle"}
)

// A bag is every minimal opening once and one screen-filling one; the
// screen-filling ones take turns across bags, and nothing plays twice in a row.
func TestNextOpeningBagsOneFullAmongMinimal(t *testing.T) {
	r := rand.New(rand.NewPCG(1, 2))
	var rot OpeningRotation
	fulls := []string{}
	for round := 0; round < 50; round++ {
		played := []string{}
		for range len(nineMinimal) + 1 {
			var pick string
			last := rot.Last
			pick, rot = NextOpening(nineMinimal, fiveFull, rot, r.IntN)
			if pick == last {
				t.Fatalf("round %d: %q twice in a row", round, pick)
			}
			played = append(played, pick)
		}
		if len(rot.Bag) != 0 {
			t.Fatalf("round %d left %v", round, rot.Bag)
		}
		var minimal []string
		for _, id := range played {
			if slices.Contains(fiveFull, id) {
				fulls = append(fulls, id)
			} else {
				minimal = append(minimal, id)
			}
		}
		slices.Sort(minimal)
		if !slices.Equal(minimal, slices.Sorted(slices.Values(nineMinimal))) {
			t.Fatalf("round %d played %v", round, played)
		}
	}
	if len(fulls) != 50 {
		t.Fatalf("%d screen-filling in 50 bags", len(fulls))
	}
	for i := 0; i+len(fiveFull) <= len(fulls); i += len(fiveFull) {
		turn := slices.Sorted(slices.Values(fulls[i : i+len(fiveFull)]))
		if !slices.Equal(turn, slices.Sorted(slices.Values(fiveFull))) {
			t.Fatalf("turn %d played %v", i/len(fiveFull), turn)
		}
	}
}

// A stored opening the lists no longer name is dropped; a new one waits for
// the next bag.
func TestNextOpeningDropsUnknownIDs(t *testing.T) {
	first := func(n int) int { return 0 }
	rot := OpeningRotation{Bag: []string{"gone", "sea"}, Full: []string{"gone"}}
	pick, rot := NextOpening([]string{"current"}, []string{"sea", "loop"}, rot, first)
	if pick != "sea" || len(rot.Bag) != 0 || len(rot.Full) != 0 {
		t.Fatalf("got %q, %+v", pick, rot)
	}
	if pick, _ := NextOpening([]string{"sea"}, nil, OpeningRotation{Last: "sea"}, first); pick != "sea" {
		t.Fatalf("a list of one plays it again, got %q", pick)
	}
}

func TestValidateOpeningIDs(t *testing.T) {
	for name, lists := range map[string][2][]string{
		"none":       {nil, nil},
		"no minimal": {nil, {"sea"}},
		"too many":   {slices.Repeat([]string{"a"}, maxOpenings), {"b"}},
		"shape":      {{"Sea"}, nil},
		"path":       {{"current"}, {"../sea"}},
		"twice":      {{"sea"}, {"sea"}},
	} {
		t.Run(name, func(t *testing.T) {
			if ValidateOpeningIDs(lists[0], lists[1]) == nil {
				t.Fatalf("%v accepted", lists)
			}
		})
	}
	if err := ValidateOpeningIDs(nineMinimal, fiveFull); err != nil {
		t.Fatal(err)
	}
}
