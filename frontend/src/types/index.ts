/**
 * The app's data shapes. They are Go structs in backend/models/, and Wails
 * generates classes for them in wailsjs/go/models.ts; those classes carry
 * constructor helpers a plain JSON literal cannot satisfy, so src/ types
 * against these interfaces instead. Keep them field-for-field with the Go
 * structs: `pnpm typecheck` fails where a bound call disagrees.
 */

// A launched game, its run and its logs, and an instance's storage, live in files of their own;
// every type is still imported from here.
export * from './game'
export * from './storage'
export * from './contraptions'

export type ChapterState = 'released' | 'development' | 'planned'
export type Theme = 'dark' | 'light' | 'system'

export interface Manifest {
  $schema?: string
  version: number
  wiki: { baseUrl: string }
  chapters: Chapter[]
}

export interface Chapter {
  id: string
  number: string
  name: string
  era: string
  kind: string
  blurb: string
  state: ChapterState | string
  instance: { id: string }
  pack: Pack
  server?: Server | null
  wiki: WikiTeaser
  changelog: ChangelogEntry[]
  /** The chapter's BlueMap web map (issue 161): http or https on a playit tunnel, with a port. Absent when it has none. */
  map?: string
  /** Whether the chapter has a Contraptions page: its Tool Gun saves and Create schematics. */
  contraptions?: boolean
}

/** What one reachability check of a chapter's map found (issue 161). */
export interface MapStatus {
  /** The manifest's map address, or "" when the chapter has none. */
  url: string
  /** Whether any HTTP response came back. */
  reachable: boolean
  /** Why not, in a few words: "no map", "timed out" or "no answer". */
  reason: string
}

/** How a profile name fared against Mojang's public lookup (ADR-13, issue 193). */
export type PlayerStatus = 'found' | 'not_found' | 'unknown' | 'invalid'

/** What Mojang's public profile endpoints say about the profile name; Go's models.PlayerProfile. */
export interface PlayerProfile {
  /** Mojang's own spelling of the name, "" unless found. */
  name: string
  /** The profile id with dashes, "" unless found. */
  uuid: string
  /** The launcher's own /mojang-face/ path for the face, "" when there is none. */
  faceSrc: string
  status: PlayerStatus
}

/** One way to reach a chapter's server, under the label settings offers (issue 151). */
export interface ServerAddress {
  label: string
  address: string
  /** Reached only through Tailscale: offered once the chapter's Tailscale switch is on. */
  tailscale?: boolean
  /** The Tailscale address's earlier addresses, which the in-game server list drops. */
  former?: string[]
}

export interface Server {
  /** Every address, the first being the default; the player picks a label in the chapter's settings. */
  addresses: ServerAddress[]
  software: string
}

/** The result of one Server List Ping, keyed by chapter. */
export interface ServerStatus {
  chapterId: string
  checked: boolean
  online: boolean
  players: number
  max: number
  version: string
  /** What runs the server as its response shows it ("Paper", "NeoForge"); "" when it does not say. */
  software: string
  motd: string
  latencyMs: number
  checkedAt: string
}

export interface Pack {
  type: 'modpack' | 'client-visuals' | string
  loader: string
  minecraft: string
  mods?: number | null
  memoryGb?: number | null
  memoryMinGb?: number | null
  /** A JVM preset the launcher owns, e.g. 'zgc'; never raw arguments. */
  jvm?: string | null
  version?: string | null
  packwiz?: string | null
  /** Earlier addresses of the same pack, which Play moves an instance away from (issue 433). */
  formerPackwiz?: string[] | null
  mrpack?: string | null
  /** Mods a player may switch off from the chapter's settings as a quick choice (issue 156). */
  toggles?: ModToggle[] | null
  /** Packs a player may add to the chapter's instance, each off until they turn it on (ADR-2, twenty-second amendment). */
  addons?: PackAddon[] | null
  /** The https address of the server's Distant Horizons terrain snapshot (issue 136). */
  dhSnapshot?: string | null
  /** The chapter's world as a zip the settings offer as a download into saves (issue 387). */
  world?: WorldDownload | null
}

