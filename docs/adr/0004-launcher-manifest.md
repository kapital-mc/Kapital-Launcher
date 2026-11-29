# ADR-0004: Where launcher metadata comes from

**Status:** accepted, 2026-09-28. The shape is built; the endpoint is not
(Roadmap, milestone 5).

## Context

The chapter list, blurbs, pack facts, server address, changelog and wiki
teasers need a source. The handoff (§3, ADR-4) recommended a `launcher.json`
the Kapitel Kapital Astro site publishes at build time, so there is one source
of truth and the wiki's own text is reused.

## Decision

- **The shape is decided now**, in `design/launcher.schema.json`, versioned
  (`version: 1`). `data/launcher.json` is the copy built into the app and
  validated at startup; it is what the app shows today and the offline
  fallback later.
- **The site publishes the same shape** at a fixed path once milestone 5
  arrives. The app fetches it over https from `kapitel-kapital.pages.dev`
  only, with a unique User-Agent, a timeout and a size bound, parses it with
  the same `ParseManifest`, and falls back to the bundled copy on any failure.
- **A manifest names things and never runs them.** No field for a command, an
  argument or a path, and `DisallowUnknownFields` on parse, so a field this
  build does not know is refused rather than ignored.
- Screenshots are bundled today; by URL from the site later, at which point
  the CSP's `img-src` grows by that one host.

## Consequences

- The site gains a build step that emits the manifest from the wiki's
  taxonomy and world pages; the blurbs there are lore, the launcher's are
  gameplay, so the site's emitter needs a place for the second kind (a
  `launcher:` block in each world's frontmatter, say). That is a wiki change
  and is not made from this repo.
- Signing the manifest is optional and deferred: the transport is https to
  the author's own host, and the manifest cannot express anything executable.

## Amendment, 2026-10-04: a server names every address

Frangfurd's server answers at two addresses, and the game's own server list
carries both, so the manifest's one `server.address` could not say which a
player uses (issue 151). The shape, still `version: 1` because the one shipped
copy is the bundled file:

- `server.address` is replaced by **`server.addresses`**, a list of
  `{ label, address }`, at least one, the **first the default**. Replacing,
  not adding beside, keeps one source of truth: a chapter with one address is
  a list of one, and the wiki's emitter writes the same list whatever the
  count. An older `address` field is refused like any field this build does
  not know (`DisallowUnknownFields`).
- Every address is held to the one `host[:port]` rule (`ParseServerAddress`) in
  the schema and in `services.ValidateManifest`, in any position; a label is 1
  to 24 letters, digits, spaces, dots and hyphens, and unique within the
  chapter (case-insensitively). A manifest with a bad one is refused whole.
- The player's choice is not in the manifest. It is a **label** saved per
  chapter in the app's settings (`serverChoices`), checked against that
  chapter's own list on save, and resolved by `services.ServerAddress`: the
  chosen label's address, else the first when the choice is missing or no
  longer listed. The ping, its ticker and Play's `--server` all use it, and
  `LaunchArgs` still validates what reaches Prism. A manifest still names
  things and runs nothing.

## Amendment, 2026-10-04: joining is the player's switch, not the manifest's

The manifest's `server.joinOnLaunch` said whether Play joined a chapter's
server, which made Lichdenstein's button read "Join Lichdenstein" for every
player whether or not they wanted to be dropped into a server (issue 163). It
is **retired**, not kept as a default:

- `joinOnLaunch` is removed from `models.Server`, the schema (the property and
  its `required` entry), the bundled `data/launcher.json` and the TypeScript
  types. A manifest that still carries it is refused whole like any field this
  build does not know (`DisallowUnknownFields`), so the wiki's emitter must not
  write it. Keeping it as the default for a player who never set the switch
  would have let a manifest decide that a game starts by connecting to a
  server, which is the one thing a manifest should not decide.
- Whether Play joins is **the player's switch**, saved per chapter in the app's
  settings as `joinServers`: the ids of the chapters whose server is joined.
  Off for every chapter until turned on. The ids are checked against the
  manifest on save (`ValidateJoinServers`: a chapter that has a server, never
  an address) and pruned on read like `serverChoices`.
- The switch lives with the address choice, on each chapter's own settings
  page, which gains a Server section for a chapter with a server; the app's
  Settings screen loses its Server section. The address joined is still the one
  `services.ServerAddress` resolves, and `LaunchArgs` still validates what
  reaches Prism's `--server`.
- Play reads "Join <chapter>" only while the switch is on, and "Play <chapter>"
  otherwise. Frangfurd and Luxemburg are no different from Lichdenstein now.

## Amendment, 2026-10-04: a chapter may name its web map

A chapter's BlueMap web map opens from the hero, in a page of the launcher or in
the system browser (issue 161). The shape, still `version: 1`:

- **`map`** is an optional URL per chapter. Frangfurd's is
  `http://spiral-reminders.tun.ply.gg:1111`; Luxemburg and Lichdenstein have
  none yet. A chapter without one opens the map page anyway, which says "Map
  could not be reached". It is in the schema, `models.Chapter.Map` and
  `services.ValidateManifest` together, and in the frontend's `Chapter` type.
