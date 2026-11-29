# ADR-0017: A chapter's world as a download

**Status:** accepted, 2026-11-28. Built (issue 387). Amended 2026-11-29: the
queue, a 200 kept, retries while bytes arrive, Reinstall keeps the partial.

## Context

The author asked (2026-11-28) for Luxemburg's world and Lichdenstein's world
to be downloadable in the launcher, and for Lichdenstein's server to be
downloadable from the site only (issue 388), from Cloudflare R2, without
BlueMap or dynmap. The worlds are 22 GB and 12 GB on disk. R2 stores at
$0.015 per GB-month, the first 10 GB free, with no charge for downloads, and
its `r2.dev` address is rate-limited, so each bucket gets a custom domain on
`kapital.click` (`docs/kapital-click.md`, Phase 2).

Decided with the author on 2026-11-28:

- Lichdenstein has one world zip, in the singleplayer layout. It serves the
  launcher, and the server too: Paper splits a singleplayer world's `DIM-1` and
  `DIM1` into its own folders on first start.
- Every player's data is stripped from both zips: `playerdata`, `stats`,
  `advancements`, `data/scoreboard.dat`, and FTB Teams, Chunks and Essentials'
  per-player folders. Distant Horizons' databases are left out too.
- When the save already exists, the player confirms, and the old save is kept
  as a backup folder beside the new one.

## Decision

A chapter's `pack.world` is `{ url, sha256, bytes }`: one zip on an allowlisted
https host, ending in `.zip`, with no query or fragment, at most 64 GiB
(`checkWorld`). The save's folder is the chapter's name, which must already be a
plain name (`prismZipChapterName`), and the zip holds exactly one top folder of
that name. The manifest carries no folder or path of its own.

`DownloadWorld` writes through an `os.Root` on the instance:

1. The zip goes to `<instance>/kapital-world-download/<sha256>.zip`. A cancelled
   or cut download continues with a `Range` request from the file's length. An
   answer of 200 (the server ignored the `Range`) is read past the bytes already
   kept, which are never rewritten. A try that brought bytes resets the count of
   failed tries, and three in a row with none fail the download. Any other file
   in the staging folder is removed first.
2. The whole zip must match the manifest's size and SHA-256. A zip that does not
   is removed.
3. Every entry is checked before one is written: a plain relative path under
   `<save>/`, no `..`, no backslash, a plain file or folder (no link or device),
   at most a million entries and 160 GiB unpacked. Each file is written with
   `O_EXCL`, held to the size its header gives, into
   `kapital-world-download/unpack/`.
4. After the running check, a save already there is renamed to
   `<save> backup <date time>`, the unpacked save is renamed into `saves/`, and
   the staging folder goes.

The zips are built outside the launcher, from the newest copy of each world on
the author's disk, and uploaded with rclone, because the dashboard and
`wrangler` refuse files this large. The terrain download's slot is shared
(`downloadSlot`): one world downloads at a time, and a world asked for while
another downloads waits its turn as "Queued" in the sidebar's Downloads, where
it can be cancelled. A finished world or terrain stays in Downloads as Done
until its tick is pressed. A save already there has a Delete on the card, which
asks in the storage section's world popup (never skippable) and deletes through
`ClearChapterStorage`, refused while that chapter's world downloads or waits.
Backups and a partial zip stay; the storage section deletes those. The frontend's two stores come from one factory
(`createDownloadStore`); Go's own done, cancelled and failed events settle a
download as well as the bound call's answer, since a page reloaded during a
download never receives that answer (2026-11-29: a Luxemburg world placed at
13:39 still read "Putting the save in place" at 13:59).

## Consequences

- A world is about 9 GB to 18 GB, and unpacking it needs that much again, so
  the free-space check runs before the download and again before unpacking.
- A partial zip stays in the instance until the next download finishes, or until
  the player uninstalls the instance. Reinstall keeps it. The storage section
  does not list it yet.
- Downloads run one after another, not side by side: on one connection two at
  once finish no sooner, and each would check the free space as if it were
  alone.
- The zip has one hash, so a partial file damaged on disk (a power cut while it
  was written) shows only once the whole zip is down, and the whole zip is
  fetched again. The terrain's 8 MiB parts each carry a hash and lose one part.
- A new version of a world is a new file name and hash in the manifest, so an
  installed launcher keeps offering the old zip until it updates.
