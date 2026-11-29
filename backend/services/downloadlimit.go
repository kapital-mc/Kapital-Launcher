package services

import (
	"context"
	"io"
	"net/http"
	"sync"
	"time"
)

// downloadLimitChoices are the slider's steps, in MB a second; 0 is no cap.
// A megabyte here is 10^6 bytes, the network's unit, so the screen can say
// 10 MB/s is 80 Mbit/s. Settings holds the stored value to them on load and
// on save.
var downloadLimitChoices = []int{0, 1, 2, 5, 10, 20, 30, 40, 50}

// downloadRate is the one budget every large download draws on: worlds,
// Distant Horizons terrain, the launcher's own update, the managed Prism and
// the Tailscale installer. Shared, so two downloads at once stay under the cap
// together.
var downloadRate = &rateLimit{}

// SetDownloadLimit applies a cap in MB a second, 0 for none. A download
// already running follows it from its next read.
func SetDownloadLimit(mbPerSecond int) {
	downloadRate.set(int64(mbPerSecond) * 1_000_000)
}

// downloadTransport is the transport of every client that fetches a large
// file. Reading a response more slowly than the line allows fills the socket's
// receive window, and TCP then slows the sender down to the cap.
var downloadTransport http.RoundTripper = throttledTransport{rate: downloadRate}

// rateLimit lets bytes through at rate a second: each read books its bytes,
// and the reader waits until the bytes booked so far are paid for.
type rateLimit struct {
	mu   sync.Mutex
	rate int64     // bytes a second; 0 is no limit
	due  time.Time // when the bytes booked so far have been paid for
}

// set changes the rate. What was booked at the old rate is forgiven, so a
// lower cap applies at once and a raised one does not wait out the old debt.
func (l *rateLimit) set(bytesPerSecond int64) {
	l.mu.Lock()
	defer l.mu.Unlock()
	l.rate = max(bytesPerSecond, 0)
	l.due = time.Time{}
}

// book counts n bytes read at now and returns how long to wait before the next
// read. Time not used while nothing was read is not saved up, so a download
// that starts after a pause never bursts past the cap.
func (l *rateLimit) book(n int, now time.Time) time.Duration {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.rate == 0 || n <= 0 {
		return 0
	}
	if l.due.Before(now) {
		l.due = now
	}
	l.due = l.due.Add(time.Duration(int64(n) * int64(time.Second) / l.rate))
	return l.due.Sub(now)
}

// throttledTransport reads http.DefaultTransport at each request rather than
// holding it, so a test that swaps it to refuse the network still sees every
// request.
type throttledTransport struct {
	rate *rateLimit
}

func (t throttledTransport) RoundTrip(req *http.Request) (*http.Response, error) {
	resp, err := http.DefaultTransport.RoundTrip(req)
	if err != nil {
		return nil, err
	}
	resp.Body = &throttledBody{ReadCloser: resp.Body, ctx: req.Context(), rate: t.rate}
	return resp, nil
}

type throttledBody struct {
	io.ReadCloser
	ctx  context.Context
	rate *rateLimit
}

func (b *throttledBody) Read(p []byte) (int, error) {
	n, err := b.ReadCloser.Read(p)
	if wait := b.rate.book(n, time.Now()); wait > 0 {
		timer := time.NewTimer(wait)
		defer timer.Stop()
		select {
		case <-timer.C:
		case <-b.ctx.Done():
			return n, b.ctx.Err()
		}
	}
	return n, err
}
