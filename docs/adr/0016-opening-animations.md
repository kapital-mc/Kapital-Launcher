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
- **A rotation, kept by Go.** The ids come in two lists in `openings/ids.ts`:
  nine minimal openings around the wordmark, and five that fill the cover
  (Rocket, Sea, Ravana, The Loop, Bellum Castle). `NextOpening(minimal, full)`
  draws from `openingBag` in the settings: a bag holds every minimal opening
  once and one that fills the cover, the next of `openingFull`, in a random
  order. One that fills the cover plays on one start in ten, the most the
  author allows (2026-11-29); `openings.test.ts` fails if the minimal list
  shrinks below nine. A new bag never starts with `openingLast`, the one that
  played last. Go keeps the stored ids still in the lists, so an opening added
  or removed in an update needs no migration. Without a bridge, or if the call
  fails, the pick is random with the same odds.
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
  at full frame rate, the cover fades by three seconds, consecutive starts
  play different openings, and one that fills the cover comes once in ten.

## Amendment, 2026-11-29: a settled start, and the M.O.T.H-90

The author saw the Pioneers camp, the crane and the schematic cannon stall on
their first frames, and The Loop cut in over the grey cover. Measured in
Chromium at four times CPU throttle, the longest frame in the first half second
was 383 to 517 ms for the camp, 283 to 350 for the crane, 250 to 333 for the
cannon and 217 to 233 for The Loop: the browser laid out and painted a thousand
fresh elements while their animations were already running.

- **Every animation starts paused**, through the stage's one `play`. The
  opening builds inside its own layer under a veil of the cover's colour.
- **`steady()` waits for the frames to settle**: four in a row under 25 ms, or
  half a second at most (the author allows the launcher to take that much
  longer, 2026-11-29). Then every animation of the opening, the veil and the
  cover's fade get one start time, so nothing has moved before the first frame
  is painted.
- **The veil fades over `motion.page`**, so every opening, the ones that fill
  the cover included, comes in from the cover's colour. The three seconds count
  from that start.

At the same throttle the longest frame after the start is now 33 to 67 ms; at
no throttle the settle takes about 200 ms.

The M.O.T.H-90 joins the minimal list (the author, 2026-11-29): four lasers on
the craft weld the wordmark's outline, and the weld cools from white through
orange to red as opacity layers. With ten minimal openings, one that fills the
cover plays on one start in eleven. Fifteen openings in all.

`[verify]` on the author's PC and the iMac, in a built app: no opening stalls
in its first second, and The Loop fades in.

## Amendment, 2026-12-03: staged entrances, nine more openings, the last frame

The author reviewed every opening on a preview built from this code
(2026-11-29 to 2026-12-03) and asked for these rules.

- **Every opening starts on the bare cover, and every part of it arrives by
  motion**: from below, from a side, or growing up out of the ground, the
  ground included. `enter`, `group` and `arrival` in `stage.ts` stage the
  parts; a scene that the camera moves along brings a part in as it comes into
  view.
- **No per-cell fades inside a moving scene.** Hundreds of opacity animations
  under a moving layer dropped frames as the wordmark appeared in Citadel
  Airport and The Loop. `uncover` shows the wordmark through one window with a
  soft edge instead: two transforms.
- **Far scenery is one flat colour**, a range of mountains (`scenery.range`)
  behind Fumble, Erak raid and Tuff Tank, so the sky is never bare.
- **The last frame.** An opening that fills the cover keeps all of its scenery
  to the end, and it leaves with the cover's own fade. A minimal opening ends
  on the wordmark alone: everything else has left or faded before the cover
  starts to fade.
- **A wordmark that appears in a scene fades in.** It may start tinted by the
  scene's light and end as the plain wordmark (Fumble starts in the blast's
  blue, `tintedMark`). Drawing it as an outline or filling it in from its
  edges was tried and rejected.
- **One look for nature across openings**, Bellum Castle's: dark, muted earth
  with grass on every column top, trees as a trunk under a crown three blocks
  wide and two high with a lit top row, sized to the buildings beside them.
- **Static masks are allowed.** Iron Lung 2's searchlight is a window over a
  lit copy of the scene, its edges and distance falloff a `mask-image` that
  never animates. Only its transform and opacity move; still no `filter`.

Eight openings join. Filling the cover: Citadel Airport, Fumble, Erak raid,
FUN GUS airport, Tuff Tank and Iron Lung 2. Minimal: Car Ball and Drift.
Twenty-three in all, twelve minimal and eleven that fill the cover, so one
that fills the cover plays on one start in thirteen.

Thin seams between touching pieces showed at display scales that are not a
whole number (125 %, 150 %), in the wordmark built from cells and in block
scenery (issue 431). A wordmark built from pieces is covered by the whole
picture once they are all in place (`settle`), picture pieces overlap their
right and bottom neighbours by a pixel. Bellum Castle crumbles in place
(the author, 2026-12-05).

Motion is continuous, never in whole-pixel steps: a drift of a few dozen
pixels over three seconds moved at about 13 frames a second when snapped to
device pixels, and the author saw it as stutter (2026-12-05). A looping
motion loops with `iterations` instead of wrapping sampled keyframes, which
sweeps back a whole period between two samples. A scene keeps its moving
layers to a few hundred at once (Sea's wake).

Settings > Developer > Openings plays any opening over the open page, which
is as it was once the cover has faded (`useIntroStore`).

`[verify]` on the author's PC and the iMac, in a built app: each new opening
at full frame rate, and the last frame of each as above.

## Amendment, 2026-12-15: no animated part larger than what it paints

On the author's iMac (Radeon Pro 575, 4 GB, 5K panel at 2x), Fumble, Erak raid
and Bellum Castle drove free graphics memory to about 10 MB in Safari 18.6, and
macOS moved gigabytes of it into RAM: Fumble drew no frame for up to 35 s.
`scenery.rects` made every SVG as large as the cover, so each piece of debris
that flies on its own was a cover-sized layer, about 280 of them in Fumble.
WebKit gives every animated element a backing store the size of its box.

- **An animated part, and anything painted into it, is no larger than what it
  paints.** `rects` sizes its SVG to its paths. `openings.test.ts` fails an
  opening with more than twelve animated parts that span the whole cover.

Measured in Safari on that iMac, full size, after the change: Fumble 55 fps in
3.0 s, Erak raid 60 fps, Bellum Castle 53 fps, and at least 1.8 GB stays free.
