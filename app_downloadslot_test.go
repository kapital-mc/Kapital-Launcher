package main

import (
	"context"
	"errors"
	"testing"
	"time"

	"kapital/backend/models"
)

func TestDownloadSlotQueuesInOrder(t *testing.T) {
	var slot downloadSlot
	_, doneA, err := slot.begin(t.Context(), "a", nil)
	if err != nil {
		t.Fatal(err)
	}
	if _, _, err := slot.begin(t.Context(), "a", nil); err == nil {
		t.Fatal("a second download for one chapter was not refused")
	}
	started := make(chan string, 2)
	queued := make(chan string, 2)
	for _, id := range []string{"b", "c"} {
		go func() {
			_, done, err := slot.begin(t.Context(), id, func() { queued <- id })
			if err != nil {
				started <- "error " + id
				return
			}
			started <- id
			done()
		}()
		if got := <-queued; got != id {
			t.Fatalf("queued %s, want %s", got, id)
		}
	}
	if !slot.busy("b") || !slot.busy("c") {
		t.Error("a waiting download is not busy")
	}
	select {
	case id := <-started:
		t.Fatalf("%s started while a ran", id)
	case <-time.After(20 * time.Millisecond):
	}
	doneA()
	doneA()
	for _, want := range []string{"b", "c"} {
		if got := <-started; got != want {
			t.Fatalf("started %s, want %s", got, want)
		}
	}
	if slot.running() {
		t.Error("the slot is still held")
	}
}

func TestDownloadSlotCancelsAWaitingDownload(t *testing.T) {
	var slot downloadSlot
	_, done, err := slot.begin(t.Context(), "a", nil)
	if err != nil {
		t.Fatal(err)
	}
	defer done()
	queued := make(chan struct{})
	result := make(chan error)
	go func() {
		_, _, err := slot.begin(t.Context(), "b", func() { close(queued) })
		result <- err
	}()
	<-queued
	if !slot.stop("b") {
		t.Fatal("the waiting download was not found")
	}
	if err := <-result; !errors.Is(err, context.Canceled) {
		t.Fatalf("got %v", err)
	}
	if slot.busy("b") || !slot.busy("a") {
		t.Error("the cancel reached the wrong download")
	}
}

// A world asked for while another chapter's world downloads waits its turn
// instead of being refused, and runs once the first is done.
func TestDownloadWorldWaitsForAnother(t *testing.T) {
	app, _, _ := worldApp(t)
	phases := make(chan string, 64)
	app.worlds.emit = func(p models.WorldDownloadProgress) { phases <- p.Phase }
	_, doneOther, err := app.worlds.begin(t.Context(), "luxemburg", nil)
	if err != nil {
		t.Fatal(err)
	}
	result := make(chan error)
	go func() {
		_, err := app.DownloadWorld("frangfurd", false)
		result <- err
	}()
	if got := <-phases; got != "queued" {
		t.Fatalf("first event %q", got)
	}
	if info, err := app.GetWorld("frangfurd"); err != nil || !info.Downloading || info.Available {
		t.Errorf("while waiting: %+v %v", info, err)
	}
	doneOther()
	if err := <-result; err != nil {
		t.Fatal(err)
	}
}

func TestDownloadWorldCancelledWhileWaiting(t *testing.T) {
	app, _, _ := worldApp(t)
	phases := make(chan string, 64)
	app.worlds.emit = func(p models.WorldDownloadProgress) { phases <- p.Phase }
	_, doneOther, err := app.worlds.begin(t.Context(), "luxemburg", nil)
	if err != nil {
		t.Fatal(err)
	}
	defer doneOther()
	result := make(chan error)
	go func() {
		_, err := app.DownloadWorld("frangfurd", false)
		result <- err
	}()
	<-phases
	if ok, err := app.CancelWorld("frangfurd"); err != nil || !ok {
		t.Fatalf("cancel: %v %v", ok, err)
	}
	if err := <-result; !errors.Is(err, errWorldCancelled) {
		t.Fatalf("got %v", err)
	}
	if got := <-phases; got != "cancelled" {
		t.Errorf("last event %q", got)
	}
	if info, err := app.GetWorld("frangfurd"); err != nil || info.Downloading || !info.Available {
		t.Errorf("after: %+v %v", info, err)
	}
}
