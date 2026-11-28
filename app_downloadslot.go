package main

import (
	"context"
	"fmt"
	"sync"
)

// downloadSlot is one kind of chapter download (terrain, a world): at most one
// runs at a time, and it can be asked about and cancelled by chapter.
type downloadSlot struct {
	// what names the kind in the refusal while one runs.
	what string

	mu      sync.Mutex
	chapter string
	cancel  context.CancelFunc
}

// begin claims the slot for a chapter, returning its context and the release
// (safe to call twice), or an error while another download runs.
func (t *downloadSlot) begin(parent context.Context, chapterID string) (context.Context, func(), error) {
	t.mu.Lock()
	defer t.mu.Unlock()
	if t.cancel != nil {
		return nil, nil, fmt.Errorf("another %s download is under way; wait for it or cancel it first", t.what)
	}
	ctx, cancel := context.WithCancel(parent)
	t.chapter, t.cancel = chapterID, cancel
	return ctx, sync.OnceFunc(func() {
		t.mu.Lock()
		defer t.mu.Unlock()
		cancel()
		t.chapter, t.cancel = "", nil
	}), nil
}

func (t *downloadSlot) busy(chapterID string) bool {
	t.mu.Lock()
	defer t.mu.Unlock()
	return t.cancel != nil && t.chapter == chapterID
}

// running is whether a download of this kind is under way for any chapter.
func (t *downloadSlot) running() bool {
	t.mu.Lock()
	defer t.mu.Unlock()
	return t.cancel != nil
}

// stop cancels the chapter's download, reporting whether one was running.
func (t *downloadSlot) stop(chapterID string) bool {
	t.mu.Lock()
	defer t.mu.Unlock()
	if t.cancel == nil || t.chapter != chapterID {
		return false
	}
	t.cancel()
	return true
}