/** A published world zip, with the size and hash its download must match. */
export interface WorldDownload {
  url: string
  sha256: string
  bytes: number
}

/**
 * A mod the manifest offers as a quick switch: a name to show and the start of its jar's
 * file name, the part before the version, so it keeps matching when the pack updates the mod.
 */
export interface ModToggle {
  name: string
  jarPrefix: string
  /** The jarPrefix of another toggle this mod needs to load; off with it, and locked while it is. */
  requires?: string | null
}

/** One page of the wiki, from its lore export (#58); eras are chapter names. */
export interface WikiPage {
  title: string
  line: string
  url: string
  eras: string[]
  /** The page's id in the export, which a screenshot's subject names (#141). */
  id: string
  /** The ids of the listed pages the wiki relates to this one, both ways. */
  related: string[]
  /** The wiki's page type ("character") and category ("settlement"); "" when it has none. */
  type: string
  category: string
  /** The page's settled facts in the wiki's order, plain text, at most eight. */
  facts: WikiFact[]
}

/** One row of a wiki page's facts: "Founded", "2566". */
export interface WikiFact {
  label: string
  value: string
}

/** One of the wiki's pictures, a screenshot or a page's, cached and served by Go at `src` (issue 172). */
export interface WikiShot {
  era: string
  src: string
  /** The id of the page the picture shows, '' when none. */
  subject: string
}

/** A chapter's title-screen panorama (issue 195): the faces Go cached, served at these paths. */
export interface Panorama {
  chapterId: string
  /** Six paths in the game's order: front, right, back, left, top, bottom. */
  faces: string[]
}

/** What the settings screen needs to estimate the room the wiki pictures take (issue 172). */
export interface WikiArtStats {
  /** The mean size of the pictures in the cache, about 100 KB while it holds none. */
  avgBytes: number
  /** How many pictures each chapter can draw from, by era id (the chapter's name). */
  pools: Record<string, number>
}

export interface WikiTeaser {
  title: string
  line: string
  path: string
}

export interface ChangelogEntry {
  version: string
  summary: string
}

export interface EngineInfo {
  found: boolean
  executable: string
  version: string
  root: string
  source: string
}

/**
 * Which chapters' Prism instances exist. A chapter missing from `present` is
 * unknown (the root could not be worked out), not absent.
 */
export interface InstanceReport {
  root: string
  dir: string
  present: Record<string, boolean>
  /** The pack URL each launcher-made instance syncs from (#41). */
  packUrl: Record<string, string>
  /** What each present instance takes on disk, in bytes (#57). */
  sizeBytes: Record<string, number>
}

/**
 * What the launcher knows about a newer build of itself, from one look at the
 * download site's version.json a start (ADR-9 amendment). The popup shows only
 * when `available`.
 */
export interface UpdateInfo {
  current: string
  /** The tag the download site offers; "" when it was not read. */
  latest: string
  available: boolean
  /** The download site, which the popup opens. */
  page: string
  /** Why nothing was compared: "dev build", "no answer", "timed out" or "not a version". */
  reason: string
  /** Whether this copy can download the update and restart into it (ADR-6 amendment). */
  installable: boolean
  /** Why it cannot, in a sentence for the player; the popup then offers the site only. */
  blocked: string
  /** Whether `latest` is already downloaded, by this run or an earlier one: the popup offers Restart. */
  ready: boolean
}

/**
 * One change a release puts forward in What's new, written by hand for it: a
 * name with a line, or with the small changes it groups, or both.
 */
export interface WhatsNewHighlight {
  title: string
  text?: string
  items?: string[]
}

/** A release's highlights, under its tag. */
export interface WhatsNewRelease {
  version: string
  highlights: WhatsNewHighlight[]
}

/**
 * What the first start after an update shows: this build's version and the
 * highlights of every release since the one last seen, newest first. No
 * releases means nothing to show.
 */
export interface WhatsNew {
  version: string
  releases: WhatsNewRelease[] | null
}

