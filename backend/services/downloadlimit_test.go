package services

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"kapital/backend/models"
)

func TestRateLimitBooksBytesAtTheRate(t *testing.T) {
	l := &rateLimit{}
	t0 := time.Unix(1000, 0)
	if d := l.book(500, t0); d != 0 {
		t.Fatalf("no limit waits %v", d)
	}
	l.set(1000)
	if d := l.book(500, t0); d != 500*time.Millisecond {
		t.Fatalf("500 bytes at 1000/s: %v", d)
	}
	if d := l.book(500, t0); d != time.Second {
		t.Fatalf("a second read queues behind the first: %v", d)
	}
	// Five idle seconds later the next read pays only for itself.
	if d := l.book(100, t0.Add(5*time.Second)); d != 100*time.Millisecond {
		t.Fatalf("idle time is not saved up: %v", d)
	}
}

func TestRateLimitSetForgivesTheOldRatesDebt(t *testing.T) {
	l := &rateLimit{}
	t0 := time.Unix(1000, 0)
	l.set(10)
	l.book(1000, t0) // 100 s owed at 10 B/s
	l.set(1000)
	if d := l.book(100, t0); d != 100*time.Millisecond {
		t.Fatalf("a raised cap starts afresh: %v", d)
	}
	l.set(0)
	if d := l.book(1<<20, t0); d != 0 {
		t.Fatalf("no cap waits %v", d)
	}
}

func TestThrottledTransportSlowsTheBody(t *testing.T) {
	const size = 64 << 10
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write(make([]byte, size)) //nolint:errcheck // the test reads what arrives
	}))
	defer srv.Close()
	rate := &rateLimit{}
	rate.set(256 << 10) // a quarter of a second for 64 KiB
	client := &http.Client{Transport: throttledTransport{rate: rate}}

	start := time.Now()
	resp, err := client.Get(srv.URL)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close() //nolint:errcheck // read-only body
	n, err := io.Copy(io.Discard, resp.Body)
	if err != nil || n != size {
		t.Fatalf("read %d bytes: %v", n, err)
	}
	if took := time.Since(start); took < 200*time.Millisecond {
		t.Fatalf("64 KiB at 256 KiB/s took %v", took)
	}
}

func TestThrottledBodyStopsWaitingOnCancel(t *testing.T) {
	rate := &rateLimit{}
	rate.set(1) // a byte a second: a 1 KiB read would wait 17 minutes
	ctx, cancel := context.WithCancel(context.Background())
	body := &throttledBody{ReadCloser: io.NopCloser(strings.NewReader(strings.Repeat("x", 1024))), ctx: ctx, rate: rate}
	time.AfterFunc(20*time.Millisecond, cancel)

	start := time.Now()
	_, err := body.Read(make([]byte, 1024))
	if !errors.Is(err, context.Canceled) {
		t.Fatalf("want the cancel, got %v", err)
	}
	if took := time.Since(start); took > 5*time.Second {
		t.Fatalf("the wait outlived its context by %v", took)
	}
}

func TestDownloadLimitSettingIsHeldToTheChoices(t *testing.T) {
	base := models.DefaultSettings()
	for _, n := range downloadLimitChoices {
		s := base
		s.DownloadLimit = n
		if err := ValidateSettings(s); err != nil {
			t.Errorf("%d: %v", n, err)
		}
	}
	for _, n := range []int{-1, 3, 25, 60, 1 << 30} {
		s := base
		s.DownloadLimit = n
		if err := ValidateSettings(s); err == nil {
			t.Errorf("%d MB/s is no choice", n)
		}
	}

	dir := t.TempDir()
	bad, err := json.Marshal(map[string]any{"theme": "dark", "downloadLimit": 3})
	if err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(filepath.Join(dir, SettingsFileName), bad, 0o600); err != nil {
		t.Fatal(err)
	}
	loaded, err := NewSettingsService(dir).Load()
	if err != nil || loaded.DownloadLimit != 0 {
		t.Fatalf("a stored value that is no choice is dropped for no limit: %v %d", err, loaded.DownloadLimit)
	}
}

func TestLargeDownloadsUseTheThrottledTransport(t *testing.T) {
	dir := t.TempDir()
	clients := map[string]*http.Client{
		"world":     NewWorldSource().client,
		"terrain":   NewDHSource().client,
		"update":    NewLauncherUpdater().client,
		"prism":     NewManagedPrism(dir, "windows", "amd64").client,
		"tailscale": NewTailscaleInstaller(dir, "windows", "amd64").client,
	}
	for name, c := range clients {
		if c.Transport != downloadTransport {
			t.Errorf("%s downloads around the limit", name)
		}
	}
}
