package main

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"time"

	wailsrt "github.com/wailsapp/wails/v2/pkg/runtime"

	"kapital/backend/models"
	"kapital/backend/services"
)

// A chapter's world as a download into its instance's saves (issue 387): the
// chapter's settings page reads it with GetWorld, and DownloadWorld fetches and
// unpacks it on the player's request, with world:download events for its
// progress.

// worldDownloads is the app's side of it: the source, and the one download
// that may run at a time.
type worldDownloads struct {
	downloadSlot
	source *services.WorldSource
	// emit, when set, takes the world:download events in place of the window;
	// a test sets it.
	emit func(models.WorldDownloadProgress)
}

func newWorldDownloads() *worldDownloads {
	return &worldDownloads{downloadSlot: downloadSlot{what: "world"}, source: services.NewWorldSource()}
}

// worldLook is a chapter's world as read now, with the instance it would go in.
type worldLook struct {
	info        models.WorldInfo
	instanceDir string
}

// GetWorld says what the chapter publishes and what its instance has. Nothing
// is fetched or written: the size and hash are the manifest's. A chapter with
// no world or no instance is an answer with a Reason, never an error.
func (a *App) GetWorld(chapterID string) (models.WorldInfo, error) {
	chapter, ok := a.chapter(chapterID)
	if !ok {
		return models.WorldInfo{}, fmt.Errorf("no chapter %q", chapterID)
	}
	return a.lookWorld(chapter).info, nil
}

func (a *App) lookWorld(chapter models.Chapter) worldLook {
	look := worldLook{info: models.WorldInfo{ChapterID: chapter.ID, SaveName: chapter.Name, Downloading: a.worlds.busy(chapter.ID)}}
	w := chapter.Pack.World
	if w == nil {
		look.info.Reason = fmt.Sprintf("No world is published for %s.", chapter.Name)
		return look
	}
	look.info.SizeBytes = w.Bytes
	_, cfg, err := a.chapterInstance(chapter.ID)
	if err != nil {
		look.info.Reason = fmt.Sprintf("Install %s first.", chapter.Name)
		return look
	}
	look.instanceDir = filepath.Dir(cfg)
	save := services.WorldSave(look.instanceDir, chapter.Name)
	if save == "" {
		look.info.Reason = fmt.Sprintf("Play %s once first.", chapter.Name)
		return look
	}
	if _, err := os.Lstat(save); err == nil {
		look.info.Exists = true
	}
	look.info.PartialBytes = services.WorldPartialBytes(look.instanceDir, *w)
	tracker, guess := a.chapterRunning(chapter, look.instanceDir)
	look.info.Running = tracker || guess
	switch {
	case look.info.Running:
		look.info.Reason = "Close the game first."
	case !look.info.Downloading:
		look.info.Available = true
	}
	return look
}

// DownloadWorld downloads the chapter's world into its instance's saves and
// returns the world read again. The chapter resolves through the manifest, the
// save's folder is the chapter's name and every entry written is checked
// against it (services.WorldDownloadRequest). It is refused under a developer
// preview, while the game runs (asked again just before the save is placed),
// while this chapter's world already downloads or waits, and when the save
// exists and replace is false. While another chapter's world downloads, it
// waits its turn (downloadSlot) with a "queued" event. A save already there
// moves to a backup folder beside it. A cancelled download, waiting or
// running, answers errWorldCancelled, and the next one continues from it.
func (a *App) DownloadWorld(chapterID string, replace bool) (models.WorldInfo, error) {
	chapter, ok := a.chapter(chapterID)
	if !ok {
		return models.WorldInfo{}, fmt.Errorf("no chapter %q", chapterID)
	}
	if err := a.refuseUnderPreview(chapter); err != nil {
		return models.WorldInfo{}, err
	}
	look := a.lookWorld(chapter)
	if look.info.Running {
		return look.info, a.refuseIfRunning(chapter, look.instanceDir)
	}
	// A download already under way is refused by begin, by name.
	if !look.info.Available && !look.info.Downloading {
		return look.info, errors.New(look.info.Reason)
	}
	if look.info.Exists && !replace {
		return look.info, fmt.Errorf("the instance already has a save named %s; confirm to replace it", chapter.Name)
	}
	emit := func(phase string, received, total int64) {
		a.emitWorld(models.WorldDownloadProgress{ChapterID: chapter.ID, Phase: phase, Received: received, Total: total})
	}
	ctx, done, err := a.worlds.begin(a.trackContext(), chapter.ID, func() {
		emit("queued", look.info.PartialBytes, look.info.SizeBytes)
	})
	if errors.Is(err, context.Canceled) {
		slog.Info("world download cancelled", "chapter", chapter.ID, "queued", true)
		emit("cancelled", 0, look.info.SizeBytes)
		return a.lookWorld(chapter).info, errWorldCancelled
	}
	if err != nil {
		return look.info, err
	}
	defer done()
	emit("checking", look.info.PartialBytes, look.info.SizeBytes)
	err = a.worlds.source.Download(ctx, services.WorldDownloadRequest{
		InstanceDir: look.instanceDir,
		Save:        chapter.Name,
		World:       *chapter.Pack.World,
		Progress:    emit,
		BeforePlace: func() error { return a.refuseIfRunning(chapter, look.instanceDir) },
		Now:         time.Now(),
	})
	cancelled := ctx.Err() != nil
	done()
	switch {
	case err != nil && cancelled:
		slog.Info("world download cancelled", "chapter", chapter.ID)
		emit("cancelled", 0, look.info.SizeBytes)
		return a.lookWorld(chapter).info, errWorldCancelled
	case err != nil:
		slog.Error("world download", "chapter", chapter.ID, "error", err)
		a.emitWorld(models.WorldDownloadProgress{ChapterID: chapter.ID, Phase: "failed", Error: err.Error()})
		return a.lookWorld(chapter).info, err
	default:
		slog.Info("world placed", "chapter", chapter.ID, "bytes", look.info.SizeBytes)
	}
	return a.lookWorld(chapter).info, nil
}

// errWorldCancelled is what a download the player cancelled answers.
var errWorldCancelled = errors.New("the download was cancelled; what was already downloaded is kept for next time")

// CancelWorld cancels the chapter's world download, reporting whether one was
// running. What was downloaded stays for the next try.
func (a *App) CancelWorld(chapterID string) (bool, error) {
	if _, ok := a.chapter(chapterID); !ok {
		return false, fmt.Errorf("no chapter %q", chapterID)
	}
	return a.worlds.stop(chapterID), nil
}

func (a *App) emitWorld(p models.WorldDownloadProgress) {
	if a.worlds.emit != nil {
		a.worlds.emit(p)
		return
	}
	if a.ctx != nil {
		wailsrt.EventsEmit(a.ctx, services.EventWorldDownload, p)
	}
}