/** One release of the full changelog, from the download site's changelog.json. */
export interface ReleaseNotes {
  tag: string
  /** YYYY-MM-DD. */
  date: string
  sections: { title: string; items: string[] }[] | null
}

/**
 * The full changelog under What's new: the releases it covers, or why there
 * are none ("no answer", "timed out", "not a changelog") with the download
 * site, whose page lists every release.
 */
export interface Changelog {
  releases: ReleaseNotes[] | null
  reason: string
  page: string
}

/** A Prism release the launcher can install for a player without Prism (ADR-11). */
export interface PrismRelease {
  version: string
  asset: string
  url: string
  size: number
  digest: string
  page: string
  /** The launcher-managed Prism's version, "" when there is none. */
  installed: string
  /** Only ever true when the managed Prism is the one in use. */
  updateAvailable: boolean
}

export type PrismInstallPhase = 'downloading' | 'verifying' | 'unpacking' | 'done' | 'failed'

/** The prism:install event: one per step of an install or update. */
export interface PrismInstallProgress {
  phase: PrismInstallPhase | string
  received: number
  total: number
  error: string
}

/**
 * A chapter's published Distant Horizons terrain and what its instance holds (issue 136), from
 * GetDHSnapshot. `reason` says why a download cannot start when `available` is false.
 */
export interface DHSnapshotInfo {
  chapterId: string
  available: boolean
  reason: string
  createdAt: string
  sizeBytes: number
  dimensions: number
  serverDhVersion: string
  clientDhVersion: string
  /** Terrain the instance already has for the server, which a download replaces. */
  existingBytes: number
  /** What an interrupted download of this snapshot left, which the next continues from. */
  partialBytes: number
  running: boolean
  downloading: boolean
}

export type DHDownloadPhase =
  'queued' | 'checking' | 'downloading' | 'verifying' | 'placing' | 'done' | 'cancelled' | 'failed'

/** One dh:download event: a terrain download's phase and bytes of the whole snapshot. */
export interface DHDownloadProgress {
  chapterId: string
  phase: DHDownloadPhase | string
  received: number
  total: number
  error?: string
}

/**
 * A chapter's downloadable world and what its instance has (issue 387), from GetWorld. `reason`
 * says why a download cannot start when `available` is false.
 */
export interface WorldInfo {
  chapterId: string
  available: boolean
  reason: string
  /** The save's folder under saves/, the chapter's name. */
  saveName: string
  sizeBytes: number
  /** A save of that name is there already; a download moves it to a backup folder. */
  exists: boolean
  /** What an interrupted download of this zip left, which the next continues from. */
  partialBytes: number
  running: boolean
  downloading: boolean
}

export type WorldDownloadPhase =
  | 'queued'
  | 'checking'
  | 'downloading'
  | 'verifying'
  | 'unpacking'
  | 'placing'
  | 'done'
  | 'cancelled'
  | 'failed'

/** One world:download event: bytes of the zip while it downloads, of the files while it unpacks. */
export interface WorldDownloadProgress {
  chapterId: string
  phase: WorldDownloadPhase | string
  received: number
  total: number
  error?: string
}

/** Whether a chapter's installed pack is the one its source serves now (#71). */
export interface PackState {
  chapterId: string
  installed: boolean
  checked: boolean
  upToDate: boolean
  version: string
  /** How many mods the source's index lists, 0 when it was not read. */
  mods: number
}

/**
 * One release in a pack's own changelog file (issue 164), shaped for the panel:
 * the summary is every line joined with "; ", the details are the lines one to a line.
 */
export interface PackChangelogEntry {
  version: string
  /** YYYY-MM-DD. */
  date: string
  summary: string
  details: string
}

/**
 * What a chapter's pack source publishes as its changelog, newest first.
 * Unchecked is a file that could not be read; checked with no entries is a
 * pack that publishes none. Either way there are no entries, and the
 * manifest's changelog stands in.
 */
export interface PackChangelog {
  chapterId: string
  checked: boolean
  entries: PackChangelogEntry[]
}

