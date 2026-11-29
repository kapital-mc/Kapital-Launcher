package main

import (
	"context"
	"fmt"
	"sync"
)

// downloadSlot is one kind of chapter download (terrain, a world): one runs at
// a time and the others wait their turn in the order they were asked for. Two
// at once would share the same connection and finish no sooner, and each would
// check the free space as if it were alone. A download, waiting or running, can
// be asked about and cancelled by chapter.
type downloadSlot struct {
	// what names the kind in the refusal of a second download for one chapter.
	what string

	mu sync.Mutex
	// turn holds the running download's token; a waiting one blocks sending.
	// The runtime serves a channel's blocked senders first in, first out.
	turn chan struct{}
	// cancel holds every chapter's download, waiting or running.
	cancel map[string]context.CancelFunc
}

// begin claims the slot for a chapter, waiting while another download runs,
// and returns its context and the release (safe to call twice). queued, when
// set, hears that the download waits. A download cancelled while it waits
// answers its context's error. A second download for the same chapter is
// refused.
func (t *downloadSlot) begin(parent context.Context, chapterID string, queued func()) (context.Context, func(), error) {
	t.mu.Lock()
	if t.turn == nil {
		t.turn = make(chan struct{}, 1)
		t.cancel = map[string]context.CancelFunc{}
	}
	if _, ok := t.cancel[chapterID]; ok {
		t.mu.Unlock()
		return nil, nil, fmt.Errorf("this chapter's %s download is already under way", t.what)
	}
	ctx, cancel := context.WithCancel(parent)
	t.cancel[chapterID] = cancel
	t.mu.Unlock()
	forget := func() {
		t.mu.Lock()
		defer t.mu.Unlock()
		cancel()
		delete(t.cancel, chapterID)
	}

	select {
	case t.turn <- struct{}{}:
	default:
		if queued != nil {
			queued()
		}
		select {
		case t.turn <- struct{}{}:
		case <-ctx.Done():
			forget()
			return nil, nil, ctx.Err()
		}
	}
	return ctx, sync.OnceFunc(func() {
		forget()
		<-t.turn
	}), nil
}

// busy is whether the chapter has a download waiting or running.
func (t *downloadSlot) busy(chapterID string) bool {
	t.mu.Lock()
	defer t.mu.Unlock()
	_, ok := t.cancel[chapterID]
	return ok
}

// running is whether a download of this kind waits or runs for any chapter.
func (t *downloadSlot) running() bool {
	t.mu.Lock()
	defer t.mu.Unlock()
	return len(t.cancel) > 0
}

// stop cancels the chapter's download, waiting or running, reporting whether
// there was one.
func (t *downloadSlot) stop(chapterID string) bool {
	t.mu.Lock()
	defer t.mu.Unlock()
	cancel, ok := t.cancel[chapterID]
	if ok {
		cancel()
	}
	return ok
}
