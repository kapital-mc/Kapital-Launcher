# Download site

Two static pages, separate from the Kapitel Kapital wiki, under one header
(the app icon, Home, Status):

- `/` (`index.html`) in two sections. The hero: the launcher's name, the
  Download button for the visitor's system with the version and the other
  system under it, and the launcher window with the three chapters as a strip
  of panels in front of a backdrop of the open chapter's picture. Features:
  six tiles, a title and one line of facts each. The Download button opens
  the popup, which names the systems and holds the Prism instance zips.
  The footer holds Wiki, Changelog, GitHub and Code signing policy, and the
  build copies it and its popups into `/status` (`<!--shared-->`), so both
  pages have the same one.
- `/status` (`status.html`): each chapter as a section that opens and
  closes. Frangfurd's two addresses, map, terrain download and pack, each
  online or offline; Luxemburg and Lichdenstein retired, with their
  downloads marked unavailable. Over the same backdrop on Frangfurd. See *The
  status page* below.

Neither touches storage, and each makes one request, to the site's own
`/api/status`.

Both pages open with motion (`src/intro.css`): the header fades in, the logo,
the Download button and the window rise in turn, the backdrop opens square
by square from dark at mosaic.js's delays, and the floating cards rise as it
does; the status page's heading and chapters rise the same way. On the home
page the hero is at least the viewport's height, and the Features section
rises only once scrolled into view (`src/reveal.js`, an
IntersectionObserver; without it nothing is hidden). Reduced motion turns all
of it off.
The decision record is `docs/adr/0009-download-site.md`.

## Where the look comes from

`src/style.css` imports the app's generated `frontend/src/styles/tokens.css`
and its shared `frontend/src/styles/base.css` (fonts, base rules, scrims),
then the site's own: `src/fonts.css` (Silkscreen, the page's pixel face,
`type.family.pixel` in the tokens, served from `src/fonts/` with its licence),
`src/showcase.css` (the chapter strip and the backdrop) and `src/popup.css`
(the popups' motion). `index.html` uses the Kapital Launcher logo (the
author's one-line artwork, 560px wide) as its `h1`, and the chapters'
pictures, titles and icons from `frontend/src/assets/`. Buttons and labels are
in Silkscreen, with bold only on the popups' headings; the Download buttons are
the logo's rose (`logo-gradient-top`) with square corners. A value the page
needs and the tokens do not have is a token to add in `design/tokens.json`,
the same rule as the app.

The page is dark whatever the visitor's system preference (`data-theme="dark"`
on the root): the artwork and the window are drawn for the dark palette.

## The window

Under the Download button is the launcher window: the app's header bar
(`shell/HeaderBar.tsx` and `HeaderTools.tsx`, as Windows draws them: the
compact tools on the left, minimise, maximise and close on the right), a
picture with nothing in it to press, and under it the three chapters as a
strip of panels. The open chapter's panel is wide, its picture at full
strength and its title large; the others are dimmed
(`effect.showcase.dim`). Width, picture and title ease between the two on
the slow duration.

The panels are the labels of a radio group (`name="chapter"`), so choosing a
chapter needs no script. Everything that follows the open chapter reads that
radio with `:has()` on the root, in `src/showcase.css`: the accent, the
backdrop, the download popup's banner, and the two cards beside the window,
the open chapter's pack (version, mods, loader) on the left and its state
(released or in development) on the right, both from `data/launcher.json`.
Frangfurd is open when the page loads.

### The backdrop

Behind the window, from its top edge down and as wide as the page, is the
open chapter's picture cut into a grid of 24 by 12 squares, under a second
grid of dark squares of the same size. `mosaic.js` writes both grids into
`index.html` when the site is built (`<!--mosaic:art-->` and
`<!--mosaic:pixels-->`), as empty spans with two data attributes: a delay
bucket (`data-d`) and the chapters each dark square belongs to (`data-m`).
The pattern is seeded, so every build writes the same page, and it is dark
along the top, open in the middle and ragged towards the bottom and the sides.
On a switch each square changes picture and darkness at its own delay, so the
new chapter replaces the old one square by square over the slow duration.

Each square paints only its own slice of the picture, sized as
`object-fit: cover` over the whole backdrop through container units, so the
slices join and nothing larger than a square is painted. The picture is
darkened toward the page ground (`effect.showcase.shade`) and tinted toward
the accent (`.tint`), lightly. It is not blurred:
a blur reads across the squares' edges, which then show seams mid-swap. The pictures' aspect ratios are in
`src/showcase.css` beside their URLs. Reduced motion swaps every square at
once.