/** One situation the Developer section can fake (#124). The list is Go's, fixed there. */
export interface PreviewSituation {
  id: string
  label: string
  /** A chapter's own screens, Prism's, or the launcher's (its update, the player's Tailscale). */
  scope: 'chapter' | 'prism' | 'launcher'
  /** Whether it opens the loading card, which needs the loading splash on. */
  card: boolean
  /**
   * Whether the view then runs its scope's install (Prism's, or the launcher's one:
   * Tailscale), whose progress and failure are the situation.
   */
  playsInstall: boolean
  /** Whether the view opens its scope's install popup, on its offer or over the install it plays. */
  popup?: boolean
  /** The chapter page its screen is on; "settings" is that of the first chapter with a Tailscale address. */
  page?: 'settings'
}

/** What StartPreview says happened. */
export interface PreviewStart {
  /** The situation wanted the loading card and it was not opened. */
  cardSkipped: boolean
}

/** The two packs an installed chapter can sync from: the manifest's, or the local one from settings. */
export type PackSource = 'published' | 'dev'

/** What a player may change about a chapter's installed instance (#36). */
export interface ChapterSettings {
  maxMemoryMb: number
  /** A preset name from the launcher's list, or '' for Prism's own arguments. */
  jvm: string
  /** The player's own Java arguments, after the preset's (issue 191); Go holds each to its rules. */
  jvmArgs: string[]
}

/** A chapter's settings with what the panel shows around them. */
export interface ChapterSettingsInfo {
  chapterId: string
  settings: ChapterSettings
  /** The machine's memory in MB, 0 when unknown. */
  machineMemoryMb: number
  prismDefaultMb: number
  /** The manifest's memory for the chapter in MB, 0 when it names none. */
  packMemoryMb: number
  /** The manifest's minimum for the chapter in MB, 0 when it names none. */
  packMinMemoryMb: number
  presets: string[]
  running: boolean
}

/** One jar in a chapter's mods folder (issue 156). */
export interface ModFile {
  /** The jar's base name, `Mod-1.2.3.jar`, whether the file on disk is that or `.jar.disabled`. */
  name: string
  /** Whether the file is switched off: Prism's own `.jar.disabled`. */
  disabled: boolean
  /** Bytes. */
  size: number
}

/**
 * A second pack the manifest offers on top of a chapter's own, such as Camera Tools: downloaded
 * by the pre-launch sync only for a player who turned it on. It names a pack and never runs one.
 */
export interface PackAddon {
  id: string
  /** What the switch is called. */
  name: string
  /** The line under the switch: what it adds and what it costs. */
  description: string
  /** The add-on's pack.toml. */
  packwiz: string
}

/** A manifest add-on with the player's choice, as the mods page shows it. */
export interface AddonState {
  id: string
  name: string
  description: string
  /** The player's choice; every add-on is off until they turn it on. */
  enabled: boolean
  /** Its jars in the mods folder, on or put away; none before its first sync. */
  jars: string[]
}

/** A manifest toggle resolved against the mods folder. */
export interface ModToggleState extends ModToggle {
  /** The jars it matches now; none before the pack's first sync. */
  jars: string[]
  /** True when it matches at least one jar and every one of them is switched off. */
  disabled: boolean
  /** A toggle it requires, directly or through another, is off: it cannot be turned on now. */
  blocked: boolean
}

/** A chapter's mods as the settings page shows them: the folder, and the quick toggles in it. */
export interface ChapterMods {
  chapterId: string
  mods: ModFile[]
  toggles: ModToggleState[]
  /** The manifest's add-ons; their jars are not in `mods`, their switch is the only one they have. */
  addons?: AddonState[]
  /** The tracker or the game log says the game runs; the log half is a guess, shown as a hint. */
  running: boolean
}

/** One installed chapter's seconds in a world with AFK left out (issue 341), and its last start. */
export interface PlayTime {
  chapterId: string
  totalSeconds: number
  /** Milliseconds since the epoch; 0 when the game was never started. */
  lastLaunchMs: number
}

