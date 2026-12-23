# Design

Two data files and their schemas, read by machines, the app icon's masters, the wordmark's two words and the opening animations' prototype.

## `tokens.json`

The one place a design value is defined. `frontend/scripts/gen-tokens.mjs`
turns it into three outputs, and nothing else defines a colour, a size, a
radius or a duration:

```
design/tokens.json
        │  pnpm gen:tokens (from frontend/)
        ├──▶ frontend/src/styles/tokens.css    Tailwind @theme + themed custom properties
        ├──▶ frontend/src/styles/tokens.ts     the same values for code
        └──▶ backend/design/design_gen.go      window geometry for main.go
```

Values are plain data, never CSS: a colour is `{ hex, alpha? }` with a dark and
an optional light value (`null` inherits dark), an easing is four numbers, a
size is a bare number with the unit on its group. That is the shape Kollektiv's
`design/tokens.json` uses and the reason it is kept: a fourth consumer on a
different stack reads data, not someone else's stylesheet.

Naming is by **role**, never by appearance: `bg-raised`, not `grey-800`;
`chapter.luxemburg`, not `brass`. An appearance name becomes a lie the first
time a theme changes it.

The chapter accents are a group of their own, keyed by chapter id. The
generator emits `[data-chapter='<id>'] { --accent: ... }` for each, so the
whole UI switches colour from one attribute on the root and no component ever
names a chapter's colour.

Where the values come from, and why the wiki is not the file this app reads
directly: `docs/adr/0008-design-tokens.md`.

**Adding a token:** add it here by role, run `pnpm gen:tokens` from `frontend/`,
commit the three outputs with it. `pnpm check-tokens` then proves every
token-named class the source uses compiles to a rule. A missing value is a
token to add, never a literal to inline.

## `launcher.schema.json`

The shape of the chapter manifest: what the launcher shows and launches.
`data/launcher.json` is the copy built into the app, and the Kapitel Kapital
site is planned to publish the same shape (`docs/adr/0004-launcher-manifest.md`).

A manifest is untrusted input wherever it comes from, so the schema has no
field for a command, a JVM argument or a path, and `services.ValidateManifest`
in Go adds what a schema cannot say: chapter ids must be unique and have an
accent in `tokens.json`, and every URL must be https on an allowlisted host.

`node scripts/validate-schemas.mjs` checks both data files against their
schemas with no dependency; the Go tests check the manifest again.

## `icon/`

The app icon's masters, as SVG on a 1024 canvas: a rose pixel K inlaid in a
brown tile, its colours the logo gradient's.

| File | Cut | Becomes |
|------|-----|---------|
| `kapital-icon-macos.svg` | squircle, 824 body in 1024, drop shadow | `build/appicon.png` (Wails makes the `.icns` from it) |
| `kapital-icon-windows.svg` | rounded plate, edge-lit | `build/windows/icon.ico`, `site/public/favicon.svg` and `favicon-32.png` |
| `kapital-icon-square.svg` | full bleed, no corner | `site/public/apple-touch-icon.png` (iOS rounds it) |

`icon.ico` holds 16, 20, 24, 32, 40, 48, 64 and 256 px, each drawn at its own
size rather than scaled from 256. At 48 px and under the K snaps to whole
pixels (one K unit is 1 px at 16, 2 at 32, 3 at 40 and 48), so the small sizes
stay sharp. A change to a master means rendering those files again.

The icon before this one, the bare K, has no master. Its renders are
`backend/services/appicon/classic.ico` and `classic.png`, which the App icon
setting uses (ADR-19), and the setting's two pictures are in
`frontend/src/assets/app-icon/`. There the bare K is drawn at 46 of 54 px: at the
tile's full height it looks larger than the tile.

## `wordmark/`

The Kapital Launcher wordmark's two words as separate pictures, rendered from
the logo's model: `kapital.png` (2048 × 335) and `launcher.png` (2028 × 550).
LAUNCHER's depth runs up behind KAPITAL, so it is drawn first. Laid over the
800 × 219 `frontend/src/assets/brand/kapital-launcher-logo-compact.png`,
KAPITAL is 800 wide at 0, 0 and LAUNCHER 580 wide at 110, 65.

Nothing in the app reads them yet.

## `openings/`

The prototype of the rotating opening animations: fourteen openings, one of
which plays at each start. It is the reference for the app's version and is
not built into the app.

- `template.html` holds every opening, with `__KEY__` placeholders for the
  pictures.
- `data.json` holds the pictures as base64 and the wordmark's paths and cells.
- `python3 assemble.py` writes `opening-animations.html`, which opens in a
  browser. That file is ignored.
- `sprites/` holds the Python scripts that drew the pictures; `blocky.py` is
  the shared flat shading.
- `tools/` holds the Playwright scripts used to check it: `n8.cjs <id>
  '[fractions]'` writes stills, `prof.cjs opening-animations.html <id>` measures
  frame times, `phone.cjs` renders a phone-width still. Run them from
  `openings/`.

Every opening lasts at most 3 s with its fade and animates only transform,
opacity and stroke-dashoffset.
