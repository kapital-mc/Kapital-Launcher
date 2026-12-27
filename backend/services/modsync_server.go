package services

import (
	"os"
	"path"

	"kapital/backend/models"
)

// joinServerFile, in the game folder, holds the address of the chapter's
// server, one line and nothing else. A pack's title screen reads it for its
// join button (ADR-2, twenty-ninth amendment): FancyMenu opens no file outside
// the game folder, so it cannot read the launcher's settings.
const joinServerFile = "config/kapital-server.txt"

// writeJoinServer puts the address the player's settings resolve to, the one
// Play joins, into the game folder. A failure is a line in the log and leaves
// the game's start alone.
func (s *syncRun) writeJoinServer(env syncEnv, chapter models.Chapter) {
	settings, err := NewSettingsService(s.d.DataDir).Load()
	if err != nil {
		// choicesFor has said so; the address of the last start stays.
		return
	}
	address := ServerAddress(chapter, settings)
	if address == "" {
		return
	}
	if err := writeInGameFolder(env.mcDir, joinServerFile, address+"\n"); err != nil {
		s.say("the server for the title screen cannot be written (%s)", errKind(err))
	}
}

// writeInGameFolder writes through an os.Root, so a link that leaves the game
// folder is refused.
func writeInGameFolder(mcDir, name, content string) error {
	root, err := os.OpenRoot(mcDir)
	if err != nil {
		return err
	}
	defer root.Close() //nolint:errcheck // nothing to flush
	if err := root.MkdirAll(path.Dir(name), 0o755); err != nil {
		return err
	}
	return root.WriteFile(name, []byte(content), 0o644)
}
