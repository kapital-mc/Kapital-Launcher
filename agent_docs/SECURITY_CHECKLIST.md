# Kapital Launcher: Security Checklist

How each security-relevant part of the app must be, how to verify it, and what
to try to break. The target, not a snapshot: an item that turns out wrong is
corrected here with the reason. Only `Open backlog` should churn.

**Who the attacker is:** anyone other than the person running the launcher.
Two reaches matter: **network** (a manifest, a pack index, a download, a server
ping response) and **bridge** (a bound method on `App`, callable by anything
that runs in the WebView).

Bound methods on 2026-11-28: **85** (`grep -c '^func (a \*App) [A-Z]' app.go app_*.go`,
summed). A different count is new surface to classify: add the method to this table.

| Method | Takes from the bridge | Reaches | Item |
|---|---|---|---|
| `GetAppVersion`, `GetManifest`, `GetEngine` | nothing | values already in memory | none |
| `GetSettings` | nothing | the settings file | S1.2 |
| `RefreshEngine` | nothing | detection: runs the resolved Prism with `--version` | S3.1 |
| `GetInstances` | nothing | the two reads in a Prism root, and the size walk of each present instance folder | S1.1 |
| `GetPackStates` | nothing | one value of each instance's `packwiz.json`, one bounded GET of each chapter's `pack.toml` on its allowlisted or loopback source, installed or not, and of the `index.toml` beside it when its hash is new in this run (S4.7a) | S1.1, S4.3 |
| `GetChangelogs` | nothing | one bounded GET of each chapter's `changelog.json`, beside the `pack.toml` of the source `GetPackStates` uses (the instance's own pack URL, the loopback override or the manifest's), held to that source's URL rule, redirects included; the answer is parsed strictly and shown as plain text | S4.3, S4.7 |
| `GetPrismRelease` | nothing | one bounded GET to Prism's fixed release URL | S4.5 |
| `GetUpdate` | nothing | once a start, one GET (8 s, no redirect followed, 4 KiB) of the download site's fixed `version.json`, sending nothing but the request; only a tag of the release shape is read from it, and a dev build makes no request | S4.3, S4.9 |
| `DownloadUpdate`, `CancelUpdateDownload` | nothing | for the tag `GetUpdate` read, when this copy can update itself: three bounded GETs on this repository's fixed release URL (GitHub and its asset hosts only), the build checked against `checksums.txt`, whose ed25519 signature must verify against a key built in; staged in a hidden folder beside the running copy with the signed checksums and a record, which the next start checks again before it offers Restart; on macOS unpacked by `/usr/bin/ditto` and checked by `/usr/bin/codesign`, both with argument arrays. Cancel ends the download only | S4.13 |
| `RestartToUpdate` | nothing | the staged build swapped in by two renames beside the running copy, rolled back on a failure, and, after the window has closed, the new copy started (`/usr/bin/open -n` on macOS, the exe itself on Windows, argument arrays). Refused while a game loads or closes and while a download runs | S4.13 |
| `GetWhatsNew`, `MarkWhatsNewSeen` | nothing | the highlights built into the app (`data/whatsnew.json`, refused whole at startup on a fault); the one `seenVersion` setting, which a save from the frontend never changes | S4.12 |
| `NextOpening` | the ids of the openings this build has, minimal and full: 1 to 32 in all with one minimal, each `^[a-z][a-z0-9-]{0,31}$`, none twice, anything else refused | the three `openingBag`, `openingFull` and `openingLast` settings, which only it writes and a save from the frontend never changes; it answers one id of those lists | S3.18 |
| `GetWhatsNewChangelog` | nothing | when the player opens it, one GET (8 s, no redirect followed, 256 KiB) of the download site's fixed `changelog.json`, sending nothing but the request; tags and dates held to their shapes, sections to the site's three, lines cut to 300 characters and rendered as text | S4.12 |
| `InstallPrism` | nothing | download, verify and unpack Prism's official build | S4.5 |
| `InstallChapter` | a chapter id | the manifest's instance and pack URL: one instance folder written into the Prism root | S3.3, S4.6 |
| `ReinstallChapter` | a chapter id | for an installed chapter: one rename of that instance folder to `<id>-stashed-<day>` in the same instances folder, then `InstallChapter`'s write; a failed install renames it back. For the launcher's own instance (one with its pack URL), then renames of the fixed kept paths from the stash into the new folder and the two play time keys into its `instance.cfg`, then the stash removed as `UninstallChapter` removes a folder. Refused under a preview, while the game is active or running, a terrain download runs or a Prism is open (the launcher's own is closed first) | S3.3, S3.9, S3.14, S4.6 |
| `UninstallChapter` | a chapter id | that chapter's instance folder renamed aside, its `instance.cfg` removed, then the folder removed, all through an `os.Root` on the instances folder; refused as `ReinstallChapter` is | S3.3, S3.9, S3.14 |
| `ShowStashedInstance` | a chapter id | Prism started with `[--dir <root>] --show <stash>`, where the stash is the folder name Go recorded at that chapter's last `ReinstallChapter` in this app run, never the caller's, and only while `<instances>/<stash>/instance.cfg` exists; the started Prism is not followed | S3.1, S3.2, S3.3 |
| `LaunchChapter`, `OpenChapterWiki`, `GetServerStatus` | a chapter id | the manifest's instance, URL or address for it; before a launch, the one `PreLaunchCommand` key of the chapter's own `instance.cfg`, only from the launcher's earlier template; before a launch, a close request to an idle Prism of the engine's executable, never an end | S3.3, S3.7, S3.9, S4.6, S6.1 |
| `SetPackSource` | a chapter id and `published` or `dev` | the one `PreLaunchCommand` key of the chapter's own `instance.cfg`, between the manifest's pack URL and the loopback override from settings, only from the launcher's own template; refused while the game is active or a Prism is open (the launcher's own is closed first) | S3.3, S3.9, S4.6 |
| `StopGame` | a chapter id | the pid of the Prism the launcher started, the game's Java found as its child, or what that Prism started since Play (the pack sync and its Java), for a run the tracker follows: asked to close, then ended. For a game adopted at startup, only its Java | S3.3, S3.9 |
| `OpenPrism` | nothing | Prism started with `[--dir <the engine's root>]` and nothing else, on its main window, where the player signs in; the started Prism is not followed and nothing of its accounts is read | S1.1, S3.1, S3.2 |
| `ShowInstanceInPrism` | a chapter id | Prism started with `[--dir <root>] --show <the chapter's manifest instance id>` for an installed chapter whose game is not active, after a Prism left on that chapter's last console is closed as Play closes it; the started Prism is not followed | S3.1, S3.2, S3.3 |
| `ShowPrismConsole` | a chapter id | the console window of the Prism the launcher started for that chapter, which the launcher's own hold hid: shown and given the foreground | S3.3, S3.7 |
| `SaveSettings` | a whole `AppSettings`, including `serverChoices`: a chapter id to the label of one of its manifest addresses, and `joinServers`: chapter ids of the manifest that have a server, validated against it, and `wikiPictures`, nil or 0, 5, 10 or 20, anything else refused | the settings file, the executable detection then runs, and, for a chapter whose chosen address moved, one ping of the manifest's address for that label; with a chapter in `joinServers`, Play passes that chapter's chosen manifest address to Prism's `--server`, checked again by `LaunchArgs` | S3.5, S6.1 |
| `ChoosePrismExecutable`, `ChoosePrismRoot` | nothing | a native file or folder picker; the pick is returned, never saved here | S3.5 |
| `OpenExternal` | a URL | the system browser, web URLs only | S3.4 |
| `GetWikiPages` | nothing | one bounded GET of the wiki's lore export on the manifest's wiki host, cached in the app data dir | S2.3, S4.3 |
| `GetWikiShots` | nothing | of the screenshots and page pictures the lore export lists, the number `wikiPictures` names per chapter, drawn by the local date: one bounded GET each of the drawn only, on the manifest's wiki host, kept only when the bytes are WebP, PNG or JPEG, cached in the app data dir and served at `/wiki-art/`; the rest of the cache is removed | S2.3, S4.3 |
| `GetWikiArtStats` | nothing | the mean size of the files in the wiki-art cache and the pool sizes of the cached export, in memory; no request beyond the export `GetWikiPages` already makes | S2.3 |
| `GetPanoramas` | nothing | per manifest chapter whose instance is present: the names in its game folder's `resourcepacks/`, then six files at one fixed path inside the first entry (a folder or `.zip`, name containing "resource") that holds them, each under 4 MiB, decoded as a PNG, square and of one size, and copied into the app data dir's `panorama/` and served at `/panorama/`; a zip's central directory only; nothing is written to the instance | S1.1 |
| `OpenWikiPage` | a URL | the system browser, only for a URL `GetWikiPages` returned | S3.3 |
| `GetChapterSettings` | a chapter id | four keys of the chapter's own `instance.cfg` | S1.1, S3.3 |
| `GetPlayTime` | nothing | two keys, `totalTimePlayed` and `lastLaunchTime`, of the own `instance.cfg` of each installed manifest chapter, through `scanINIKeys`; each chapter's `logs/latest.log` and `logs/*.log.gz`, listed and read through an `os.Root` for marker lines; numbers and file names written to `playtime.json` in the app data dir; no line is kept or logged | S1.1, S3.3, S3.15 |
| `SaveChapterSettings` | a chapter id and a `ChapterSettings` | five keys rewritten in the chapter's own `instance.cfg`, held to the preset list, the machine's memory and, for the player's own Java arguments, `ValidateJVMArgs` (issue 191); refused while the game runs or a Prism is open (the launcher's own is closed first) | S3.2, S3.3, S3.9, S4.6 |
| `GetRunLogs` | a chapter id | the names, times and sizes of `logs/latest.log`, `logs/*.log.gz` and `crash-reports/*.txt` in that chapter's instance game folder, listed through an `os.Root`; no file is opened | S3.3, S3.10 |
| `ReadRunLog` | a chapter id, a kind (`log` or `crash`), a base name the listing produces and a byte offset | one chunk (at most 256 KiB, from a whole line) of one such file in that game folder, unpacked if `.log.gz` up to 256 MiB, redacted before it leaves Go; nothing written | S3.3, S3.10, S7.5 |
| `GetChapterMods` | a chapter id | the file names, sizes and disabled state of the regular files directly in that chapter's instance `mods` folder, listed through an `os.Root`, and each manifest add-on's record (`kapital-addon-<id>.json` in the game folder, a regular file of at most 1 MiB) for the jars it lists under `mods/`, which the list leaves out; when the game is not running, a left-over sync journal is recovered (jars in it that are still on the player's list are renamed to `.jar.disabled`) | S3.3, S3.11 |
| `SetModsDisabled` | a chapter id and a list of jar base names | the settings file (the chapter's `disabledMods`), then renames of `x.jar` and `x.jar.disabled` in that `mods` folder only, each name a plain jar name present in the folder; refused while the game runs and under a developer preview | S3.3, S3.11 |
| `SetAddonEnabled` | a chapter id, an add-on id and on or off | the settings file (the chapter's `enabledAddons`, ids the manifest names), then renames of the add-on's jars, as its installer record lists them, in that `mods` folder only; refused while the game runs and under a developer preview | S3.3, S3.11 |
| `WatchLiveLog` | a chapter id | the same chunk of `logs/latest.log` as `ReadRunLog` (at most 256 KiB, redacted), and a follower of that one file in that game folder, which emits what is appended as `log:live` events (at most 64 KiB each, redacted); one follower at a time, ended by the app's shutdown; nothing written | S3.3, S3.10, S7.5 |
| `StopLiveLog` | a chapter id | the follower of that chapter's log, ended; nothing else | S3.3, S3.10 |
| `CheckChapterMap` | a chapter id | one GET (5 s, no redirect followed, body dropped after 4 KiB) of the address the manifest names as that chapter's `map`, a playit tunnel with a port; nothing is kept, and a chapter with no map makes no request | S2.2, S5.4 |
| `GetPlayerProfile` | a profile name, checked against `^[A-Za-z0-9_]{3,16}$` before any request | up to three bounded GETs on Mojang's public hosts (the name to `api.mojang.com`, the UUID it returned to `sessionserver.mojang.com`, a hash it named to `textures.minecraft.net`), the face cut from the skin and cached in the app data dir's `mojang/` and served at `/mojang-face/`; every outcome is a status, never an error | S1.1, S4.8 |
| `GetCachedPlayerProfile` | a profile name, checked against the same rule | the lookup and face `GetPlayerProfile` kept, read from `mojang/` alone; no request is made | S4.8 |
| `CopyPlayerUUID` | nothing | the UUID of the latest found profile, held in Go, to the clipboard through Wails' `ClipboardSetText` | S4.8 |
| `GetDHSnapshot` | a chapter id | for a chapter whose manifest names `pack.dhSnapshot`: two bounded GETs (the pointer, then the index it names, on the same host), the names of the instance's mods folder, the sizes of that server's Distant Horizons databases in the game folder and the staging journal; nothing written | S3.3, S4.10 |
| `DownloadDHSnapshot` | a chapter id and whether to replace | the same reads, then that snapshot's parts (each checked against its hash) into `<instance>/kapital-dh-download/` and, once every level matched its hash, one rename per level into `<game folder>/Distant_Horizons_server_data/<server>/<level>/`; refused under a preview, while the game is active or running (asked again before placing), while this chapter's terrain downloads or waits (another chapter's makes it wait its turn), for a newer Distant Horizons, and over existing terrain unless replace is true | S3.3, S4.10 |
| `CancelDHSnapshot` | a chapter id | the running download's context, cancelled; nothing else | S4.10 |
| `GetChapterStorage` | a chapter id | the directory entries of that chapter's instance folder, walked once without following a link and capped like the size walk, summed by kind, and the disk's free space; nothing opened or written | S3.3, S3.13 |
| `ClearChapterStorage` | a chapter id, a kind and, for `terrain`, a server folder name, for `saves`, a world folder name, for `replays`, a replay file name | one fixed folder removed: that server's folder under `<game folder>/Distant_Horizons_server_data/`, `<instance>/kapital-dh-download/`, `<instance>/kapital-world-download/`, `<game folder>/xaero/world-map`, `<game folder>/frangfurd_menu/map`, that world under `<game folder>/saves/`, `<game folder>/screenshots`, or `<game folder>/logs` and `crash-reports`; or that replay's file or folder under `<game folder>/flashback/replays/`; through an `os.Root`; refused for any other kind or a name that is not a plain folder name, under a preview, while the game runs, for terrain while a terrain download runs, and for the chapter's own save and the world staging folder while its world downloads or waits | S3.3, S3.13 |
| `OpenStorageFolder` | a chapter id, a kind and, for `terrain`, a server folder name, for `saves`, a world folder name, for `replays`, a replay file name | the first of that kind's fixed folders (the same `ClearChapterStorage` removes, plus `xaero/minimap`, one world under `saves`, `flashback/replays` for a replay, `mods` and the game folder) that is a real directory inside the instance, opened in the file manager like the instance folder; nothing written | S3.3, S3.6, S3.13 |
| `GetGameSettings` | a chapter id | through an `os.Root` on that chapter's instance folder: whether each file of the fixed list (`services.gameSettings`) is a regular file, the names in `shaderpacks/`, `options.txt` (at most 1 MiB, counted for `key_` lines) and the keys of `packwiz.json` (at most 8 MiB); nothing written | S3.3, S3.16 |
| `ResetGameSetting` | a chapter id and an item id of that list | the item's regular files under the game folder removed, or for key bindings `options.txt` written again without its `key_` lines (a new file renamed over it), through an `os.Root`; refused for any other id, a link or folder in a file's place, under a preview and while the game runs | S3.3, S3.16 |
| `GetPreviewSituations` | nothing | the fixed list of developer previews, in memory | none |
| `StartPreview`, `ClearPreviews` | a chapter id and a situation name, which must be one of the fixed list (`services.PreviewSituations`) | state and copy only: a synthetic `game:state`, the real loading card with a made-up report, synthetic pack, instance, engine and release answers, and a made-up Prism install that never reaches the installer. No file, process, URL or network request; a real launch, game event or write to the chapter ends the preview | S3.3, S3.8, S4.5 |

## S1. Credentials

**S1.1 The Microsoft account never enters this process.**
Holds when: nothing under `backend/` or `app.go` opens Prism's `accounts.json`;
the only account-related values are the profile *name* in
`AppSettings.ProfileName`, passed to `--profile`, and, when the player plays
offline (issue 192), the player name in `AppSettings.OfflineName`, passed to
`--offline` in its place, and, with neither set, the name the game reported
for Prism's default account in `AppSettings.PlayerName` (ADR-2, seventeenth
amendment), learned from the game log's `Setting user:` line, shown on the
account page and looked up on Mojang, never passed to Prism and never logged.
Inside a Prism data
directory exactly two files are read, both in `services/instances.go`:
`prismlauncher.cfg` is scanned for the one key `InstanceDir` (every other line,
including any `ProxyPass`, is dropped unread and nothing from the file is
logged), and `<instances>/<instance id>/instance.cfg` is stat'ed once per
manifest instance id and, when present, scanned the same way for the one key
`PreLaunchCommand`, to read back the pack URL (#41). The instances folder is
never listed; a chapter's own instance folder, when present, is walked for
its size on disk (#57), and that walk takes names and sizes from the
directory entries, opens nothing, follows no symlink and stops at a ceiling.
A chapter's panorama (issue 195, ADR-2 twelfth amendment) is the one read beyond
those: the `resourcepacks/` folder of the chapter's own instance game folder is
listed by name only, and in the first sorted entry whose name contains "resource"
(a folder, or a `.zip` whose central directory alone is read) exactly six files at
`assets/minecraft/textures/gui/title/background/panorama_0.png` to `panorama_5.png`
are opened, through an `os.Root`, each under 4 MiB and decoded as a PNG; nothing
else in a resource pack is opened. The copies are served at `/panorama/<chapter>/panorama_<n>.png`
for GET and HEAD of that name shape only, through an `os.Root` on the cache.
The pack state (#71) reads one value of the instance's `packwiz.json`, the
synced `pack.toml`'s hash; the file list in it is dropped unread.
The chapter's settings (#36) read four keys of that same `instance.cfg`
(`OverrideMemory`, `MaxMemAlloc`, `OverrideJavaArgs`, `JvmArgs`) through
`scanINIKeys`, and a save reads the file whole to copy every other line back
unchanged; nothing from it is kept or logged. The writes are S4.6's: a
chapter's own instance folder, created when absent, and those five keys of
its `instance.cfg` on the player's request. The play time (issue 192, ADR-2's
eleventh amendment) reads two more keys of each installed chapter's
`instance.cfg`, `totalTimePlayed` and `lastLaunchTime`, through the same
`scanINIKeys` (`GetPlayTime`, `services.ReadPlayTime`); they are numbers, a
value that is not a non-negative integer reads as 0, and neither is logged.
Verify: `grep -rn 'accounts\|token\|refresh' --include=*.go . | grep -v _test`;
`grep -rn 'p.open(\|os.Open\|ReadFile' backend/services/instances.go` shows two opens,
both through `scanINIKey`; `TestScanINIKeyKeepsOnlyThatKey`;
`TestInstancesSumTheInstanceFolderSize`; `TestPanoramaFromAFolderPackIsCachedAndAddressed`,
`TestPanoramaFromAZipPackReadsTheSixEntries`, `TestPanoramaPicksTheFirstSortedPackWithAResourceName`,
`TestPanoramaRefusesWhatIsNotSixSquarePNGsOfOneSize`, `TestPanoramaZipRefusesAnOversizeEntry`,
`TestPanoramaPackThatIsASymlinkOutOfTheFolderIsNotFollowed`, `TestPanoramaRouteName`,
`TestPanoramaMiddlewareServesTheCachedFacesOnly`.
Probe: a setting that points `PrismRoot` at a folder. Does anything read more
than those two files, and more than one key from each? Does the size walk
ever open a file or leave the instance folder?

**S1.2 App data holds no secrets.**
Holds when: `models.AppSettings` carries no password, token or key, and the
settings file is written `0600`. `disabledMods` (issue 156) is per chapter a list
of jar file names and nothing else.
Verify: read `backend/models/settings.go`; `TestSettingsRoundTrip` checks the mode.

## S2. The manifest

**S2.1 A manifest can name things and never run them.**
Holds when: `models.Manifest` has no field for a command, an argument, a JVM
option or a filesystem path, and `ParseManifest` refuses unknown fields.
`pack.jvm` names a preset the launcher maps to arguments (`jvmPresets`) and is
refused when unknown; the `pack.toml` URL is the only manifest value on the
pre-launch command line (`pack.toggles` names a jar-name prefix that is only
matched against file names, S3.11), and `commandSafeURL` refuses the characters Prism
reads there (`$`, quotes, spaces, a backslash, `#`).
Verify: `TestParseManifestRefusesUnknownFields`; `TestValidateManifestRefuses`;
`TestRenderInstanceConfigRefuses`; read `design/launcher.schema.json`.

**S2.2 Every manifest URL is https on an allowlisted host, a chapter's map
excepted.**
Holds when: `checkURL` runs on `wiki.baseUrl`, `pack.packwiz` and `pack.mrpack`,
and `AllowedManifestHosts` is a short fixed list. The one exception is a
chapter's optional `map` (issue 161, ADR-4's third amendment): a playit tunnel
serves BlueMap without TLS, so `checkMapURL` takes http or https on a host of
labels under `tun.ply.gg`, with an explicit port from 1 to 65535, lowercase, and
nothing after it but an optional slash (no user info, query, fragment or path).
Anything else is refused whole, and the exception reaches no other field. A
Tailscale share link (`invite`) is no longer a manifest field (ADR-14
amendment 2026-11-28): access to the server's machine is granted per player
by its owner, outside the launcher, and a manifest that carries one is
refused.
Verify: `TestValidateManifestRefuses`, `TestChapterMapAcceptsOnlyATunnelWithAPort`,
`TestParseManifestRefusesABadMapAndAcceptsNoneOrNull`,
`TestParseManifestRefusesTheRetiredInvite`.
Probe: a URL with credentials, an `http://` scheme off the tunnel family, a
lookalike host (`x.tun.ply.gg.evil.example`), a missing port, `javascript:`;
an `invite` on the Tailscale address.

**S2.3 A remote manifest is fetched, verified and cached, never executed.**
Not yet built (milestone 5). Holds when: fetched over https from the site only,
with a timeout and a size bound, parsed by the same `ParseManifest`, and the
bundled copy is the fallback on any failure.
The wiki's lore export (#58) is the first remote file and follows the same
rule: `WikiService` fetches it from the manifest's validated `wiki.baseUrl`
only, 15 s and 4 MiB, no redirects, and `parseWikiExport` keeps a page only
when its URL is a plain `/wiki/...` path (joined onto that same base), its
title and excerpt are non-empty text and it names an era; the cached copy is
parsed the same way, and the manifest's teaser is the fallback.
The export's pictures (#141, issue 172) are the first remote pictures: its
screenshots, and the pictures its pages embed (`pages[].images`). `parseWikiShots`
keeps an entry only when its URL is `/screenshots/<world>/<file>` of plain
characters with an image extension and no dot segment, and a world named `pages`
is refused; `parseWikiPictures` keeps a page picture only when its path is
`/vault/images/<file>` with `[a-z0-9][A-Za-z0-9._-]*\.(webp|png|jpe?g)`, no
separator and no `..`, of a page the panel lists (not an index, the timeline or
a stub), at most 1000 of them, and drops an `images` that is not a list. A
chapter's pool is its era's screenshots and pages' pictures, and the launcher
draws only the number `AppSettings.WikiPictures` names (default 10, 0 is all)
from it, seeded by the local date and the chapter id, so a few dozen files are
downloaded and never the whole vault unless the player chose All. `fetchArt` gets
each drawn picture from the manifest's base (15 s, 4 MiB, no redirects,
`If-Modified-Since` when cached) and keeps it only when its own bytes sniff as
WebP, PNG or JPEG, whatever the server or the name says. The page never loads a
remote image: Go serves the cache at `/wiki-art/<world>/<file>` and
`/wiki-art/pages/<file>` through the asset server's middleware, GET and HEAD only,
a name one of the two shapes allows and `path.Clean` leaves as it is, read through
an `os.Root` on the cache folder, re-sniffed, with `nosniff`, so the CSP's
`img-src 'self'` is unchanged. A file that was not drawn is removed from the cache
on a start that reached the wiki; from the cached export nothing is fetched or
pruned and only cached pictures are drawn.
Verify: `TestParseWikiShotsKeepsOnlyPlainImagePathsOfAnEra`,
`TestWikiShotsDownloadCheckCacheAndRevalidate`, `TestWikiArtMiddlewareServesOnlyCachedPictures`,
`TestWikiShotsRefuseAnOversizedPicture`, `TestParseWikiPicturesKeepsOnlyPlainVaultImagesOfListablePages`,
`TestShotsDrawTheNumberPerChapterAndDownloadOnlyThose`,
`TestArtMiddlewareServesPagePicturesAndRefusesTraversal`, `TestWikiPicturesSettingIsHeldToTheChoices`,
`TestParseWikiExportKeepsOnlyPagesThePanelMayShow`,
`TestWikiPagesRefuseAnOversizedOrRedirectedExport`, `TestOpenWikiPageRefusesAnUnlistedURL`.

## S3. Paths and processes

**S3.1 Prism is run with an argument array.**
Holds when: the `exec.Command`s in the tree are Prism's (launch, `--show`, its
main window with `--dir` alone, `--version`, `flatpak info`), all with argument arrays built from validated values, plus
`/usr/bin/codesign --verify` on macOS with a fixed argument list (S4.5) and
`/usr/bin/open` on macOS with one argument, the absolute path of a chapter's
instance folder (S3.6), plus the one the pre-launch sync starts, the `INST_JAVA`
Prism named (or, when that is not a file, the `JavaPath` Prism saved in the
instance's `instance.cfg`) with the packwiz template's arguments (S3.11); nothing invokes `sh`,
`cmd` or `powershell`. One
process is not ours: on macOS Wails' `ClipboardSetText` runs `pbcopy`, no
argument and the redacted log tail on its stdin, when the log is copied (S7.3).
Tailscale's processes are S4.11's: its CLI (`status --json`, `version`,
`login`), `msiexec.exe` from `System32` and `/usr/bin/open -W` with the
verified installer's path, `/usr/sbin/pkgutil --check-signature` with that
path, and Tailscale's own app.
Verify: the `shell never sees a command string` invariant in `.claude/suite.json`.

**S3.2 Every argument is validated.**
Holds when: `LaunchArgs` refuses an instance id that is not a plain folder
name, a server that is not `host[:port]`, a profile starting with `-`, and a
relative root. With Play offline on (issue 192) it passes `--offline <name>` in
place of `--profile`, and `CheckOfflineName` holds the name to no leading `-`,
no NUL, CR or LF and Minecraft's own rule, `^[A-Za-z0-9_]{3,16}$`; the same check
runs at save time, where an offline switch on with an empty or malformed name is
refused (`ValidateSettings`). `ShowArgs` (Open in Prism, issue 190) builds `[--dir <root>]
--show <id>` through the same check of the id and the root. The player's
own Java arguments (issue 191, ADR-2's tenth amendment) reach the game through
`JvmArgs`, not the command line, and `ValidateJVMArgs` holds each: one argument
that starts with a dash, no space, quote, backslash or control character, at
most 200 characters and 32 of them, no repeat, and never memory (`-Xmx`,
`-Xms`), an agent (`-javaagent`, `-agentpath`, `-agentlib`), a command run on
a failure (`-XX:OnError`, `-XX:OnOutOfMemoryError`) or options read from a file
(`-XX:VMOptionsFile`, `-XX:Flags`). A manifest still names no argument (S2.1).
Verify: `TestLaunchArgsRefusesAnythingThatIsNotAPlainValue` (its offline
cases), `TestLaunchArgsBuildsTheDocumentedCommandLine`,
`TestOfflineNeedsAMinecraftNameOnlyWhileOn`,
`TestShowArgsOpensTheInstanceWindowAndNothingElse`,
`TestValidateJVMArgsRefusesWhatCouldDoMoreThanTuneTheGame`.
Probe: `--dir` as an instance id; a newline in a profile name; `--dir` or
`Steve Jobs` as an offline name.

**S3.3 Bridge-supplied ids resolve through the manifest.**
Holds when: `LaunchChapter`, `OpenChapterWiki` and `GetServerStatus` look the
chapter id up and use the manifest's instance id, address and path, never the
caller's. `StartPreview` (#124) does the same and takes its situation from a
fixed list, so nothing the caller sends reaches a file, a process or a URL; a
preview never writes, which `refuseUnderPreview` holds for install, pack source
and chapter settings.
Verify: read `app.go`; `TestStartPreviewRefusesWhatIsNotInTheManifestOrTheList`,
`TestWritesToAPreviewedChapterAreRefusedAndEndThePreview`,
`TestInstallPrismUnderAPreviewPlaysAFailureAndNeverInstalls`.

**S3.4 Only web URLs reach the system browser.**
Holds when: `OpenExternal` runs `services.ExternalURL` first (http, https, host
required).
Verify: `TestExternalURLAcceptsOnlyWebAddresses`.

**S3.5 A settings save can name any executable, so only the player may save.**
`SaveSettings` accepts an absolute `PrismExecutable`, and detection runs it
with `--version`; Play runs it too. That is the settings screen's purpose
(#5), so the bridge is trusted as the player here, and what keeps it the
player is S5: the WebView loads only the app's own bundled assets under a CSP
with `script-src 'self'` and no raw HTML sinks.
Holds when: `ValidateSettings` refuses a relative executable or root and a
profile starting with `-`, `SaveSettings` refuses an executable that changed
and is not an existing file, and S5.1 and S5.2 hold. The two pickers only
return what the player chose in the OS dialog; the frontend commits it through
`SaveSettings`, so a picked path and a typed one take the same route. A `packOverrides` entry
(#41) goes onto an instance's pre-launch command line, so it is held to
`CheckLocalPackURL` on save, on load (a bad entry is dropped) and again by
`InstanceCreator.Install`: plain http on `localhost`, `127.0.0.1` or `[::1]`
with a port, a path ending in `/pack.toml`, no user info, query or fragment,
and the manifest's command-line characters. A settings file cannot point a
pack at another machine.
A `serverChoices` entry (issue 151) is a chapter id and a *label*, never an
address: `ValidateSettings` holds both to their shape and `App.SaveSettings`
refuses a chapter the manifest does not have, a chapter with no server and a
label that is not in that chapter's own list (`ValidateServerChoices`), so
nothing typed on the settings screen reaches a ping or Prism's `--server`.
`services.ServerAddress` turns a label into the manifest's address, falling
back to the first when the label is missing or stale.
A `joinServers` entry (issue 163) is a chapter id and nothing more: the
player's switch for joining that chapter's server on Play, off for every chapter
until turned on. `ValidateSettings` holds each id to a chapter's shape and a
count cap, `App.SaveSettings` refuses an id that is not a chapter of the
manifest with a server (`ValidateJoinServers`), `GetSettings` prunes a stale one
(`PruneJoinServers`) and a settings file's malformed ones are dropped on load.
The address Play joins is never in settings: `joinAddress` returns
`services.ServerAddress` for a chapter in the list, else nothing, and
`LaunchArgs` validates it as it does every value that reaches Prism. The
manifest cannot turn joining on: `joinOnLaunch` is retired and a manifest that
carries it is refused whole.
Verify: `settings_test.go`, `serverchoice_test.go`, `joinservers_test.go`,
`TestSaveSettingsRefusesAnUnknownChapterOrLabelAndKeepsWhatWasSaved`,
`TestSaveSettingsRefusesAJoinSwitchForAChapterWithNoServerAndKeepsWhatWasSaved`,
`TestParseManifestRefusesTheRetiredJoinOnLaunch`; S5.1, S5.2.
Probe: anything that would put third-party script in the WebView (a remote
image or page, a manifest string rendered as HTML).

**S3.6 The folder the launcher opens is a chapter's instance folder, and nothing else.**
Holds when: `OpenInstanceFolder` takes a chapter id and resolves the folder
through `chapterInstance` (the validated manifest, the resolved Prism root, an
instance that exists); `services.OpenFolder` then refuses anything that is not
an absolute path to an existing directory. Windows opens it with `ShellExecute`
(an API call, the path is one argument), macOS with `/usr/bin/open` and that
path as its only argument, other platforms refuse.
`OpenStorageFolder` opens one of that instance's storage folders the same
way: built in Go from a kind (S3.13), reached through an `os.Root` on the
instance and `Lstat`ed, so a link or a file is not opened.
Verify: `TestOpenInstanceFolderOpensOnlyAnInstalledChaptersFolder`,
`TestOpenStorageFolderOpensOnlyThatFolder`, `TestStorageFolderIsTheKindsOwnFolder`,
`TestOpenFolderChecksTheDirectoryBeforeTheOSSeesIt`.
Probe: a chapter id that is a path; an instance folder that is a file or gone.

**S3.7 The launcher touches another process's window only to hide and show the game's own, and Prism's progress dialogs and console.**
Holds when: the window holder (`gamewindow_windows.go`, #45) hooks show events
of one pid, the game's Java as the tracker bound it, and acts only on a
top-level window of class `GLFW30` owned by that pid: `ShowWindow` hide and
show, and at the handover (the resource reload beginning) the show, then
`SetForegroundWindow`, then a one pixel resize and back of a window that
covers its monitor, after a window the monitor's size that is off its corner
is moved there at its own size (issue 246). It
reads a window's class, owner and rectangle and never its title, text or
input, injects nothing into the process (out-of-context hook), starts no
process, and is off unless the loading splash (#43) is on for the run, which
is the player's setting `loadingSplash`, on by default on Windows. A run
that ends, by any phase or by its context, releases the window.
The one other window it hides is Prism's progress dialog (#95): a top-level
window of the pid of the Prism the launcher started, whose title begins
`Please wait`, hidden with the same `ShowWindow` and shown back the same way.
The title is the whole of what is read of a window there, through
`GetWindowTextW`, kept nowhere and never logged (ADR-0012's no-title rule is
about the game's window, which has a class of its own; a Prism dialog has none
that tells it from a sign-in). Prism's sign-in, any error and a translated
Prism's dialogs do not match and stay visible, which is the safe failure. The
hold is the same `HoldWindow` as the game's, ends without showing at the
handover, and shows back what still exists when the run ends, fails or loses
its Prism first. A Prism that was already open and took the launch is not held.
The third window is Prism's console (ADR-0012, amendment): a top-level window
of that same pid whose title begins `Console window for`, hidden by the same
hook, which is not released at the handover or when the run ends but kept on a
per-chapter record until the next Play of the chapter, Stop or the launcher
quitting, and shown only by `ShowPrismConsole` (`ShowWindowAsync`, then
`SetForegroundWindow`, after the hook has ended). The prefix is matched through
`GetWindowTextW` over the first 32 characters and is never stored or logged;
only the launcher's own Prism's windows are held, by pid, and a handle is used
only while it is still a window of that pid. The held windows get `WM_CLOSE`
(the one hidden window the close routine of S3.9 reaches) and the Prism they
belong to is closed as S3.9 closes it, only while a console window is left.
On macOS (issue 258) no window of another process is touched or read: from Play
to the handover the launcher raises its own card above
`NSMainMenuWindowLevel + 1` over a borderless cover window of its own on every
screen (`splashhost.Host.Cover`), lowers both when the run ends first or the
player leaves, and at the handover, `HandoverDelay` after the resource reload,
asks `NSRunningApplication` to activate the application of that one pid
(`gameforeground_darwin.m`). Each cover window shows the card's own page in its
cover view (`splash.html?view=cover`), from the same embedded assets through the
same scheme handler, with no message handler, so it can send nothing, and a
navigation to any other scheme cancelled. Prism's dialogs and console are under
the cover only while it is up: a start with no game's Java within `CoverWait` (30 s)
lowers it, so a Prism sign-in is never covered for longer than that, and the
card's Leave ends it at once (ADR-0012, 2026-10-15 amendment).
Verify: `TestHolderHidesAndShowsAGLFWWindow`, `TestHolderLeavesOtherWindowsAlone`,
`TestHandoverNudgesAFullscreenWindowOnePixelAndBack`,
`TestPlacedOnMovesOnlyAScreenSizedWindowThatIsOffItsMonitor`,
`TestHandoverLeavesAWindowedWindowAlone`,
`TestTrackerReleasesTheWindowWithoutForegroundWhenTheRunEndsOtherwise`;
`TestPrismDialogHoldHidesAPleaseWaitWindow`,
`TestPrismDialogHoldLeavesAnyOtherWindowOfPrismVisible`,
`TestPrismDialogReleaseAtTheHandoverLeavesThemHidden`,
`TestPrismDialogReleaseOfAFailedRunShowsThemBack`,
`TestTrackerHoldsPrismsDialogsOnlyWhileTheSplashIsOn`,
`TestTrackerShowsPrismsDialogsBackWhenTheRunEndsBeforeTheHandover`;
`TestIsPrismConsoleTitleMatchesOnlyTheConsole`,
`TestPrismConsoleHoldLeavesEveryOtherWindowOfPrismVisible`,
`TestPrismConsoleMatchIsOfThePidAndTheTitlePrefix`,
`TestPrismConsoleHoldHidesTheConsoleAndKeepsItAfterRelease`,
`TestTrackerEndsAStartFailedWhenTheConsoleAppearsBeforeTheGameLog`,
`TestTrackerLeavesAConsoleThatAppearsAfterTheGameLogBeganAlone`,
`TestTheNextPlayClosesThePrismOnTheOldConsoleAndReplacesTheHold`,
`TestShutdownEndsAPrismThatIgnoresTheCloseAndReturnsInTime`;
`TestOnMacOSTheCardCoversTheScreenFromPlayUntilTheHandover`,
`TestOnMacOSACoverWithNoGameInTimeIsLoweredAndTheJavaRaisesItAgain`,
`TestOnMacOSARunThatEndsBeforeTheJavaLowersTheCoverAndKeepsTheCard`,
`TestOnMacOSTheHandoverKeepsTheCoverForItsDelay`,
`TestOnMacOSARunThatEndsBeforeTheHandoverLowersTheCardAndKeepsIt`,
`TestTheCoverIsNotRaisedForACardThatIsGone`,
`TestTrackerUsesTheRequestsHoldInPlaceOfItsOwn`,
`TestRealWindowRaisesOverACoverOnEveryScreenAndLowersAgain` (macOS, opt-in).
Probe: a window of another class, or of another process, shown while the hold
is on; a Prism window titled "Sign in" or "Error" shown during the first ten
seconds of a launch; a window titled "Minecraft Console window for" (the prefix
is at the start, or it is not a match).

**S3.8 The loading card's page is the embedded build, shows nothing from the network, and can ask Go for four things.**
Holds when: the card (#97) is a window of its own with its own webview, and the
page it loads is `splash.html` of the build embedded in the executable, served
by the host from `Page.Assets` (`splashhost.AssetsFrom`) at
`http://splash.localhost/` on Windows and `kapital-splash://app/` on macOS:
no local HTTP server, no port, nothing fetched. `AssetsFrom` serves a regular
file only, by a clean relative path (`fs.ValidPath`, so no `..`, no empty or
`.` element, no leading slash), with no backslash or NUL, and only for an
extension on its list; anything else is a 404. The page has no Wails bridge
and no bound method: it posts a string through the webview's own channel,
`splashhost.ParseMessage` accepts exactly `{"action":"leave"}`,
`{"action":"openFolder"}`, `{"action":"copyLog"}` and
`{"action":"showConsole"}` and drops, with a log
line, anything else (an unknown action, a body that is not an object, one that
is long), and a message carries no argument: the chapter is the run's own and
every path is Go's. A message from a card that has since closed is dropped.
The CSP of `splash.html` is `index.html`'s plus the `kapital-splash:` scheme
source, which only ever serves the embedded build. The state Go pushes holds
the chapter's name and pack version, the game's phase and the outcome of the
last action (a line count or an error text), and nothing about the player.
Verify: `TestAssetsRefuseAnythingOutsideTheBuild`,
`TestParseMessageAcceptsTheFourActionsOnly`,
`TestAMessageThatIsNotOneOfTheFourActionsIsDropped`,
`TestShowConsoleFromThePageShowsThePrismConsoleOfTheRunsChapter`,
`TestAMessageFromAnEarlierRunsCardChangesNothing`; `grep -c
Content-Security-Policy frontend/dist/splash.html` after a build is 1.
Probe: a page request for `../..`, `%2e%2e`, a backslash path or a `.map` file;
a posted message that names a path or another chapter.

**S3.9 Stop ends only the processes the launcher found itself (its Prism, the game's Java and what that Prism started for the launch), by pid, and never by name.**
Holds when: `GameTracker.Stop` (`gametracker_stop.go`) acts on a run the
tracker follows and on nothing else: the Prism the launcher started
(`TrackRequest.Prism`, taken from the `exec.Command` that ran it) and the game's
Java the tracker found as that Prism's child (`gameRun.bound`). Each is ended
by its pid, which a run proves alive by its own exit channel and never by
looking the pid up again, and which must be above 1 (`endable`: on macOS `kill`
takes 0 for the caller's process group). No process is looked up by name to be
ended, and a Java or a Prism that was not found as ours is never touched; a
launch that went to another Prism ends the run and signals nothing. The
chapter id resolves through the manifest first (S3.3). On Windows the game's
Java is ended with `TerminateProcess` on a handle opened with
`PROCESS_TERMINATE`, and Prism is asked to close with `WM_CLOSE` posted only to
the visible top-level windows whose owner is its pid (owner and visibility are
all that is read of a window, never its title) and to the console windows the
launcher's own hold kept hidden (S3.7), then ended the same way if it is still
there five seconds later. When Stop ended the game's Java and the launcher's
Prism outlives it (waiting on the console of what it saw as a crash), the run's
end closes that Prism the same way, a second after the game, on a goroutine the
tracker's runs count, and gives up when the launcher quits (#133). A Prism left on a console is closed this way when the
chapter's next Play begins and when the launcher quits (bounded), and only while
a console window of it is left; one with a game running is not touched. A run
that held no console (splash off) still keeps its Prism's pid and exit channel
on the chapter's record, and a Prism left alive after that run ended is closed
the same way (issue 211); it is still only the pid the launcher started. The same close runs before the launcher writes `instance.cfg` (`SaveChapterSettings`, `SetPackSource`; `GameTracker.CloseOwnPrism`, issue 209), which Prism would overwrite from memory, and the exit is waited for. Any other Prism is only detected, never closed (`OtherPrismOpen`, `gametracker_prismopen.go`): the process list the tracker already reads (pid, parent pid, name) gains one read, the image path of a process whose name is Prism's executable's (Windows: `QueryFullProcessImageNameW` on a `PROCESS_QUERY_LIMITED_INFORMATION` handle; macOS: the first string of `kern.procargs2`, [verify]), compared with the resolved Prism executable. No command line, environment or memory is read, no path is logged, and the write is refused with a message to close Prism, not worked around. On macOS it is `SIGTERM` and, five seconds
on, `SIGKILL`. The five seconds are judged on the run's steps, not slept on.
Nothing is started, read or written to do it, and the pid is logged, never a
window title.
Verify: `TestCloseOwnPrismClosesTheLaunchersPrismAndSaysWhetherItIsGone`, `TestStopDuringTheDownloadEndsThePackSyncAndItsJava`, `TestLaunchDescendantsAreWhatPrismStartedSincePlay`, `TestCloseIdlePrismsAsksOnlyIdlePrismsToClose`,
`TestAPrismTheLauncherDidNotStartIsNeverClosed`, `TestMatchPrismProcessesTellsThePrismOfTheExecutableFromEveryOtherProcess`,
`TestStopAsksTheLaunchersPrismToCloseAndEndsWhenItExits`,
`TestStopClosesThePrismLeftAfterTheGameAndEndsItIfItStays`,
`TestStopLeavesAPrismThatQuitsWithItsGameAlone`,
`TestAGameThatCrashedWithoutAStopLeavesPrismRunning`,
`TestStopEndsAPrismThatIgnoresTheCloseAfterFiveSeconds`,
`TestStopEndsTheGamesJavaAndTheRunEndsCrashedAsStopped`,
`TestStopWithNothingAliveEndsTheRunAtOnce`,
`TestStopNeverSignalsAPidItDoesNotOwn`,
`TestStopRefusesAChapterWithNoRunInProgress`,
`TestStopGameRefusesAnUnknownChapterAndOneWithNoRun`.
Stop also ends what the launcher's Prism started for the launch (the pack sync and its Java): every process below that Prism's pid, found by parent pid in the same list, that started after Play, and none whose start cannot be read (`launchDescendants`, ADR-2 eighteenth amendment). Before Play, a Prism of the engine's executable that the launcher did not start is asked to close only when nothing runs under it and it is no followed run's Prism, by the same close request, and is never ended (`CloseIdlePrisms`).
Probe: Stop on a chapter whose launch went to a Prism that was already open (no
process of ours is alive, and none may be signalled); a Prism whose pid has been
reused after it exited (its exit channel is closed, so it is not touched).
One exception: a game already running when the launcher starts (ADR-2,
nineteenth amendment) is adopted when its Java is a child of a Prism matched as
`OtherPrismOpen` matches one and its chapter's log began after that Java. Stop
ends that Java by pid as above; its Prism was not started by this launcher and
is never asked to close or ended, and gets no console record that a later Play
or the launcher's quit would close.
Verify: `TestAdoptFollowsARunningGameAndStopEndsOnlyItsJava`,
`TestAdoptLeavesWhatIsNotARunningGame`, `TestAdoptPicksTheChapterPrismLaunched`.

**S3.10 The logs page reads only files its own listing produces, inside the instance's game folder, and only a bounded chunk of one.**
Holds when: `GetRunLogs` and `ReadRunLog` (issue 155, ADR-2 eighth amendment)
take a chapter id, resolved through the manifest and the disk's own instance
report (S3.3), never a path. `services.ReadRunLog` takes a kind and a base name
and refuses anything but `log` or `crash` and a name that is plain
(`[A-Za-z0-9][A-Za-z0-9._-]{0,119}`, so no separator, drive, stream marker or
leading dot, and no `..`) and is `latest.log` or `*.log.gz` for a log, `*.txt`
for a crash report: the one test (`validRunLogName`) the listing also uses, so a
name that is read is a name that is listed. The file is reached through an
`os.Root` on the game folder, which refuses a path that leaves it, a link
included, and is `Lstat`ed first, so a link is refused whatever it points at and
a folder is not a file. A read returns at most 256 KiB, from a whole line; a
`.log.gz` is unpacked through a counting reader and refused past 256 MiB, so a
gzip bomb is never held (the unpack is streamed twice, to measure and to read,
and neither keeps more than the chunk). The listing caps each kind at 50. Nothing
is written, moved or deleted, and no path is returned.
Verify: `TestAReadRefusesANameThatIsNotOneTheListingProduces`,
`TestAReadRefusesWhatIsNotAFileOrHasNoGameFolder`,
`TestASymlinkOutOfTheFolderIsNeitherListedNorRead` (skipped on Windows, where a
test runner cannot make links), `TestAGzipBombBeyondTheCapIsRefused`,
`TestACorruptGzipIsAnErrorNotAPanic`, `TestListRunLogsCapsEachKindAtTheNewest`,
`TestReadRunLogRefusesWhatIsNotAListedName`.
Probe: `../../instance.cfg`, `..\..\instance.cfg`, `logs/latest.log`, a kind of
`instance`; a `latest.log` that is a link to another file; `logs` itself a link
out of the game folder; a `.log.gz` that unpacks to gigabytes.

**S3.11 The mod switches rename only plain jar files in one folder, and the pre-launch sync runs only what the pre-launch command did.**
Holds when: (a) `services.ModJarName` is the one test of a jar name, used on the
bridge's list (`ValidateDisabledMods`), on the settings file (save and load),
on every folder entry before it is listed and again before each rename: letters,
digits, space and `._+()[],'&!@-`, ending in `.jar`, no separator of either kind,
no `..`, no colon, no leading dot or space, at most 160 bytes. (b) Every rename
and removal goes through an `*os.Root` on `<game folder>/mods` opened from an
`os.Root` on the game folder, so a link that leaves either is refused by the OS
layer, and acts only on a name `Lstat`ed as a regular file: a folder or link
named like a jar is an error and untouched. (c) A manifest toggle carries only a
display name and a jar-name prefix (`jarPrefix`, `[A-Za-z0-9][A-Za-z0-9._+-]{2,63}`,
unique, none the start of another); it is matched against file names and never
reaches a path, a command or Prism. (d) The sync mode (`--prelaunch-sync`,
`services.RunSync`, ADR-2 ninth amendment) is entered only through `main()`'s
check of `os.Args`, takes exactly the flag and one URL, refuses a URL that is not
`commandSafeURL` and on the manifest allowlist or loopback (the rule an
instance's URL passes at install), reads `INST_MC_DIR`, `INST_JAVA` (both
absolute) and `INST_ID` (the instance folder pattern) from the environment,
renames mods only for an `INST_ID` that is a chapter's instance and whose game
folder is that instance's own, and runs one process: the `INST_JAVA` Prism named,
or, when that is not a regular file (an instance's first launch from a root with
no Java, ADR-2 fifteenth amendment), the absolute `JavaPath` of the instance's
`instance.cfg` with `OverrideJavaLocation=true`, a regular file and never printed,
with the argument array of the packwiz template (`packwizSyncArgs`, equal to that
template token for token by `TestPackwizSyncArgsAreThePackwizCommandsArguments`),
in the game folder, no shell. It prints ASCII lines prefixed `kapital-sync:` and
reads nothing of Prism's account data. (e) A journal (`kapital-disabled.json` in
the game folder, `0600`, written atomically) is written before the first rename
and removed only when the mods are away again. (f) The launcher's copy of itself
(`SyncCopy`) is made in the data folder only, atomically, from `os.Executable`;
the path written into `instance.cfg` is held to no `$`, no `"`, no control
character and absolute (`checkSyncExePath`), and a command is the launcher's own
only when it names `<anything>/sync/kapital-launcher(.exe)` or `sync-dev`, the
flag and a URL (`classifyPreLaunch`). (g) A chapter's add-on (ADR-2 twenty-second
amendment) carries an id of `^[a-z][a-z0-9-]{1,23}$`, which is the only part of it
that reaches a file name (`kapital-addon-<id>.json` in the game folder), and a pack
URL held to the pack URL's rules; the sync runs it with the packwiz template's
arguments plus `--meta-file` and that name (`packwizAddonSyncArgs`), the same one
process, and renames only the jars its record lists directly under `mods/` by a name
`ModJarName` accepts, through the same `os.Root`. An add-on is off unless the
settings say otherwise.
Verify: `TestModJarNameAcceptsTheRealOnesAndNothingThatCouldNameAPath`,
`TestSetDisabledRefusesAFolderOrALinkNamedLikeAJar`,
`TestSetDisabledNeverFollowsALink` and
`TestModsFolderThatIsALinkOutOfTheGameFolderIsRefused` (skipped on Windows, where
a test runner cannot make links), `TestSyncRenamesNothingOutsideTheModsFolder`,
`TestSyncRefusesWhatItCannotRunSafely`,
`TestSyncRestoresRunsAndPutsTheDisabledModsAwayAgain`,
`TestSyncPutsModsAwayWhateverTheInstallerDoes`, `TestSyncAfterAKilledRun`,
`TestSetModsDisabledRefusesBeforeChangingAnything`,
`TestSetModsDisabledIsRefusedWhileTheGameRunsAndUnderAPreview`,
`TestCheckSyncExePathRefusesWhatPrismWouldReadAsSomethingElse`,
`TestValidateManifestRefusesBadToggles`, `TestValidateManifestRefusesABadAddon`,
`TestAddonJarsTakesOnlyJarsDirectlyInTheModsFolder`,
`TestAddonSyncArgsNameTheAddonsOwnRecord`, `TestSyncTreatsUnreadableSettingsAsEveryAddonOff`,
`TestSetAddonEnabledRefusesWhatTheManifestDoesNotName`; `grep -rn 'exec.Command' backend | grep -v _test`
shows `ExecSyncRunner`'s as the one new process.
Probe: a settings file with `../options.txt` or `mods/x.jar` as a name; a `mods`
folder that is a link out of the instance; a jar-named folder; INST_MC_DIR
pointing at another instance; a pack URL with `$`, a quote or another host; a
copy path with a `$` in it; a pre-launch command naming another program in a
`sync` folder.
The live log (`WatchLiveLog`, `StopLiveLog`, `services/livelog.go`) is the same
reader kept going and holds the same rules. It follows one file only, the
instance's `logs/latest.log` (the name goes through `validRunLogName` with the
kind `log`, and nothing the caller sends picks it), looked at every 500 ms
through a fresh `os.Root` on the game folder and `Lstat`ed each time, so a link
is refused and a folder is not a file. What it keeps is a byte offset and the
first 128 bytes of the file, to tell a new run's file from the one it replaced;
what it reads goes out as `log:live` events of at most 64 KiB, cut at a line
(a line still being written waits for its newline, up to one event's worth),
at most 16 events per look, every one redacted with the in-game name learned
from the log. A file that shrank or was replaced emits a reset carrying its
end. One follower runs at a time: starting one ends the one before, and
`StopLiveLog` ends the chapter's own and returns once no event can follow. It
runs under the app's run context, so quitting ends it. Nothing is written, and
no line goes to slog.
Verify: `TestAnythingButLatestLogIsNeverFollowed`,
`TestAppendedLinesArriveMaskedAndAPartialLineWaitsForItsNewline`,
`TestWhatOneLookReadsIsSentInCappedEventsWithoutLoss`,
`TestAFileThatShrankIsAResetWithTheNewFilesEnd`,
`TestStopStopsTheFollowerAndWaitsForIt`, `TestOnlyOneLogIsFollowedAtATime`,
`TestACancelledContextStopsTheFollower`, `TestALatestLogThatIsNotARegularFileIsNotRead`.
Probe: a `latest.log` swapped for a link between two looks (the root refuses
it); a game writing a line of megabytes with no newline (sent as it stands in
64 KiB pieces); two chapters' pages opened one after the other (the first is
ended before the second reads).

**S3.12 The in-game server list gains or loses one entry, the chapter's Tailscale address, loses entries with its former addresses, and nothing else changes.**
Holds when: `SyncServerList` (`serverlist.go`) reads `servers.dat` in the
chapter's game folder, at most 4 MiB, through a bounded NBT reader (depth 64,
at most 2^20 items per list); with the switch on it appends one entry
(`name`, `ip`, `hidden: 0`) when no entry has that address, with it off it
removes every entry whose `ip` is that address (trimmed, any case); either
way it removes every entry whose `ip` is one of the address's `former`
addresses (at most four, `host[:port]`, never an address the server still
lists, only on the Tailscale address: `validateFormerAddresses`); every
other byte is written back as it was read, atomically; a missing file is
seeded from the pack's `config/defaultoptions/servers.dat`, or an empty list;
a list it cannot read is left alone and logged. The address and the entry's
name come from the validated manifest. It runs on a switch change and before
Play, and a failure refuses neither.
Verify: `TestNBTRoundTripsTheGamesOwnFile`, `TestNBTRefusesBrokenFiles`,
`TestSyncServerListAddsAndRemovesOnlyItsEntry`,
`TestSyncServerListRemovesAnEntryThePlayerRenamed`,
`TestSyncServerListSeedsFromThePacksDefaults`,
`TestSyncServerListRefusesABrokenList`,
`TestSyncServerListSwapsAFormerAddress`,
`TestValidateServerHoldsTheFormerAddresses`,
`TestTheTailscaleSwitchEditsTheInGameServerList`.
Probe: a `servers.dat` nested 100 lists deep, or a list claiming 2^31 items
(refused, the file untouched).

**S3.13 The storage section deletes one of eight fixed kinds of an instance's folders, and only when the game is closed.**
Holds when: `GetChapterStorage`, `ClearChapterStorage` and `OpenStorageFolder` (ADR-2 twentieth,
twenty-first and twenty-sixth amendments) take a chapter id, resolved through the manifest and the disk's own
instance report (S3.3), never a path. The measure walks with `filepath.WalkDir`,
counts regular files only, follows no link and stops at the size walk's cap.
Of the files it reads only each world's `icon.png`, through an `os.Root`, a
regular file of at most 64 KiB that sniffs as a PNG, passed on as a data URL.
`services.ClearStorage` takes a kind and refuses all but `terrain`,
`terrainDownload`, `worldDownload`, `worldMap`, `serverMap`, `saves`, `replays`, `screenshots` and `logs`; for `terrain`, `saves` and `replays` the name must be a plain
folder name (`validFolderName`: not empty, at most 255 bytes, not `.` or
`..`, no `/`, `\`, `:` or NUL). Each target is reached through an `os.Root` on
the instance folder, so a path that leaves it is refused, and `Lstat`ed first: a
missing target is skipped, a link is an error and left in place, so is a file
for every kind but `replays` (a replay is a regular file under
`flashback/replays`), and a folder or a replay file is removed with `Root.RemoveAll`. Refused under a preview, while
the tracker or the log says the game runs, for terrain or its staging
folder while that chapter's terrain download runs, and for the chapter's own
save or the world staging folder while its world downloads or waits. Options, `config`,
mods, the Xaero minimap and Essential's folder have no delete. `StorageFolder`
builds the same targets for opening, a world under `saves` among them (its name
held to the same plain folder name) and, for a replay, the replays folder, and
returns only a real directory inside the instance.
Errors pass the redactor before they reach the page.
Verify: `TestClearStorageRefusesAnythingElse`, `TestMeasureStorageReadsEachWorldsIcon`,
`TestClearStorageDeletesOnlyItsOwnFolder`,
`TestClearStorageLeavesALinkOrFileInPlace` and
`TestMeasureStorageDoesNotFollowLinks` and `TestMeasureStorageDoesNotReadALinkedIcon` (skipped on Windows, where a test runner
cannot make links), `TestClearStorageWithoutAGameFolder`,
`TestClearChapterStorageIsRefusedWhileTheGameRuns`,
`TestClearChapterStorageWaitsForATerrainDownload`,
`TestClearChapterStorageWaitsForAWorldDownload`,
`TestClearChapterStorageUnderAPreviewIsRefusedAndEndsIt`,
`TestStorageFolderIsTheKindsOwnFolder`.
Probe: a terrain or replay name of `..`, `../mods`, `..\mods` or `C:`; a kind of
`minimap` or `mods`; a replay that is a link to a file outside; `xaero/world-map` as a link to the home folder; a
delete while Distant Horizons holds its database open.

**S3.14 Reinstall and Uninstall move or remove only the chapter's own instance folder.**
Holds when: `ReinstallChapter` and `UninstallChapter` (ADR-2 twenty-third amendment) take a
chapter id, resolved through the manifest and the disk's own instance report (S3.3), never a
path. The folder names they touch are the manifest's instance id, the stash name built from it
and the removal name built from it, each held to `prismInstanceID`. Every rename and removal
goes through an `os.Root` on the instances folder, so a path that leaves it is refused.
`RemoveInstance` refuses a link or a file in the folder's place and removes `instance.cfg`
before the rest. `CarryOver` moves only the fixed `keptEntries`, skips one the stash lacks and
stops at one the new instance already has, so nothing is put over a file. Neither reads
Prism's accounts or anything in Essential's folder: `essential` is moved whole, unopened.
Refused under a preview, while the game is active or the log says it runs, while a terrain
download runs and while a Prism is open.
Verify: `TestResetKeepsThePlayersFilesAndDropsThePacks`,
`TestCarryOverNeverPutsAnythingOverAFile`, `TestCarryOverRefusesAPathForAName`,
`TestCarryOverMovesALinkAsALink` (skipped on Windows),
`TestRemoveInstanceRemovesTheWholeFolder`, `TestRemoveInstanceRefuses`,
`TestReinstallOwnInstancePutsItBackWhenTheInstallFails`,
`TestReinstallAndUninstallRefuseDuringATerrainDownload`,
`TestUninstallChapterRemovesTheWholeInstance`, `TestUninstallChapterRefusesWithoutPrism`.
Probe: an instance id of `..`; `saves` as a link to the home folder (moved as the link, the
target untouched); an uninstall while Prism has the instance open (refused).

**S3.15 The play time reads a chapter's own game logs for marker lines, and keeps numbers.**
Holds when: `GetPlayTime` (issue 341, ADR-2 twenty-fourth amendment) takes no
argument and reaches only the instances the manifest and the disk's report name
(S3.3). `PlayLedger.Count` lists `logs/` through `listRunFiles`, so the one name
test (`validRunLogName`) and its regular-file check apply and a link is not
followed, and opens a file through an `os.Root` on the game folder. A log is
streamed and unpacked up to 256 MiB, a line over 64 KiB is skipped unread, and
a corrupt or truncated gzip is an error that stores nothing. A line is matched
and dropped: the player's name lasts only while one log is read, is compared
with the chat line and goes nowhere, and no line or part of one reaches `slog`
or the frontend. `playtime.json`, written atomically at `0600` in the app data
dir, holds a chapter id, an archive's name and size, seconds and two flags.
Nothing is written to the instance.
Chat is other players' text, so a chat line is never any marker but the AFK
announcement, and that must be a system message whose whole body, after
bracketed tags, is the player's own name and the fixed words.
Verify: `TestPlayLedgerKeepsNothingOfTheLog`,
`TestPlayLedgerIgnoresTheDebugLogs`,
`TestPlayLedgerAsksAgainAboutALogItCouldNotRead`,
`TestMeasurePlayTakesNoMarkerFromChat`,
`TestMeasurePlayLeavesOutAFK` (`someone typing the words`, `a name that ends the
same`), `TestMeasurePlaySkipsALineLongerThanItsBuffer`.
Probe: `logs/2026-01-01-1.log.gz` as a link to a file outside the game folder; a
gzip that unpacks past the cap; a player named so that a chat line reads as their
announcement.

**S3.16 A game setting reset removes only files of a fixed list, and only when the game is closed.**
Holds when: `GetGameSettings` and `ResetGameSetting` (ADR-2 twenty-fifth
amendment) take a chapter id, resolved through the manifest and the disk's own
instance report (S3.3), and an item id of `services.gameSettings`, never a
path; any other id is refused. Every path is built in Go from that list under
the game folder and reached through an `os.Root` on the instance folder, so a
path that leaves it is refused, and `Lstat`ed first: a missing file is skipped,
a link or a folder is an error and left in place. Shader settings are the
regular files named `*.txt` directly in `shaderpacks/`, listed through the same
root. The key bindings reset reads `options.txt` only as a regular file of at
most 1 MiB and writes the rest of it to `options.txt.kapital-reset` beside it
(`O_EXCL`), renamed over the original, so a failure leaves the old file whole.
Of `packwiz.json` only its `cachedFiles` keys are read, to decide what is
listed; nothing is fetched. Refused under a preview and while the tracker or
the log says the game runs. Saves, mods, Essential's folder and every other
config have no reset. Errors pass the redactor before they reach the page.
Verify: `TestResetGameSettingRefusesAnythingElse`,
`TestResetGameSettingDeletesTheItemsFilesOnly`,
`TestResetGameSettingTakesOutOnlyTheKeyLines`,
`TestResetGameSettingLeavesALinkOrFolderInPlace` (its link half skipped on
Windows), `TestListGameSettingsKeepsAnItemTheSyncInstalled`,
`TestResetGameSettingIsRefusedWhileTheGameRunsOrUnderAPreview`.
Probe: an id of `../options` or `config/iris.properties`; `config/iris.properties`
as a link to a file outside the instance (refused, the target untouched);
`options.txt` as a link (refused); a reset while the game is open.

**S3.17 The Contraptions page touches one regular file, named by the listing, in one of two fixed folders.**
Holds when: `ListContraptions`, `RenameContraption`, `DeleteContraption`,
`ImportContraptions`, `ExportContraption` and `OpenContraptionFolder` (ADR-2
twenty-seventh amendment) take a chapter id, resolved through the manifest and
the disk's own instance report (S3.3), a kind (`toolgun` or `schematic`, any
other refused) and a file name. The folder is built in Go from the kind. A file
name must be a plain base name with the kind's extension: a path separator,
`:` or NUL is refused before any disk access, and every rename, removal and
read goes through an `os.Root` on that folder after an `Lstat` that requires a
regular file, so a link is never followed or removed. A new name follows the
Tool Gun's rule (letters, digits, spaces, `_`, `-`, at most 64 characters).
Import reads only files the player picked in the system dialog, regular, at
most 64 MiB, gzipped NBT of the kind's shape, and writes with `O_EXCL` under a
cleaned, numbered name, so it never replaces a file. Export, of one file or a
zip of picks (`ExportContraptionsZip`, each pick a kind and a file name checked
as above before anything is written), writes only to the path the save dialog
returned, and a failed zip is removed. NBT is parsed with bounded reads (64 MiB
unpacked, the reader's own depth and length checks), nothing in a file names a
path, and no file is written inside. Writes are refused under a preview. Errors
pass the redactor before they reach the page.
Verify: `TestDeleteContraptionRemovesOnlyARegularFile` (its link half skipped
on Windows), `TestRenameContraption`, `TestContraptionNameFollowsTheToolGunsRule`,
`TestImportContraptionChecksAndNumbers`, `TestExportContraptionsZipRefusesABadPick`,
`TestContraptionWritesAreRefusedUnderAPreview`,
`TestContraptionsOfAChapterThatIsNotThere`.
Probe: a file name of `../../keep.nbt` or `Bus.excraft/..`; `schematics/link.nbt`
as a link to a file outside (refused, the target untouched); an import of a
zip renamed `.excraft`; a gzip that unpacks past 64 MiB (listed without facts).

**S3.18 The opening rotation writes three settings keys, from two lists of short ids.**
Holds when: `NextOpening` (ADR-16) refuses its lists whole unless they hold 1
to 32 ids with one minimal, each of the opening id shape and none twice across
both (`ValidateOpeningIDs`), so no path, URL or markup reaches the settings
file. It writes `openingBag`, `openingFull` and `openingLast` under the
settings lock and nothing else; `SaveSettings` keeps
the stored values and `GetSettings` hands neither back. The id it answers is
one of the lists, and the frontend looks it up in its own table of loaders.
Verify: `TestValidateOpeningIDs`, `TestNextOpeningDropsUnknownIDs`,
`TestNextOpeningKeepsTheBagAcrossSaves`, `TestNextOpeningRefusesABadList`.
Probe: a list of `../settings`, 33 ids, one id in both lists, no minimal id; a
settings file whose bag holds an id the lists do not.

**S3.19 A world download writes only under the instance's staging folder and one save folder named after the chapter.**
Holds when: `DownloadWorld` (issue 387, ADR-17) takes a chapter id, resolved
through the manifest and the disk's own instance report (S3.3). The zip's URL,
size and SHA-256 come from the validated manifest (`checkWorld`: https on an
allowlisted host, `.zip`, no query or fragment), and the save's folder is the
chapter's name, which the manifest already holds to `[A-Za-z0-9]{1,32}`. Every
write goes through an `os.Root` on the instance folder. Nothing is unpacked
until the whole zip matches its size and hash. Then every entry is checked
before any is written: a plain relative path under `<save>/`, no `..` or
backslash, a plain file or folder, a bounded count and unpacked size. Each file
is written with `O_EXCL` and held to its header's size. A save already there is
renamed to a backup, never removed, and only with `replace`. Refused under a
preview, while the game runs (asked again before placing) and while the same
chapter's world downloads or waits; another chapter's world makes it wait its
turn. A server that ignores the `Range` has the bytes already kept read past,
never rewritten. A zip longer than the manifest says, by its `Content-Length`
or by its bytes, is refused without a retry and the staged bytes are dropped.
A cancel during the hash stops it and keeps the zip. No redirect is followed.
Verify: `TestWorldDownloadRefusesAnEntryOutsideTheSave`,
`TestWorldDownloadRefusesALink`, `TestWorldDownloadRefusesAWrongHash`,
`TestWorldDownloadPlacesTheSaveAndKeepsTheOld`, `TestCheckWorldRefusesWhatAManifestMayNotSay`,
`TestDownloadWorldAsksBeforeReplacing`, `TestWorldDownloadKeepsThePartialOnA200`,
`TestDownloadWorldWaitsForAnother`, `TestWorldDownloadStopsOnALongerZip`,
`TestWorldDownloadRestartsAnOversizedStagedFile`,
`TestVerifyWorldZipStopsOnCancelAndKeepsTheZip`.
Probe: a zip with `../evil.txt`, `Other/level.dat` or a symlink entry (refused,
`saves/` untouched); a server that answers a `Range` with the wrong
`Content-Range` (refused); a zip one byte off its hash (removed); a zip 100
bytes longer than the manifest (one request, refused).

**S3.20 The App icon setting changes only the launcher's own shortcuts and bundle.**
Holds when: the setting is one of two names (`ValidateSettings`), never a path,
and both pictures are compiled in (ADR-19). On Windows a `.lnk` is written only
when it is in the Start menu, desktop or taskbar folder, its target is this exe
and its icon is the exe's or `app-icon/classic.ico`; its target and arguments
are never set. On macOS the custom icon goes on the bundle this process runs
from (`bundleTarget`), beside `Contents`, and `codesign --verify` still passes
(`--strict` refuses any custom icon, ADR-19).
Verify: `TestShortcutIconsFollowTheChoice`, `TestSettingsValidateTheAppIcon`,
`TestMacAppIcon` (macOS workflow).
Probe: a shortcut to another program and one with a picked icon beside the
launcher's own (both unchanged after switching there and back).

## S4. Downloads (milestone 4)

**S4.1 Every downloaded file is verified against its hash before use.** `.mrpack`
carries hashes; packwiz's `index.toml` does. A missing hash refuses.
packwiz-installer refused a file changed on the server without a refreshed
index on 2026-09-30 ("Hash invalid!", nothing written).
**S4.2 Archive members cannot escape.** Reject `..`, absolute paths and anything
resolving outside the instance directory.
**S4.3 Every outbound request has a timeout and a size bound.**
**S4.4 The Modrinth User-Agent is unique** and the client backs off on the
`X-Ratelimit-*` headers.

**S4.5 Prism itself is installed only on approval, and only if it verifies.**
Holds when: `ManagedPrism` reads the release from Prism's fixed repository URL;
the asset is this platform's portable build at its expected download URL with a
GitHub SHA-256 digest and a bounded size; redirects stay on GitHub's download
hosts; the digest and size are checked while streaming; unpacking refuses
escapes (S4.2) and bounds entries and bytes, and makes every folder, file and
link through an `os.Root`, so a chain of links cannot lead a write out; the
Windows executable passes `WinVerifyTrust` and the macOS bundle
`codesign --verify` (fixed arguments) with a requirement naming Prism's
Developer ID Team ID, `MZM5U2NVNH`, so an intact signature by anyone else is
refused (#226, `TestVerifySignatureRefusesAnAdHocBundle`, run on the Apple
Silicon runner); and nothing is placed until all of that passed. `InstallPrism` re-reads the
release itself rather than taking one from the frontend (ADR-11). The one other
read of the installed program is its `qtlogging.ini`, bounded and refused unless
it is a `[Rules]` file, copied into the managed root only when absent
(`TestSeedLogRules*`). The approval
is the approval card's: `InstallPrism` takes no argument and holds no token,
so what Go guarantees to any caller is only that the build is Prism's own and
verified.
Verify: `managedprism_test.go` (bad digest, redirect off the allowlist, a
release URL off Prism's, failed signature, no executable, zip escapes and link
chains).
Probe: a release whose asset URL points elsewhere; a zip naming `../x`; a zip with
`a` to `.`, `b` to `a/..` and a file `b/x`.

**S4.6 A chapter's instance is created once, and only its own settings keys and its pre-launch command are ever rewritten; one the launcher did not set up is only ever moved aside.**
Holds when: `InstanceCreator.Create` makes the folder with a plain `mkdir` and
refuses an existing one; writes `instance.cfg` last and removes only the folder
it created on failure; fetches `pack.toml` with a timeout and a size bound, holds
any redirect to the manifest's own URL rules, and refuses versions that
disagree with the manifest; and takes the packwiz jars
only from GitHub's hosts, checked against the size and SHA-256 pinned in
`packwizjars.go`, caching nothing that fails its pin. After that,
`WriteChapterSettings` (#36, ADR-2's second amendment) rewrites five keys of
`instance.cfg` and nothing else, atomically, with the preset's arguments from
the launcher's fixed list, then the player's own as `ValidateJVMArgs` allows
them (S3.2), and a memory the machine has (`ValidateChapterSettings`), and `SaveChapterSettings` refuses while the
instance looks to be running. Before a launch, `RewritePreLaunchCommand`
(`prelaunch.go`, #95, ADR-2's fourth and ninth amendments) rewrites the one key
`PreLaunchCommand` and only when it is exactly one of the launcher's own
templates (`classifyPreLaunch`: the first, the packwiz one with the same jar
paths and flags, or the sync one naming `<dir>/sync/kapital-launcher(.exe)` or
`sync-dev`, each with a URL that passes `packURLFromCommand`), to the current
template with the same URL, or with `packwiz` when the URL is one of the
pack's validated `formerPackwiz` (issue 433), atomically, every other line and its line
ending kept; anything else in the key is left alone, nothing of it is logged,
and a failed rewrite never stops the launch. It is skipped while the instance
looks to be running. On the player's request, `SwitchPackSource`
(`packswitch.go`, `SetPackSource`, ADR-2's seventh amendment) rewrites that same
key between exactly two values, the manifest's `pack.toml` and the loopback
address from `packOverrides` (`CheckLocalPackURL` again at the call), under the
same template check: the command must be exactly one of the launcher's templates
for the URL it ends in, else it is refused with an error that
names no part of it, and nothing is logged beyond the chapter and the word
`published` or `dev`. The caller supplies a chapter id and one of those two
words, never a URL. The write is atomic with every other line and its line
ending kept, and is refused while the game is active or the instance looks to be
running. One more write replaces an instance the launcher did not set up
(issue 244, ADR-2's fourteenth amendment): `ReinstallChapter` renames it to
`<id>-stashed-<day>` with `StashInstance` (an `os.Rename` inside the instances
folder, of a plain folder name, never over an existing name), only for an
instance with no pack URL of the launcher's, and only after the preview, game
and open-Prism guards; then the install above runs, and a failed install
renames it back (`UnstashInstance`, never over a folder that is there again).
Nothing in the folder is opened or deleted.
Verify: `packinstance_test.go`; `stashinstance_test.go`,
`TestReinstallChapterRefusesBeforeMovingAnything`,
`TestReinstallChapterPutsTheOldInstanceBackWhenTheInstallFails`,
`TestShowStashedInstanceOpensOnlyTheRecordedStash`;
`TestWriteChapterSettingsTouchesOnlyItsKeys`,
`TestRewriteINIKeysAddsMissingKeysToGeneralOnly`,
`TestValidateChapterSettingsHoldsToThePresetsAndTheMachine`,
`TestChapterSettingsRoundTripThroughTheInstance`;
`TestRewritePreLaunchCommandMovesEveryEarlierTemplateToTheCurrentOne`,
`TestRewritePreLaunchCommandLeavesWhatIsNotItsOwnAlone`,
`TestRewritePreLaunchCommandMovesAFormerPackURL`, `TestValidateFormerPackwiz`,
`TestPreLaunchCommandTemplates`, `TestSyncCommandIsReadBackOnAnyOSPath`;
`TestSwitchPackSourceMovesTheURLAndNothingElse`,
`TestSwitchPackSourceRefusesWhatIsNotTheLaunchersOwnCommand`,
`TestSwitchPackSourceRefusesAURLNeitherSourceCouldHave`,
`TestSetPackSourceRefusesBeforeWritingAnything`,
`TestSetPackSourceIsRefusedWhileTheGameIsActive`.
Probe: an instance folder the player made by hand with the same name; a jar
that redirects off GitHub; a pack.toml naming two loaders; an instance whose
pre-launch command was edited by hand (an extra flag, another jar, `echo`).

**S4.7 A pack's changelog is read only from the pack's own host, and is text and nothing else.**
Holds when: `GetChangelogs` takes nothing from the bridge; the URL is the pack
URL `packSource` already vetted (S4.6, the same function `GetPackStates` uses)
with its last segment `pack.toml` replaced by `changelog.json`, refused when
the pack URL does not end in `/pack.toml` or carries user info, a query or a
fragment, so the scheme, host and folder are the pack's own; `fetchFile` is the
fetch `pack.toml` uses (user agent, five redirects each held to the pack's
rule, 15 s, status 200, here a 64 KiB bound); a 404 is "no changelog" and any
other failure is logged and "unknown", never an error to the player; and
`ParseChangelog` refuses the whole file on an unknown field, a second JSON
value, more than 50 entries, a version outside 1 to 32 of `[0-9A-Za-z.+-]`
(or listed twice), a date that is not YYYY-MM-DD, not 1 to 10 lines per entry,
or a line that is blank, over 200 characters or carries a control, format
(bidirectional override) or separator character. React renders the lines as
text, never markup, and the file names nothing the launcher opens, runs or
fetches. Chapters are read at most three at a time.
Verify: `changelog_test.go` (`TestChangelogURL*`, `TestParseChangelogRefuses`,
`TestChangelog*` against a TLS test server: valid, 404, 500, oversized,
malformed, unknown field, a redirect off the rule, a pack URL that is not a
pack.toml, a local pack serve, the concurrency bound) and
`app_changelog_test.go`.
Probe: a changelog 65 KiB long; `"entries"` holding a `<script>` line, a
right-to-left override or an ANSI escape; `changelog.json` redirecting to
another host; a pack URL `.../pack.toml?x=../..`.

**S4.7a A pack's mod count is read from its own index, and only counted.**
Holds when: the index's name comes from `pack.toml`'s `[index]` table and is a
plain `.toml` name beside it (no `/`, no `..`), with a SHA-256 hash in 64 hex
digits, else nothing is fetched (`scanPackIndex`); the URL is the vetted pack
URL with its last segment replaced (`siblingURL`, the changelog's rule) and is
checked against the pack's rule again; `fetchFile` reads it with a 1 MiB bound;
the bytes must hash to what `pack.toml` names or the count is dropped; and the
only thing kept is the number of `file = "mods/<name>"` entries, per index hash,
at most 32 hashes. Nothing in the index is opened, run or fetched.
Verify: `packstate_test.go` (`TestScanPackIndex`,
`TestPackStateCountsTheIndexMods`: the count, one read per hash, a hash
mismatch).
Probe: `[index] file = "../../secrets.toml"`; an index 2 MiB long; an index
whose hash does not match; `hash-format = "md5"`.

**S4.8 The player's profile is asked of three Mojang hosts, with the name and then the UUID, and only a face is kept.**
Holds when: (a) `GetPlayerProfile` checks the name against
`^[A-Za-z0-9_]{3,16}$` before any request, so nothing else is put in a URL, and
Mojang's answer must be a 32-hex id and the same name (case aside) or it is
dropped; (b) the three hosts are fixed (`api.mojang.com`,
`sessionserver.mojang.com`, `textures.minecraft.net`), each request is a GET
with the launcher's User-Agent, 8 s, no redirect followed and a body read to a
cap (4 KiB, 32 KiB, 256 KiB); (c) the skin address from the textures property
is held by `skinHash` to the exact host `textures.minecraft.net`, no port,
credentials or query, a lower-case hex `/texture/<hash>` path, and the request
is made to `https://textures.minecraft.net/texture/<hash>` built from the hash
alone, whatever scheme or text Mojang wrote; (d) the skin must sniff as PNG
and be 64x64 or 64x32 by `png.DecodeConfig` before its pixels are decoded, and
only a re-encoded 64x64 face is kept; (e) the cache is `mojang/` in the app
data dir (`lookup.json` and `<uuid>.png`, owner-only, one profile at a time),
used for 24 hours, and removed for a name Mojang does not know; (f) the page
reaches the face only at `/mojang-face/<32 hex>.png` through
`FaceMiddleware`, GET and HEAD, one name shape, read through an `os.Root`,
re-sniffed as PNG, `nosniff`, so the CSP stays `img-src 'self'`; (g) no error
reaches the page for an unreachable Mojang, no request's address (which holds
the name) is logged, and the log carries the status alone; (h) `CopyPlayerUUID`
takes no argument and copies the UUID Go found. No token, cookie or account
file of Prism's is involved (S1.1).
Verify: `TestMojangProfileFindsTheUUIDAndCutsTheFace`,
`TestMojangProfileRefusesAnInvalidNameWithoutAsking`,
`TestMojangProfileNotFoundOn404And204AndForgets`, `TestMojangProfileUnknownWhenOffline`,
`TestMojangProfileUsesTheCacheForADayThenKeepsItOffline`,
`TestMojangProfileForADifferentNameReplacesTheCache`,
`TestMojangProfileWithoutAFaceStaysFoundWithNoFaceSrc`,
`TestMojangLookupRefusesAnAnswerForAnotherNameOrABadID`, `TestMojangFollowsNoRedirect`,
`TestMojangBodiesAreBounded`, `TestSkinHashAcceptsOnlyTexturesMinecraftNet`,
`TestFaceFromSkinHatAndLegacyRules`, `TestMojangFaceMiddlewareServesOnlyTheCachedFace`,
`TestMojangCopyUUIDHandsOverTheLatestFoundProfile`,
`TestGetPlayerProfileRefusesAnInvalidNameWithAStatusAndNoError`,
`TestCopyPlayerUUIDRefusesWithoutAFoundProfileAndUsesTheClipboard`.
Probe: a name of `../x` or `a?b=c`; a lookup answering another name or a short
id; a session profile whose skin is on `evil.example`, on
`textures.minecraft.net.evil.example` or at `/texture/../x`; a skin that is a
GIF, 300 KiB or 4000x4000; any of the three hosts answering with a redirect;
`/mojang-face/../lookup.json`.

**S4.9 The update check reads one tag from a fixed address and sends nothing.**
Holds when: (a) `GetUpdate` takes no argument and `CheckUpdate` asks only
`https://launcher.kapital.click/version.json`, a constant (`services.DownloadPage`),
with no query, no header but the User-Agent, and nothing about the player, the
machine or the build; (b) the request is a GET of 8 s, follows no redirect,
counts only a 200 and decodes at most 4 KiB; (c) the one value used is a string
that must match the release tag pattern (`releaseTag`, the site's own `TAG`),
or nothing is shown; (d) it is made at most once a start (`updateCheck`'s
`sync.Once`) and never by a dev build; (e) the popup opens only
`services.DownloadPage`, through `OpenExternal`'s checks (ADR-9 amendment);
the launcher's own update is S4.13's.
Verify: `TestCheckUpdateComparesTheSitesTagWithTheBuild`,
`TestCheckUpdateShowsNothingForAnAnswerThatIsNotAVersion`,
`TestCheckUpdateAsksNothingForADevBuild`, `TestGetUpdateAsksTheSiteOncePerStart`.
Probe: the file answering a redirect, a 404, HTML, `{"version":"v1.0.0-rc.1"}`
or 1 MiB.

**S4.10 The Distant Horizons terrain comes only from the manifest's host, is checked part by part, and lands only in that server's level folders.**
Holds when: (a) `pack.dhSnapshot` is https on an allowlisted host, ends in
`/latest.json` and has no query, fragment, `..` or `//` (`checkDHSnapshotURL`),
and the schema's pattern agrees; (b) the pointer and the index are decoded
strictly (unknown fields and trailing data refused) under 4 KiB and 4 MiB, and
every address after them is relative, resolved against the one before, on the
same scheme and host, with no query (`dhResolve`); no redirect is followed and
plain http is refused; (c) the server folder, each level folder and each hash
hold to a fixed shape, level folders are unique, parts are at most 64 MiB, sum
to their level and the snapshot to at most 64 GiB; (d) a part counts only when
its bytes match its hash and size, a level is placed only when its whole file
matches the index's hash, and a mismatch removes the file; (e) every write goes
through an `os.Root` on the instance folder, to the staging folder and the
level folders only, and placing removes that database's SQLite side files
first; (f) it runs only on the player's click, one at a time, is refused while
the game runs (checked again before placing), under a preview, for a newer
Distant Horizons than the instance's, without the disk space, and over existing
terrain without the player's confirmation (ADR-2 sixteenth amendment); (g)
every request has a timeout (15 s for the small files, a 30 s stall for a part)
and nothing is sent but the GET.
Verify: `TestParseDHIndexRefuses`, `TestParseDHPointer`,
`TestDHAddressesStayOnTheSnapshotsHost`, `TestManifestHoldsTheSnapshotAddress`,
`dhsnapshot_download_test.go`, `app_terrain_test.go`.
Probe: a pointer naming `https://evil.example/index.json` or `../index.json`;
an index with `partsBase` `https://evil.example/`, a server folder `..` or
`CON`, a level folder `a/b`, a part answering a redirect, 1 byte too many or the
wrong bytes; a download started with the game's log written a second ago.

**S4.11 Tailscale is installed only on approval, from Tailscale's package server, and only if it verifies.**
Holds when: (a) `TailscaleInstaller.Latest` reads `pkgs.tailscale.com/stable/?mode=json`
(15 s, a capped body), takes this OS's package, and refuses a version off its
pattern, a file name that is not a plain `.msi` or `.pkg` name carrying that
version, or a size over 300 MB; (b) every request stays on that scheme and
host, redirects included; (c) `InstallTailscale` takes no argument and reads
the release again itself, and the popup's Download is the approval; (d) the
download is checked for its size and the published SHA-256 while it streams,
with a 60 s stall limit, and removed on any failure; (e) on macOS
`pkgutil --check-signature` must report a certificate issued by Apple and
Tailscale's `Developer ID Installer: Tailscale Inc. (W5364U7YZB)` before the
package is opened; (f) the installer is the OS's own (`msiexec /passive`,
`open -W`), so the password or administrator prompt is the OS's; one install
runs at a time. (g) Sign-in runs `tailscale login` and opens only a whole
word of its output that is `https://login.tailscale.com/a/<key>` with a plain
key and no user info, query or fragment, the first it prints; the
address is never logged, and the run ends after 10 minutes. (h) Only
`BackendState`, `Version` and each peer's `TailscaleIPs` are read from
`tailscale status --json` (4 MiB cap); the addresses are compared with the
resolved Tailscale address of each chapter (2 s a lookup) for
`TailscaleInfo.connected` and dropped with the look, never kept or logged, and
names, users and keys are not read. (i) Under a Tailscale preview no CLI runs,
nothing is downloaded, no page opens and a switch is refused unsaved.
Verify: `TestTailscaleLatestPicksThisOSsInstaller`,
`TestTailscaleLatestRefusesAnOddIndex`, `TestTailscaleInstallVerifiesThenRuns`,
`TestTailscaleInstallRefusesAMismatch`, `TestOpenLoginURLOpensOnlyTailscalesPage`,
`TestTailscaleDetectReadsTheBackendState`, `TestDetectHandsOverThePeersOnlyWhileRunning`,
`TestTailscaleConnectedComparesTheResolvedAddress`, `TestTailscalePreviewsAnswerForTheCLI`.
Probe: an index naming `../x.pkg` or a file on another host; a `.sha256` that
does not match; a login line naming `https://login.tailscale.com.evil.example/a/x`
or `https://user@login.tailscale.com/a/x`.

**S4.12 What's new reads the app's own highlights and one fixed changelog, and sends nothing.**
Holds when: (a) the highlights are built into the app and `ParseWhatsNew`
refuses the file whole on an unknown key, a tag that is not a release's, a
version listed twice, no highlights or more than six, or copy that is empty,
too long or has an em dash; (b) `GetWhatsNewChangelog` takes no argument and
asks only `https://launcher.kapital.click/changelog.json`, a constant
(`services.DownloadPage`), with no query and no header but the User-Agent, only
when the player opens the list, and keeps a read that worked for the run; (c)
the request is a GET of 8 s, follows no redirect, counts only a 200 and decodes
at most 256 KiB, and a release with a bad tag or date is dropped alone, a
section other than Features, Fixes and Other changes is dropped, and a line is
cut to 300 characters; (d) every value is rendered by React as text, never as
HTML; (e) `seenVersion` is written only by Go (`MarkWhatsNewSeen`, and
`GetWhatsNew` when nothing is new), never from a dev build or a preview, and
`SaveSettings` keeps the stored one.
Verify: `TestParseWhatsNewRefusesTheFileWhole`, `TestFetchChangelogFailuresAreReasons`,
`TestFetchChangelogKeepsTheReleasesSinceTheSeenOne`,
`TestWhatsNewChangelogIsReadOnceFromTheSeenVersion`,
`TestSaveSettingsKeepsTheSeenVersion`.
Probe: the file answering a redirect, a 404, HTML, 1 MiB, or a line holding
`<img src=x onerror=alert(1)>`.

**S4.13 The launcher installs only a build its own key signed, from its own releases, and swaps it in whole or not at all.**
Holds when: (a) the tag is the one `GetUpdate` read from the site, held to the
release pattern with its `v`, and the files come only from
`https://github.com/kapital-mc/Kapital-Launcher/releases/download/<tag>/`, a
constant, with redirects only to `prismDownloadHosts`; (b) `checksums.txt.sig`
verifies against a key in `UpdatePublicKeys`, whose private half is the
`release` environment's `UPDATE_SIGNING_KEY` alone, and a build with no key
offers the site only; (c) the asset's SHA-256 equals its signed line, the
download is held to 200 MiB, ends on a 60 s stall, and anything that fails a
check is removed with its staging folder; (d) on macOS the unpacked bundle
passes `codesign --verify --deep --strict` for the launcher's identifier, and
a translocated copy or a folder the player cannot write offers the site
instead; (e) the swap is two renames in the target's own folder, the old copy
put back when the second fails, and nothing of the running copy changes before
Restart; (f) the new copy is started after the window has closed, with an
argument array and no arguments, and removes the old one at its start; (g) a
build the launcher wrote carries no quarantine flag or Mark of the Web, so the
signature is the only gate: never skip it; (h) a download staged by an earlier
start is offered again only for a tag newer than this build, after the kept
`checksums.txt.sig` verifies again and the replacement passes its check again
(its SHA-256 on Windows, `codesign` on macOS), its record naming a path inside
its own folder; anything else is removed. A Windows Authenticode pin waits on
SignPath (issue 179).
Verify: `TestUpdateDownloadsStagesAndSwapsIn`, `TestUpdateRefusesWhatTheKeyDidNotSign`,
`TestUpdateWithoutAKeyOffersTheSiteOnly`, `TestUpdateRefusesATagThatIsNotARelease`,
`TestUpdateRefusesAnotherHost`, `TestUpdateApplyRollsBackWhenThePlacementFails`,
`TestUpdateSwapsARunningExe` (Windows), `TestMacSelfUpdateSwapsTheBundle` (macOS
workflow), `TestRestartToUpdateWaitsForDownloads`,
`TestUpdateResumeKeepsADownloadAcrossAQuit`, `TestUpdateResumeRefusesAStagedDownload`.
Probe: a release whose build changed after signing; a signature by another
key; a redirect to another host; an asset of 1 GiB; a tag of `v1.0.0/../x`; a
staged build edited between two starts; a `staged.json` naming `../`.

## S5. WebView

**S5.1 A Content-Security-Policy ships in every build.**
Holds when: `frontend/index.html` and `frontend/splash.html` (the loading card's
page, S3.8) each carry the meta tag with `script-src 'self'`,
`frame-src 'none'`, `object-src 'none'`, and `vite.config.ts` strips it in
dev only. The one change a build makes is `index.html`'s `frame-src` (issue
161, S5.4): the `mapFrameSrc` plugin writes into it exactly the origins of the
chapters' `map` addresses in `data/launcher.json` (`scheme://host:port`, the
shape `checkMapURL` enforces, a manifest that breaks it fails the build), and
leaves `'none'` when there is none. `splash.html` frames nothing and keeps
`'none'`.
Verify: read the files; `grep -c Content-Security-Policy frontend/dist/index.html`
and the same for `splash.html` after a build are 1; `pnpm check-csp` (part of
the suite) reads the built output back and fails unless `index.html`'s
`frame-src` is the manifest's map origins and nothing wider, no other
directive carries an `http` source or a `*`, and `splash.html` says `'none'`.

**S5.2 No raw HTML sinks.**
Verify: `grep -rn 'dangerouslySetInnerHTML\|innerHTML' frontend/src` is empty.

**S5.3 Release builds have no inspector.** Wails' `Debug.OpenInspectorOnStartup`
is unset and `wails build` does not pass `-devtools`.

**S5.4 A framed map can show a page and do nothing else.**
The map page (issue 161) frames a chapter's BlueMap, a web page on the
server's own playit tunnel over plain http, inside the app's page. What is
allowed in is exactly one origin per map the bundled manifest names: the
policy's `frame-src` (S5.1), and `CheckChapterMap`'s check that the address
answers at all (S2.2 holds the address to the tunnel rule; the check follows no
redirect, reads at most 4 KiB, keeps and logs nothing of the body, and the
frame is shown only when something answered). What it can do once there:
- It cannot call a binding. Wails v2.16's `processMessage`
  (`internal/frontend/desktop/windows/frontend.go`) accepts a message only when
  both the top document's origin and the sending frame's origin are the app's
  own (`validBindingOrigin`); `BindingsAllowedOrigins` is unset in `main.go` and
  stays so. A page in a frame is on another origin, so its messages are dropped.
- It cannot take the launcher over. The `<iframe>` is sandboxed to
  `allow-scripts allow-same-origin` (BlueMap needs scripts and its own
  origin's storage): no top navigation, no popups, no forms, no pointer lock,
  and `referrerpolicy="no-referrer"`. Its origin is not the app's, so
  `allow-same-origin` gives it its own origin's storage and nothing of the app's.
- It is not trusted with anything: the address is the manifest's, never one the
  bridge sends (`CheckChapterMap` takes a chapter id), and "Open in browser"
  goes through `OpenExternal` and S3.4.
Verify: `TestCheckChapterMapAsksOnlyAboutTheManifestsAddress`,
`TestCheckMapAsksOnlyAboutAManifestShapedAddress`,
`TestProbeMapDoesNotFollowARedirect`, `TestProbeMapDropsTheBodyAfterAFewKiB`,
`pnpm check-csp`, `MapPanel.test.tsx` ("frames it sandboxed to scripts and its
own storage, with no referrer"); `grep -n BindingsAllowedOrigins main.go` is
empty.
Probe: a manifest whose map is `http://evil.example:80` or
`javascript:alert(1)` is refused whole; a map page that sends
`window.parent.postMessage` or calls `window.chrome.webview.postMessage` is
ignored by Wails.
`[verify]` on macOS (WKWebView): that Wails there gives the same guarantee for a
message from a frame (`internal/frontend/desktop/darwin/frontend.go` checks the
message's own source against the same validator, not the top document's too, so
the sender frame is what holds it), and that an http frame loads inside the
app's page (`wails://wails`) at all, since WKWebView may block it as mixed
content. The Windows side is the author's to open on the PC, in both modes.

## S6. The server ping

**S6.1 Only the manifest's addresses are pinged.**
Holds when: `services.Ping` is reached only through `StatusService.Check`,
which takes a `models.Chapter` from the validated manifest and the address
`services.ServerAddress` resolves for it (the player's saved label, looked up
in the chapter's own list, else its first address; issue 151); the frontend
passes a chapter id, never an address. An address without a port may be
redirected by that host's own `_minecraft._tcp` SRV record, and only to a
target that passes `ParseServerAddress`; anything else falls back to the
manifest's host (`TestResolveTargetFallsBackToTheHostOn25565`).
Verify: `grep -rn 'Ping(' --include=*.go . | grep -v _test`.

**S6.2 A response can change the status line and nothing else.**
Holds when: the packet length is bounded (`pingMaxResponse`), the body is
parsed as JSON into a fixed struct, and the description is flattened to text
with formatting codes stripped. Nothing from the response reaches a file, a
URL or a command.
Verify: `TestReadPacketBoundsTheLength`, `TestComponentText`.
Probe: a server that answers with a 100 MB length prefix, or never answers.

**S6.3 The ping sends nothing a server can act on.** A handshake with
protocol `-1` and an empty status request, then the connection closes.

## S7. Logs

**S7.1 The log carries no credential** and is written owner-only.
**S7.2 The share path redacts** home directory, username, server addresses and
IPv4 addresses. Verify: `TestRedactRemovesWhatIdentifiesTheUser`.
**S7.3 The copy is the redacted tail and nothing else.** `CopyRedactedLog`
(#84) reads the current log read-only, the last 256 KiB from a whole line,
drops a line still being written, masks the home path, OS user name, profile
name and every manifest server address, and writes only to the clipboard
(through Wails' `ClipboardSetText`, which on macOS pipes it to `pbcopy`).
It takes no argument from the frontend.
Verify: `TestRedactedLogTailRedacts`, `TestCopyRedactedLogPutsTheMaskedTailOnTheClipboard`.
**S7.4 The run report shows the game's log redacted, and keeps none of it.**
`GameTracker.Report` (`GetRunReport`, the card's push; ADR-2, sixth amendment)
is the one place a line of the game's `latest.log` leaves the file: the last
16 KiB, from a whole line, of the run's own log, read when the player opens the
report or when a run ends `crashed` or `failed` with the card up, never while
it runs. Holds when: (a) the tail goes through `NewRedactor` with the home
path, OS user, profile name and every manifest server address, and the report
is refused when no redactor can be built; (b) the player's in-game name,
learned from the log's own `Setting user:` line or `--username` argument (the
tail, else the head up to 8 MiB), is masked as a whole word, even with an empty
profile name; (c) IPv4 addresses, UUIDs and the values after `--accessToken`,
`--uuid`, `--username` and the like are masked; (d) the crash report is its
file name, never a path, and the file is not opened; (e) a run with no game log
of its own, or one the player stopped, shows none of a log; (f) nothing read is
stored on the tracker, written to disk or passed to `slog` (the log lines
record counts and phases only); (g) the view renders it as text, never as
HTML (S5.2), and the card's state is a JSON literal (`json.Marshal` escapes
`<`, `>`, `&`, U+2028 and U+2029), so a mod's log line cannot become script.
Verify: `TestReportMasksWhatIdentifiesThePlayerAndLearnsTheirInGameName`,
`TestReportBoundsTheLogToItsTailAndStillMasksANameOnlyTheHeadGives`,
`TestReportOfAStartThatFailedBeforeTheGameHasNoLogOrCrashReport`,
`TestReportRefusesWhatItCannotRedactOrNeverRan`,
`TestRedactMasksALaunchArgumentListsIdentityAndCredential`.
Probe: a log whose first line is a loader's argument list, and a chat line with
the player's name, in a log over 16 KiB.
**S7.5 The logs page shows a file redacted, and keeps none of it.**
`ReadRunLog` (issue 155) is the second place a line of the game's log leaves
its file, and the first for an earlier run's log, a dated `.log.gz` and a crash
report. Holds when: (a) every chunk goes through `NewRedactor` as S7.4's does
(home path, OS user, profile name, every manifest server address, IPv4
addresses, UUIDs, launch-argument values) with the in-game name added, learned
from the chunk, else the file's head up to 8 MiB, else `latest.log`'s head, and
a read is refused when there is no redactor; (b) a chunk starts and ends on a
line, so a value is not cut in two, and `latest.log`, which the game is writing,
drops a half-written last line; (c) the text is returned for the call and held by
the page alone, which empties its store when it closes, and no line of it, or of
a name learned from it, goes to `slog` (the log line is the chapter, the kind and
the number of lines); (d) the view renders it as text, never as HTML (S5.2);
(e) Copy puts on the clipboard the masked text shown, through Wails' runtime
`ClipboardSetText`, which takes no path and reads nothing.
Verify: `TestAReadMasksWhatIdentifiesThePlayer`,
`TestACrashReportsPlayerNameIsLearnedFromTheLatestLog`,
`TestTheLiveLogsHalfWrittenLastLineIsLeftOut`,
`TestRunLogsListAndReadAnInstalledChaptersFilesMasked`.
Probe: a name that appears only in the head of a log over 256 KiB, read from the
chunk before the end; a crash report from a player whose log is gone.

## S8. CI and supply chain

**S8.1 Every workflow declares top-level `permissions:`**, `contents: read` or
less.
**S8.2 Actions are pinned by commit SHA** with the version as a trailing comment.
**S8.3 Dependabot covers** gomod, npm (both projects) and github-actions.
**S8.4 A vulnerability scanner runs in CI**: `govulncheck` on both backend jobs.
**S8.5 Event text never reaches a shell through `${{ }}`.** `pr-copy.yml`,
`pr-labelled.yml` and `issue-priority.yml` read titles, bodies and labels
from `env`.
**S8.6 CodeQL and Scorecard run**, vendored verbatim from Konnekt.
`codeql.yml` scans actions, go, javascript-typescript and python on every pull
request to `main`, every push to it and weekly; `scorecard.yml` runs on every
push to `main`, on a branch protection change and weekly, and publishes its
score. Both upload to code scanning, so results sit under Security. The default
setup stays off so the two do not clash. `scorecard.yml` declares `read-all`
at the top, which S8.1 reads as read-only, and widens on its one job.
Verify: Security, Code scanning on the repository lists both tools.
**S8.7 The update signing key is read by the release job alone.**
`UPDATE_SIGNING_KEY` is a secret of the `release` environment, which only
`build.yml`'s release job names, and `scripts/update-sign` fails the release
when it is missing or its public half is not built into the launcher.

## Open backlog

- S4.11: Windows checks Tailscale's MSI by its published digest only; pin
  Tailscale's Authenticode signer (`WinVerifyTrust` plus the signer's name)
  as Prism's is on macOS.

- S2.3, S4.2 to S4.4: not built yet; the items are written so the code meets
  them when it is.
- S5.3: verify the inspector setting against the first `wails build` output.
- S5.4: verify on macOS that a framed map cannot call a binding and that an
  http frame loads in the app's page there.