- **It is the one manifest URL that may be http.** A playit tunnel serves
  BlueMap without TLS, so the https-on-the-allowlist rule cannot hold for it.
  The exception is bounded to what the tunnel needs and no more: scheme `http`
  or `https`, a host of labels under `tun.ply.gg`, an explicit port from 1 to
  65535, lowercase, and nothing after the port but an optional slash. User info,
  a query, a fragment, a path, a bare `tun.ply.gg`, an IP address and every
  other host are refused, and the manifest with them (`checkMapURL`). The
  exception reaches no other field: `wiki.baseUrl`, `pack.packwiz` and
  `pack.mrpack` stay https on `AllowedManifestHosts`. A map that is not an
  address is not a map: `"map": ""` is refused, and a field left out or `null`
  is none.
- **What the app does with it** is three things and no more. It asks Go whether
  the address answers (`CheckChapterMap`, one bounded GET, no redirect
  followed, nothing kept), because an iframe cannot tell a server that is down.
  It frames the address in a sandboxed `<iframe>`, only when it answered, and
  only because the build wrote exactly that origin into `index.html`'s
  `frame-src` (`vite.config.ts`, held by `pnpm check-csp`). And it hands it to
  the system browser through `OpenExternal`. The framed page cannot call the
  backend: Wails accepts a binding message only from the app's own origin, for
  the top document and the sending frame alike (SECURITY_CHECKLIST S5.4).
- The settings choose where it opens (`mapIn`: "In the launcher", the default,
  or "In the browser"), saved with the other settings and checked in Go.

## Amendment, 2026-10-04: the changelog comes from the pack, the manifest's is the fallback

Changelog entries typed into `data/launcher.json` would ship with a launcher
release, and all three chapters' were empty (issue 164). A chapter's changelog
is now a file its pack's host serves beside `pack.toml`
(`<chapter>/changelog.json`, docs/PACKS.md), read by the launcher from the pack
source it already trusts for that chapter, under that source's URL rule, with
`pack.toml`'s timeout and a size bound, and validated strictly
(`services.ParseChangelog`): a file that deviates is refused whole.

The manifest's `changelog` stays, in the schema and the Go and TypeScript
shapes, as the **fallback**: it is what the panel shows for a chapter whose
pack publishes no changelog (a 404) or whose file could not be read. It is
still data a manifest names and never runs: one summary per version, shown as
plain text.

## Amendment, 2026-10-18: an address may be a Tailscale one

An entry of `server.addresses` may carry **`tailscale: true`**: an address
reached only from a machine in the server's tailnet (ADR-14). At most one per
server, never the first, so a chapter's default stays one every player can
reach; the schema and `services.ValidateManifest` both hold it, and a second
or a first one refuses the manifest whole. It is a flag and runs nothing: the
address is held to the same `host[:port]` rule as every other. Whether it is
offered is the player's switch (`tailscaleServers` in settings), never the
manifest's.

## Amendment, 2026-10-19: a Tailscale address may carry its share link

The Tailscale address may carry **`invite`**: the server's Tailscale share
link, which Connect opens in the browser for a player whose Tailscale does
not reach the server yet (ADR-14 amendment 2026-10-19). Only on the Tailscale
address, and only the whole of
`https://login.tailscale.com/admin/invite/<8 to 64 letters or digits>`; the
schema and `services.ValidateManifest` both hold it, and anything else
refuses the manifest whole. It is a page to open, like the wiki's, and runs
nothing.

Retired 2026-11-28 (ADR-14 amendment of that day): the link was public and
let anyone onto the server's machine. A manifest with `invite` is now refused
like any unknown field.

## Amendment, 2026-11-10: the version and mod count come from the pack

A pack is released several times a week and a launcher far less often, so a
`pack.version` or `pack.mods` that had to match the pack meant a launcher
release per pack release. Both now come from the pack the chapter syncs from,
for every chapter, installed or not: the version from `pack.toml`, the mod
count from the `index.toml` it names (each entry directly under `mods/`),
fetched only when its hash is new in this run and refused unless it matches.
The manifest's two fields stay, in the schema and the Go and TypeScript shapes,
as the **fallback** for a source that cannot be read, like the changelog's.
`pack.minecraft` and `pack.loader` are unchanged: Install still refuses a pack
that disagrees with them.

## Amendment, 2026-11-28: a Tailscale address may name its former addresses

`former` on the Tailscale address lists up to four addresses it had before,
each `host[:port]` like any address, none twice and none an address the server
still lists. It is only allowed on the Tailscale address. The launcher uses it
for one thing: the in-game server list drops an entry with a former address
(ADR-14 amendment of the same day), so moving the address to `kapital.click`
(issue 385) does not leave players a stale entry. It names entries to remove
from a list the launcher already edits and runs nothing. A former address can
leave the manifest once no build that wrote it is in use.
