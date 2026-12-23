# ADR-0019: The app icon as a setting

**Status:** accepted, 2026-12-23.

## Context

The app icon has been a rose K inlaid in a brown tile since 2026-11-01. Before
that it was the bare pixel K with a black outline. The author asked
(2026-12-23) for a setting that switches between the two.

Neither system has a call for "this app's icon" that outlives the process. The
icon in the exe and in the bundle's `Contents` is part of the build: on macOS
it is under the code signature, on Windows it is inside the file the updater
hashes and swaps.

## Decision

`appIcon` in the settings is `default` (the built-in icon, also when empty) or
`classic`. The choice is applied when it changes and again at a start with
`classic`, because an update or a setup run puts the built-in icon back.
`default` does nothing at a start.

| | While the launcher runs | While it is closed |
|---|---|---|
| Windows | `WM_SETICON` on the launcher's own windows | The icon location of the launcher's shortcuts: Start menu, desktop, taskbar pin |
| macOS | `NSApp.applicationIconImage` | A custom icon on the bundle, `NSWorkspace setIcon:forFile:`, as Finder's Get Info sets one |

- Only a shortcut that starts this exe is written, and only when its icon is
  the exe's or the classic one, so an icon the player picked stays.
- The bundle's `Contents` is never written. The custom icon is the file
  `Icon\r` beside it.
- The classic artwork is compiled in (`backend/services/appicon/`). On Windows
  it is also written to `app-icon/classic.ico` in the data folder, for the
  shortcuts to point at.

## Consequences

- On macOS the Dock shows the classic icon only while the launcher runs. A
  launcher kept in the Dock goes back to the built-in icon when it closes: the
  Dock keeps its own copy, and restarting the Dock does not refresh it (seen on
  macOS 15 and 26). Changing that takes a Dock tile plug-in (`NSDockTilePlugIn`), a
  second signed bundle inside the app. Finder shows the classic icon always.
- With the custom icon on, `codesign --verify` passes and `--verify --strict`
  does not: it refuses the `com.apple.FinderInfo` attribute every custom icon
  sets. macOS starts the app all the same, and the updater runs the strict
  check on the downloaded copy only.
- The exe's own file in Explorer, and the entry in Windows' Installed apps,
  keep the built-in icon.
- A shortcut whose exe has moved is not found, and keeps the icon it has.
- An icon that could not be set is a log line. The setting is kept and the next
  start tries again.