export interface AppSettings {
  theme: Theme | string
  prismExecutable: string
  prismRoot: string
  profileName: string
  /**
   * The Minecraft name the game reported on a run with no profile name, Prism's default
   * account. Go's own: it learns it from the game log and a save never changes it. Shown in
   * place of an empty profile name, and never passed to Prism.
   */
  playerName?: string
  /** Play without a Microsoft account (issue 192): Prism's --offline with `offlineName` in place of --profile. */
  offline: boolean
  /** The player name passed with --offline: 3 to 16 letters, digits or _; required while `offline` is on. */
  offlineName: string
  lastChapter: string
  /** Chapter id to a local packwiz serve address (#41), edited on the settings screen (#5). */
  packOverrides?: Record<string, string>
  /** Chapter id to the label of the server address the player picked (issue 151); absent is the first. */
  serverChoices?: Record<string, string>
  /**
   * The ids of the chapters whose server Play joins (issue 163): the switch on a chapter's
   * settings page, off for every chapter until the player turns it on.
   */
  joinServers?: string[]
  /** The chapters whose Tailscale address the player turned on: an Address choice and an in-game server list entry. */
  tailscaleServers?: string[]
  /**
   * Chapter id to the jars switched off (issue 156). Go's own: GetSettings never fills it and a
   * save never changes it; the mods section reads and writes the list through GetChapterMods and
   * SetModsDisabled.
   */
  disabledMods?: Record<string, string[]>
  /** The player's choice for the loading splash (#43, #97); absent is the default: on for Windows, off for macOS, unavailable elsewhere. */
  loadingSplash?: boolean
  /** Whether the splash can run on this OS at all (Windows and macOS). Derived by GetSettings, never saved. */
  loadingSplashAvailable?: boolean
  /** Whether the next Play shows the splash: the effective value of loadingSplash on this OS. Derived, never saved. */
  loadingSplashOn?: boolean
  /** What the hero shows (issue 195): the wiki's pictures cycling, the chapter's own picture, or its turning panorama. Absent is the slideshow. */
  heroArt?: HeroArt | string
  /** The older switch for the slideshow off (issue 142). Go reads it once and turns it into heroArt; nothing here sets or reads it. */
  staticArt?: boolean
  /** How many wiki pictures each chapter's slideshow has (issue 172): 5, 10 or 20, 0 for all. Absent is 10. */
  wikiPictures?: number
  /** The cap on the launcher's own downloads in MB/s: 1, 2, 5, 10, 20, 30, 40 or 50. Absent or 0 is none. */
  downloadLimit?: number
  /** Where the hero's map tool opens a chapter's map (issue 161). Absent is the launcher's own page. */
  mapIn?: MapIn | string
  /** The launcher's own icon (ADR-19). Absent is the built-in one. */
  appIcon?: AppIcon | string
  /** The sidebar narrowed to the chapter icons and a square account tile. Absent is the full sidebar. */
  sidebarCompact?: boolean
  /** The three chapters as panels side by side, chosen from the sidebar button's menu. Absent is the full layout. */
  launcherCompact?: boolean
  /** No "Are you sure?" popup after a delete of screenshots is confirmed. Absent asks. */
  skipDeleteConfirm?: boolean
  /** The launcher version whose What's new was last seen. Set by Go; a save keeps the stored one. */
  seenVersion?: string
}

/** What the hero shows behind a chapter: the slideshow, the chapter's own picture, or its panorama. */
export type HeroArt = 'slideshow' | 'default' | 'panorama'

/** Where a chapter's map opens: a page in the launcher, or the system browser. */
export type MapIn = 'app' | 'browser'

/** The launcher's own icon: the built-in one, or the one before it. */
export type AppIcon = 'default' | 'classic'

/**
 * Where macOS drew its title bar in the launcher's window, in CSS pixels
 * (ADR-10, 2026-10-19 amendment). Zero when it was not measured: another OS,
 * or no window yet.
 */
export interface WindowChrome {
  /** The bar macOS centres the traffic lights in. */
  titlebarHeight: number
  /** The zoom button's right edge, from the window's left. */
  controlsEnd: number
}
