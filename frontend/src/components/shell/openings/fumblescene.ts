import palette from '../../../assets/openings/palette.json'
import type { Paint } from './debris'
import type { Scenery, range } from './scenery'
import { group, seeded, type Rect, type Stage } from './stage'

/** Fumble's buildings and trees as paint lists, in units on the scenery's grid, and the far range's cracks. */
const P = palette.fumble
/** A block, in units: the scenery's snap grid. */
export const G = 24
/** The town's floor, in units from the wordmark's top. */
export const F = 430

/** A spruce on the ground at x: a log trunk under stepped tiers of needles, h blocks tall. */
export function spruce(x: number, foot: number, h: number, needles: string, trunk: string): Paint {
  const tiers: Rect[] = []
  for (let k = 0; k < h - 1; k++) {
    const w = Math.max(1, Math.round(((h - 1 - k) / (h - 1)) * 2.4)) * 2 + 1
    tiers.push([x - Math.floor(w / 2) * G, foot - (k + 2) * G, w * G, G])
  }
  tiers.push([x, foot - (h + 1) * G, G, G])
  return [
    [trunk, [[x, foot - G, G, G]]],
    [needles, tiers],
  ]
}

/** A guard tower standing on the ground at x: two log legs, a plank platform with a rail and a lamp, and a roof. */
export function guard(x: number, foot: number): Paint {
  return [
    [
      P.log,
      [
        [x, foot - 5 * G, G, 5 * G],
        [x + 2 * G, foot - 5 * G, G, 5 * G],
        [x - G, foot - 8 * G, G, 2 * G],
        [x + 3 * G, foot - 8 * G, G, 2 * G],
      ],
    ],
    [P.wood, [[x - G, foot - 6 * G, 5 * G, G]]],
    [P.lamp, [[x + G, foot - 7 * G, G, G]]],
    [
      P.roof,
      [
        [x - 2 * G, foot - 9 * G, 7 * G, G],
        [x - G, foot - 10 * G, 5 * G, G],
      ],
    ],
  ]
}

/** A spruce house wb blocks wide with walls hb blocks high and a stepped stone-edged roof, at x. */
export function house(x: number, wb: number, hb: number): Paint {
  const top = F - hb * G
  const roof: Rect[] = []
  const edge: Rect[] = []
  for (let k = 0, w = wb + 2; w > 0; k++, w -= 2) {
    const rx = x - G + k * G
    const ry = top - (k + 1) * G
    roof.push([rx, ry, w * G, G])
    edge.push([rx, ry, G, G], [rx + (w - 1) * G, ry, G, G])
  }
  return [
    [P.wood, [[x, top, wb * G, hb * G]]],
    [
      P.log,
      [
        [x, top, G, hb * G],
        [x + (wb - 1) * G, top, G, hb * G],
        [x, top, wb * G, G],
      ],
    ],
    [
      P.lamp,
      [
        [x + 2 * G, top + 2 * G, G, G],
        [x + (wb - 3) * G, top + 2 * G, G, G],
      ],
    ],
    [P.door, [[x + Math.floor(wb / 2) * G, F - 2 * G, G, 2 * G]]],
    [P.roof, roof],
    [P.stone, edge],
  ]
}

/** The watchtower at x, 3 blocks wide, with its lamp under the roof. */
export function watchtower(x: number): Paint {
  return [
    [P.log, [[x, F - 11 * G, 3 * G, 11 * G]]],
    [P.wood, [[x - G, F - 13 * G, 5 * G, 2 * G]]],
    [P.lamp, [[x + G, F - 12 * G, G, G]]],
    [
      P.roof,
      [
        [x - 2 * G, F - 14 * G, 7 * G, G],
        [x - G, F - 15 * G, 5 * G, G],
      ],
    ],
  ]
}

/**
 * The far range cracked: the same range with cracks cut out of it from its
 * peaks down, block by block, so the sky shows through. It replaces the whole
 * range in one frame at `at`, as the blast hits.
 */
export function cracks(s: Stage, sc: Scenery, far: ReturnType<typeof range>, at: number) {
  const rand = seeded(71)
  const whole = far.g.firstElementChild
  const g = group(far.g, { opacity: 0 })
  const holes = new Map<string, Rect>()
  // The top of the range's column at x, on the block grid it is drawn on.
  const top = (x: number) => Math.round((far.top(x) - F) / G) * G + F
  const walk = (x: number, y: number, depth: number) => {
    for (; y < F && depth > 0; y += G, depth--) {
      if (y >= top(x)) holes.set(`${x},${y}`, [x, y, G, G])
      x += Math.round(rand() * 2 - 1) * G
      if (rand() < 0.12) walk(x + (rand() < 0.5 ? -G : G), y + G, 3 + Math.floor(rand() * 4))
    }
  }
  for (
    let x = Math.ceil(sc.L0 / (5 * G)) * 5 * G;
    x < sc.R0;
    x += 5 * G + Math.round(rand() * 3) * G
  ) {
    const at = Math.round(x / G) * G
    walk(at, top(at), 8 + Math.floor(rand() * 10))
  }
  // Each hole lies inside a column, so with even-odd filling it cuts that block out.
  sc.rects(g, P.far, [...far.cols, ...holes.values()]).setAttribute('fill-rule', 'evenodd')
  for (const [el, from] of [
    [g, 0],
    [whole, 1],
  ] as const)
    if (el)
      s.play(el, [{ opacity: from }, { opacity: 1 - from }], {
        duration: 1,
        delay: at,
        easing: 'linear',
        fill: 'forwards',
      })
}