Narrower than 1024px the two cards are left out. The window scales with
the width there is (`.showcase-window`), so a phone shows the same landscape
window, smaller.

A change to the header bar the window copies, or to the manifest's chapter
facts, is a change to this page in the same pull request.

## The links

| Button | Source | When `null` |
|---|---|---|
| Download | `links.json` `release`: `"latest"` or a tag | Shows "Download · coming soon", no popup |
| GitHub | `links.json` `github` | Left out |
| Prism zips, in the popup | The release, one per chapter with a `packwiz` URL in `data/launcher.json` (#251) | Left out, also when the release has not all of them |
| Lichdenstein server, on the status page | `links.json` `lichdensteinServer` (#388) | Left out |
| Lichdenstein and Luxemburg worlds, on the status page | `pack.world` in `data/launcher.json` (#387) | The build fails |
| Get Konnekt, in the popup the server download opens | `links.json` `konnekt` | Left out |

`vite.config.js` fills them in at build time and refuses anything that is not
https. `release` is a tag such as `v1.0.0-beta.1`, checked against
`^v\d+\.\d+\.\d+(-(alpha|beta)\.\d+)?$`; from it and the `github` link the
build derives the two installers and the release notes:

- `<github>/releases/download/<tag>/Kapital-Launcher-<tag>-windows-amd64-setup.exe`
- `<github>/releases/download/<tag>/Kapital-Launcher-<tag>-macos-universal.dmg`
- `<github>/releases/tag/<tag>`

`release` is `"latest"`: the build picks the newest release, prereleases
included, whose two installers are both up. GitHub's own
`releases/latest/download/` would skip prereleases, which every release so far
is. It reads the repository's public releases feed (`<github>/releases.atom`),
not the REST API, so an unauthenticated build on a shared CI runner does not run
into the API's rate limit, and checks each installer link before choosing a
release. A network failure fails the build, and Cloudflare Pages then keeps the
deployment it has.

So the site follows a release on its next build: the next push to `main`, or
the Pages deploy hook the release workflow calls once a release is published
(the repository secret `SITE_DEPLOY_HOOK`, see `.github/workflows/build.yml`).

A tag in `release` pins the page to that release instead, and `null` shows
"coming soon". For a build without network access, `SITE_RELEASE` in the
environment overrides `links.json`, for example `SITE_RELEASE=v1.0.0-beta.2
pnpm build` or `SITE_RELEASE=null pnpm build`.

```json
{
  "release": "latest",
  "github": "https://github.com/kapital-mc/Kapital-Launcher"
}
```

## The download popup

With a release set, each Download button opens a native popover
(`popovertarget`), no script needed: a banner of the open chapter's picture,
tinted in the wordmark's two colours (`--logo-gradient-top` and `-bottom`),
through a pattern of dark squares (`<!--mosaic:banner-art-->` and
`<!--mosaic:banner-->`) with a close button, a heading, a Windows or macOS switch, the one
download for the chosen system, the version as a link to its release page
(which says how to open the download), and the Prism instance zips folded into a dropdown that slides open (a
checkbox and a grid row easing from `0fr` to `1fr`, so the popup grows with it
and no script is needed). The switch is a fieldset of two radios and CSS
`:has()`, so it works without script. Windows is checked by default.

While the popup is open, `src/cycle.js` moves the banner on to the next
chapter every `--duration-banner`, by `data-banner` on its frame, and the new
picture and its dark squares come in from the right over `--duration-wave`,
nearly the whole wait, so two pictures share the banner most of the time.
Each picture is graded in its own squares (`effect.showcase.banner`: greyed,
then tinted), by a different amount per chapter so the three read alike.
Each chapter has its own pattern, clear over what its picture is of
(`SUBJECTS` in `mosaic.js`) and always dark under the close button. Without the script, or under reduced motion, the banner stays on the
open chapter.

There are two Download buttons and two links under them, one per system, and
`data-os` on the root shows one of each: the button for the visitor's system,
the link for the other. Without the script Windows is shown.

`src/cycle.js` opens the next chapter every `duration.cycle` (5 s). A
switch by hand starts the wait again; it waits while keyboard focus
(`:focus-visible`) is on the strip, while a popup is open or the tab is
hidden, and never runs under reduced motion. The pointer does not hold it:
a pointer resting on the window, and the focus a click leaves on a chapter's
radio, had stopped it for as long as they stayed.

The two floating cards hold every chapter's version in one cell. On a switch
`src/cards.js` shows the new version at once and runs each letter that
differs through blocks (full, top half, bottom half: ▀ ▄ █) until it lands.
The blocks are boxes one letter wide and one capital tall
(`.scramble-block`), not characters, since no face the page loads has them
and a fallback face draws them a full line tall. Each lands at its own moment within
the slow duration, as the backdrop's squares do. Their colours (the accent,
the server's square) come from the root and fade there. Without the script, or
under reduced motion, the versions cross-fade.

### The server card and /api/status

The right-hand card is the open chapter's server. Luxemburg and Lichdenstein
are offline and say so. Frangfurd's comes from `/api/status`, a Cloudflare
Pages Function (`functions/api/status.js`, routed by its path from the root
directory `site`): it pings the Global and Germany addresses of
`data/launcher.json` (the playit.gg tunnels, through their `_minecraft._tcp`
SRV records over DNS over HTTPS) with the launcher's Server List Ping, and
checks the map, the terrain download and the pack (see *The status page*),
each at most 4 s, and answers with whether each answered and the player
counts. The answer is cached for 30 s, so
the server is asked at most that often per Cloudflare location. The parsing
is `status.js`, which `pnpm test` covers without Cloudflare;
`status.test.js` also holds every address and URL asked to the manifest's. `src/cards.js`
asks on load and when Frangfurd opens after 30 s, and sets `data-server` on
the root. Until it answers, or without the script or the function (`pnpm
preview` has none), the card says Server. The CSP allows `connect-src
'self'` for it and nothing else. The answer carries
`access-control-allow-origin: *`, so the wiki's community page can read
Frangfurd's state for the dot beside its Status page button.

`src/detect.js` is bundled with `src/popup.js`, `src/cycle.js` and
`src/cards.js` into the page's one script file, emitted by Vite under `assets/`. The build turns its tag into a classic script placed after the
stylesheet (`stylesheetFirst` in `vite.config.js`), which stops the parser
until the stylesheet has loaded. Without that, the body was parsed while the
stylesheet was still on its way, and Safari and Firefox could paint it
unstyled for a frame on every load. The script waits for `DOMContentLoaded`
before it looks for the radio, and the build refuses a script that imports,
exports or reads `import.meta`, since a classic script cannot. It reads the visitor's system
(`navigator.userAgentData?.platform`, then `navigator.platform`, then the user
agent), sets `data-os` on the root and checks that radio, and checks the radio
a button names (`data-os-pick`) when it is pressed. It does nothing else: no
network, no storage. iPhone, iPad, Android and Linux are neither, and keep
Windows. With `release` set to `null`, the
build leaves the popup out of the page.

Its heading is in the pixel face; the tag sits under the Download button,
filled in at build time. It opens with the app's reveal (a short rise out of
a slight blur) while the page dims and softens behind it, and closes the same
way in reverse over the slow duration on the glide curve, so the fade is seen.
The Download button stays when the switch moves and only its last word
changes, scrambled through block characters by `src/cards.js` (cross-faded
without it); the two systems' links lie over it and the other one is left
out. The tiles' outline and square fade on the slow duration. The changelog and code signing popups move the same way.
Both halves go through `src/popup.js`. Only Chromium keeps a closing popover
in the top layer while it fades, and other browsers drop it at once, so the
script makes each popover manual, plays the closing animation on the Close
button, Escape or a click outside, and hides the popup when it ends. In
Safari the first frame of an open popup, with the page blurred behind it, can
take longer than the whole opening fade, so the script also holds the popup
clear until that frame is drawn and only then lets the fade run. Without the
script the popups still open and close on CSS alone. A browser without
`@starting-style` shows and hides them plainly, and reduced motion turns the
motion off.

The CSP in `public/_headers` allows it with `script-src 'self'` and nothing
more, so an inline script would be blocked.

## The status page

`status.html`, served by Pages at `/status`, is a second page of the same
build (`build.rolldownOptions.input` in `vite.config.js`). Each chapter is a
section whose header (title, era, state, chevron) is the label of a hidden
checkbox, so opening one needs no script. Frangfurd starts open with its
services; Lichdenstein (server and world, 17 GB) and Luxemburg (world,
25 GB) say the server is retired and show their downloads as Unavailable.
All of it over the home page's backdrop on Frangfurd (`data-showcase` on the
root, `src/showcase.css`). Both pages keep the scrollbar's room
(`scrollbar-gutter` in `src/style.css`), so the header does not move between
them.

| Row | What `/api/status` asks | Online when |
|---|---|---|
| Global, Germany | Server List Ping to the manifest's address | it answers; the counts follow |
| World map | `GET /` to the manifest's `map`, over a plain socket (its port is its own, and `fetch()` keeps to 80 under an older compatibility date) | the status line is 2xx or 3xx |
| Terrain download | the manifest's `dhSnapshot` | it answers 2xx; its `createdAt` day is shown |
| Pack | the manifest's `packwiz` for Frangfurd | it answers 2xx; its `version` replaces the manifest's |

The Tailscale address is left out: Cloudflare cannot reach a tailnet. There
is no history: each answer is the state of the last 30 s. The addresses, the
map link and the pack facts are written into the page at build time from the
manifest (`fillManifest`), so the page and the function name the same
things. `src/status-page.js` asks on load, every 30 s while the page is in
view and when it comes back into view, sets `data-up` on each row and the
summary, and writes every value as text. Without it each row says Checking.
The page links its stylesheet through `src/status.css`, which only imports
`src/style.css`: two pages linking the one file made the build share a
module between their scripts, which a classic script cannot import.

## The changelog

"Changelog", in the footer, opens a popup with each release's changes,
newest first. `changelog.js` makes it from the repository's releases feed,
the same `releases.atom` the build reads to pick the newest release: for each
release, what follows its notes' "What's changed" heading, sorted into
Features, Fixes and Other changes. Documentation and Maintenance are left out,
as `.github/scripts/release-notes.py` counts rather than lists them: they
change nothing a player runs. Each line is the pull request's title with a
link to it. Every value is escaped, and the links are built from the GitHub
link in `links.json`.

So the changelog follows a release the way the Download button does: the
release workflow's deploy hook rebuilds the site once a release is published,
and every push to `main` rebuilds it too. The feed holds the newest ten
releases, which is as far back as the popup goes. A build with a pinned tag
tries the feed and, if GitHub cannot be reached, links to the releases page
instead; `SITE_RELEASE` builds do not try. `pnpm test` runs the parser against
a saved copy of the real feed in `test/fixtures/releases.atom`.

The same releases go into `changelog.json` beside `version.json`, as plain
text without the links, for the full changelog under the launcher's What's new
(`backend/services/releasenotes.go`). A build that read no feed writes none.

## The code signing policy

Beside it, "Code signing policy" opens a popup the same way.
It holds the section SignPath Foundation
asks a project to publish on its download page (signpath.org/terms, issue
179): the attribution sentence, the two team roles, the privacy sentence, and
how to remove the app. The heading and those sentences are SignPath's wording
and stay as they are. The same text is in the repository's `README.md` and in
`.github/release-body.md`, which heads every release; change the three
together.

## Commands

```bash
pnpm install
pnpm build      # dist/
pnpm preview    # build, then serve dist/ locally
pnpm test       # the changelog parser, against test/fixtures/, mosaic.js and status.js
```

There is no `vite` dev server script on purpose: the page's fonts and images
live in `frontend/`, outside the dev server's root, and only the build
resolves them. A build takes well under a second. `pnpm preview` does not
apply `public/_headers`; only Cloudflare does.

## Hosting

Cloudflare Pages, connected to this repository from the dashboard. There is no
Wrangler file: the settings below live in the Pages project.
`public/_headers` sets the CSP and caching and is copied into `dist/`.

In the Cloudflare dashboard under Workers & Pages, create a Pages project by
connecting this repository, then set:

| Setting | Value |
|---|---|
| Framework preset | None |
| Production branch | `main` |
| Root directory | `site` |
| Build command | `pnpm build` |
| Build output directory | `dist`, which is relative to the root directory. Not `site`: that is the unbuilt source, whose links are empty and whose fonts and images point into `frontend/`. |
| Environment variable | `PNPM_VERSION` = `12`, the version CI uses. The build image's default, 10.11.1, installs the site but predates `minimumReleaseAge` in `pnpm-workspace.yaml`, so the release-age policy would not apply. |
| Build watch paths | Include `site/*`, `frontend/src/styles/*`, `frontend/src/assets/*`, `data/launcher.json`. Paths are from the repository root. |

Pages installs the dependencies itself before the build command, from the root
directory's `pnpm-lock.yaml`. Every other branch gets a preview deployment.

These settings come from Cloudflare's Pages documentation as read on
2026-09-28 and have not been run on Cloudflare yet. The build was checked
locally, and the install with pnpm 12 and with 10.11.1.
