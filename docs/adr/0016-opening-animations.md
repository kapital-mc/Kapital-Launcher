# ADR-0016: Rotating opening animations

**Status:** accepted, 2026-11-28. Built.

## Context

The launch intro (ADR-10's amendment of 2026-10-19) drew the wordmark from its
outline on every start. The author asked for openings that build the wordmark
in the packs' own way, one at a time across starts, and chose them in a
prototype (draft pull request 393, `design/openings/`, the project thread
"Design rotating launcher opening animations"): fourteen, every variant but
the M.O.T.H-90. The existing intro stays as one of them, Current.

An opening holds a few hundred to a few thousand blocks for three seconds:
specks of dust, wave columns, the cells of the wordmark. A React element per
block would cost a reconciliation for nothing that ever changes after the
first frame. The author's PC drops frames on a non-composited animation
(`filter: blur()`, launcher pull request 321).

## Decision

- **Each opening is a module** in `frontend/src/components/shell/openings/`,
  exporting `{ pictures, build }`. `build` lays plain elements out once under
  the cover, starts their animations through the stage's one `play`, and
  returns when the opening is done. `openings/index.ts` holds a loader per id,
  each its own chunk; `openings/ids.ts` holds only the ids, the one part in
  the entry bundle. The cover loads the chosen module and decodes its
  pictures before it starts, so the first frame is whole.
- **Transform and opacity only**, plus the stroke values the outline draws
  with. Never `filter`. `openings.test.ts` builds each opening and fails on
  any other animated property.
- **One stage, two units.** `openings/stage.ts` gives every opening the cover,
  the wordmark's box (`layout.wordmark`, 480 px, the same width as before) and
  wordmark units, 800 by 219, with edges rounded to whole pixels so slices of a
  picture meet without a seam. Shared drawing lives there and in
  `scenery.ts` (the snapped backdrop of Ravana and Bellum Castle) once a second
  opening needs it.
- **Art data is assets.** Sprites are PNGs and every colour an opening paints
  is in `assets/openings/palette.json`, so the components keep no literal
  colour. The cut data (the wordmark's cells, the Distant Horizons levels, the
  castle's chunks) is JSON beside them.
- **A shuffle bag, kept by Go.** `NextOpening(ids)` draws the next one from
  `openingBag` in the settings and records `openingLast`: every opening plays
  once before any repeats, and a new bag never starts with the one that
  played last. The frontend sends the ids it has; Go keeps those of the bag
  still in the list, so an opening added or removed in an update needs no
  migration. Without a bridge, or if the call fails, the pick is random.
- **Three seconds at most.** The cover fades over the grace from the opening's
  end or from `duration.opening` (3000 ms) less the grace, whichever comes
  first (the author, 2026-11-27). Reduced motion, no Web Animations API, or
  an opening that fails to load or build means no opening.
- **The cover is dark in either theme.** The openings were drawn on the dark
  canvas; the cover carries `data-theme="dark"`.

## Consequences

- The entry bundle grows by the ids and the cover's loader only; each opening
  is 2 to 17 KB gzipped in its own chunk.
- Paste's speech bubble uses the app's monospace face. The prototype's
  Pixelify Sans is not bundled.
- `[verify]` on the author's PC (4K at 200 %) and the iMac: each opening runs
  at full frame rate, the cover fades by three seconds, and consecutive starts
  play different openings.
