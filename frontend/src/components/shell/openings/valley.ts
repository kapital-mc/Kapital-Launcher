import palette from '../../../assets/openings/palette.json'
import { PH, PW, player } from './buildsite'
import type { Scenery } from './scenery'
import {
  LW,
  enter,
  ez,
  group,
  part,
  seeded,
  seg,
  share,
  spawnPuff,
  track,
  type Rect,
  type Stage,
} from './stage'

/**
 * The valley under Bellum Castle, from the wiki pictures: a dark wooded cliff
 * on the left, a red-brown terracotta mountain on the right, both banded with
 * wavy strata, low ridges behind in the dusk, the green floor and dark trees
 * at the castle's foot. Everything is whole 32-unit blocks on the scenery's
 * snap grid. The floor stands under the castle and rises from below first; the two mountains erupt out of the
 * ground behind it in slices, each at its own moment and pace, and the ridges
 * rise behind them.
 */
const P = palette.castle
const G = 32

type Top = [x: number, top: number]

/** Draws blocks of one colour, each into the part of the valley it stands in. */
type Paint = (colour: string, list: Rect[], hpx?: number) => void

/** A stepped mountain: columns whose tops follow top(x), each with a thin strip of cap. Returns the column tops. */
function mountain(
  paint: Paint,
  strip: number,
  [x0, x1]: [number, number],
  top: (x: number) => number,
  ground: number,
  look: [string, string?],
): Top[] {
  // Columns run one block below the ground, which covers them, so nothing shows through where they meet.
  const cols: Rect[] = []
  const tops: Top[] = []
  for (let x = Math.floor(x0 / G) * G; x < x1; x += G) {
    const n = Math.round((ground - top(x + G / 2)) / G)
    if (n < 1) continue
    const t = ground - n * G
    cols.push([x, t, G, (n + 1) * G])
    tops.push([x, t])
  }
  const [body, cap] = look
  paint(body, cols)
  if (cap)
    paint(
      cap,
      tops.map(([x, t]) => [x, t, G, G]),
      strip,
    )
  return tops
}

const colAt = (tops: Top[], x: number) =>
  tops.reduce((a, c) => (Math.abs(c[0] - x) < Math.abs(a[0] - x) ? c : a), tops[0] ?? [x, 0])

interface Trees {
  trunk: Rect[]
  crown: Rect[]
  leaf: Rect[]
}
const tree = (t: Trees, x: number, top: number, tall: number) => {
  t.trunk.push([x, top - tall * G, G, tall * G])
  t.crown.push([x - G, top - (tall + 2) * G, 3 * G, 2 * G])
  t.leaf.push([x - G, top - (tall + 2) * G, 3 * G, G])
}

/**
 * Strata: wavy bands of a second tone across each mountain, under its grass,
 * as in the terracotta cliffs beside the castle, and trees along the tops.
 */
function strata(paint: Paint, [topsL, topsR]: [Top[], Top[]], base: number, trees: Trees) {
  for (const [tops, colour, phase] of [
    [topsL, P.bandLeft, 0],
    [topsR, P.bandRight, 2.3],
  ] as const) {
    const bands: Rect[] = []
    for (let k = 0; k < 7; k++) {
      const mid = base - G * (2 + k * 3.4)
      const swing = G * (0.6 + (k % 3) * 0.5)
      const thick = k % 2 ? G : 2 * G
      for (const [x, t] of tops) {
        const y = Math.round((mid + swing * Math.sin(x / (90 + k * 23) + phase + k * 1.7)) / G) * G
        const top = Math.max(y, t + G)
        if (top < Math.min(y + thick, base))
          bands.push([x, top, G, Math.min(y + thick, base) - top])
      }
    }
    paint(colour, bands)
  }
  for (const [tops, side] of [
    [topsL, 0],
    [topsR, 1],
  ] as const) {
    tops.forEach(([x, t], j) => {
      if (base - t > 120 && (j * 5 + side * 3) % 7 === 0) tree(trees, x, t, 1 + (j % 2))
    })
  }
}

/** A house on a shelf of the right mountain, levelled with dirt: plank walls, a lit window, a stepped roof. Returns its left edge. */
function house(paint: Paint, strip: number, topsR: Top[], x: number, trees: Trees) {
  const i0 = topsR.indexOf(colAt(topsR, x))
  const cols = topsR.slice(i0, i0 + 3)
  const ht = Math.min(...cols.map((c) => c[1]))
  const hx = cols[0]?.[0] ?? x
  // No other tree in front of the house.
  for (const list of [trees.trunk, trees.crown, trees.leaf]) {
    for (let k = list.length - 1; k >= 0; k--) {
      const r = list[k]
      if (r && r[0] > hx - 4 * G && r[0] < hx + 4 * G) list.splice(k, 1)
    }
  }
  const H = P.house
  paint(
    P.dirtRight,
    cols.map(([cx, t]) => [cx, ht, G, Math.max(G, t - ht + G)]),
  )
  paint(
    P.grass,
    cols.map(([cx]) => [cx, ht, G, G]),
    strip,
  )
  paint(H.wall, [[hx, ht - 2 * G, 3 * G, 2 * G]])
  paint(H.wallDark, [[hx + 2 * G, ht - 2 * G, G, 2 * G]])
  paint(H.window, [[hx + G, ht - 2 * G, G, G]])
  paint(H.door, [[hx, ht - G, G, G]])
  paint(H.roof, [
    [hx - G, ht - 3 * G, 5 * G, G],
    [hx, ht - 4 * G, 3 * G, G],
    [hx + G, ht - 5 * G, G, G],
  ])
  tree(trees, hx + 5 * G, Math.min(ht, topsR[i0 + 4]?.[1] ?? ht), 1)
  return [hx, ht] as const
}

/**
 * A town house 7 blocks wide on the floor at x, as in the wiki's picture of
 * the town: dark timber posts and beam over pale plaster, two lit windows, the
 * door, and a round roof striped pale and dark.
 */
function timbered(paint: Paint, x: number, base: number) {
  const T = P.town
  const at = (c: number, row: number, w = 1): Rect => [x + c * G, base - row * G, w * G, G]
  paint(T.plaster, [at(0, 1, 7), at(0, 2, 7)])
  paint(T.timber, [at(0, 1), at(0, 2), at(3, 2), at(6, 1), at(6, 2), at(0, 3, 7)])
  paint(P.house.window, [at(1, 2), at(5, 2)])
  paint(P.house.door, [at(3, 1)])
  const stripes = (row: number, c0: number, c1: number) => {
    for (let c = c0; c <= c1; c++) paint((c + 2) % 2 ? T.timber : T.plaster, [at(c, row)])
  }
  stripes(4, -1, 7)
  stripes(5, 0, 6)
  stripes(6, 2, 4)
}

/** When the floor comes up, mostly under the veil, so the castle has ground to rise from; the castle's window comes up with it. */
export const FLOOR_AT = -100

/** Fall speed, in units per ms each ms. */
const GRAV = 0.0022

/**
 * A player falling out of the house's door as its mountain stops rising at
 * `at` ms, straight down the cliff, and on the floor the red flash, the tip
 * over and the puff of a death, leaving three items that bob where they land.
 */
function fallOut(
  s: Stage,
  layer: Element,
  [hx, ht]: readonly [number, number],
  base: number,
  at: number,
) {
  const { u } = s
  const pl = player(s, P.player)
  layer.appendChild(pl.outer)
  pl.outer.style.transformOrigin = '50% 100%'
  const hurt = [
    share(pl.body, [25, 0, 50, 100], P.player.hurt),
    share(pl.body, [0, 25, 25, 37.5], P.player.hurt),
    share(pl.arm, [0, 0, 100, 100], P.player.hurt),
  ]
  const x0 = hx + G / 2 - PW / 2
  const y0 = ht - PH
  const fall = Math.sqrt((2 * (base - ht)) / GRAV)
  const t0 = at
  const hit = t0 + fall
  const gone = hit + 220
  const at2px = (x: number, y: number) => `translate(${s.left + x * u}px, ${s.top + y * u}px)`
  track(
    s,
    pl.outer,
    gone + 120,
    (t) => {
      const k = Math.max(0, Math.min(fall, t - t0))
      return {
        transform: `${at2px(x0, y0 + (GRAV * k * k) / 2)} rotate(${-90 * ez.out(seg(t, hit, hit + 180))}deg)`,
        opacity: t < t0 ? 0 : 1 - seg(t, gone, gone + 120),
      }
    },
    { fill: 'both' },
  )
  for (const h of hurt)
    s.play(h, [{ opacity: 0 }, { opacity: 0.6 }], { duration: 100, delay: hit, fill: 'both' })
  const cx = x0 + PW / 2
  spawnPuff(s, cx, base - 4, gone)
  spawnPuff(s, cx - 10, base - 20, gone + 60)
  const I = Math.round(18 * u)
  const spread = [-0.05, 0.04, 0.12]
  P.items.forEach(([bg, band], i) => {
    const vx = spread[i] ?? 0
    const it = part(layer, [0, 0, I, I], { bg })
    part(it, [0, 0, I, Math.max(1, Math.round(I * 0.3))], { bg: band })
    const v = -0.36 - i * 0.04
    const up = (-2 * v) / GRAV
    const land = gone + up
    const end = land + 1600
    track(
      s,
      it,
      end,
      (t) => {
        const k = Math.max(0, t - gone)
        const air = Math.min(k, up)
        const bob = k > up ? (1 - Math.cos((k - up) / 260)) * 3 : 0
        const spin = Math.max(0.4, Math.abs(Math.cos(k / 420)))
        return {
          transform: `${at2px(cx + vx * air - 9, base - 18 + v * air + (GRAV * air * air) / 2 - 3 - bob)} scaleX(${spin})`,
          opacity: t < gone ? 0 : 1,
        }
      },
      { fill: 'both' },
    )
  })
}

/** The whole valley around a castle wd units wide from ox, standing on base. */
export function valley(s: Stage, sc: Scenery, [ox, wd, base]: [number, number, number]) {
  const far = group(sc.layer(0, 6))
  mountain(
    (colour, list) => sc.rects(far, colour, list),
    sc.strip,
    [sc.L0 - 40, sc.R0 + 40],
    (x) => base - 170 - 60 * Math.sin(x / 140) - 40 * Math.sin(x / 57),
    base,
    [P.far],
  )
  const near = sc.layer(1, 16)
  // Everything on the mountains is collected first, then cut into slices.
  const drawn: [string, Rect[], number | undefined][] = []
  const paint: Paint = (colour, list, hpx) => drawn.push([colour, list, hpx])
  const topsL = mountain(
    paint,
    sc.strip,
    [sc.L0 - 160, LW / 2],
    (x) => base - 820 + Math.max(0, x - (ox - 260)) * 1.7 + 30 * Math.sin(x / 45),
    base,
    [P.dirt, P.grass],
  )
  const rightTop = (x: number) =>
    base -
    640 +
    Math.max(0, ox + wd + 160 - x) * 1.5 +
    Math.max(0, x - (ox + wd + 560)) * 0.35 +
    28 * Math.sin(x / 38)
  const topsR = mountain(paint, sc.strip, [LW / 2, sc.R0 + 160], rightTop, base, [
    P.dirtRight,
    P.grass,
  ])
  const trees: Trees = { trunk: [], crown: [], leaf: [] }
  strata(paint, [topsL, topsR], base, trees)
  const home = house(paint, sc.strip, topsR, ox + wd + 150, trees)
  const [hx] = home
  paint(P.trunk, trees.trunk)
  paint(P.leaf, trees.crown)
  paint(P.leafTop, trees.leaf, sc.strip)
  // The mountains are cut into slices two to five columns wide, none through
  // the house, and each slice erupts out of the ground on its own, rising
  // from below the cover behind the floor.
  const rand = seeded(17)
  let risen = 0
  const slices: { x0: number; g: HTMLElement; top: number; rects: Map<number, Rect[]> }[] = []
  for (let x = Math.floor((sc.L0 - 200) / G) * G; x < sc.R0 + 200;) {
    slices.push({ x0: x, g: group(near), top: Infinity, rects: new Map() })
    x += G * (2 + Math.floor(rand() * 4))
    if (x > hx - 2 * G && x < hx + 6 * G) x = hx + 6 * G
  }
  drawn.forEach(([, list], c) => {
    for (const r of list) {
      const mid = r[0] + r[2] / 2
      let k = 0
      while (k + 1 < slices.length && (slices[k + 1]?.x0 ?? Infinity) <= mid) k++
      const sl = slices[k]
      if (!sl) continue
      sl.top = Math.min(sl.top, r[1])
      sl.rects.set(c, [...(sl.rects.get(c) ?? []), r])
    }
  })
  for (const sl of slices) {
    if (sl.top === Infinity) continue
    drawn.forEach(([colour, , hpx], c) => {
      const rs = sl.rects.get(c)
      if (rs) sc.rects(sl.g, colour, rs, hpx)
    })
    const top = Math.round(s.top + sl.top * s.u)
    const duration = 380 + rand() * 280
    const delay = s.motion.page / 2 + 160 + rand() * 340
    s.play(sl.g, [{ transform: `translateY(${s.H - top}px)` }, { transform: 'none' }], {
      duration,
      delay,
      easing: s.motion.ease.out,
      fill: 'backwards',
    })
    // The ease out has all but stopped well before its end.
    if (sl.x0 <= hx) risen = delay + duration * 0.7
  }
  const floor = group(near)
  const GX = Math.floor((sc.L0 - 160) / G) * G
  const GW = Math.ceil((sc.R0 - sc.L0 + 320) / G) * G
  sc.rects(floor, P.ground, [[GX, base, GW, Math.ceil((sc.B0 - base + 64) / G) * G]])
  sc.rects(floor, P.grass, [[GX, base, GW, G]], sc.strip)
  // Trees at the castle's foot: a trunk one or two blocks tall, a crown three or two blocks wide.
  const foot: Trees = { trunk: [], crown: [], leaf: [] }
  ;[
    ox - 60,
    ox + 40,
    ox + wd - 40,
    ox + wd + 70,
    LW / 2 - 260,
    LW / 2 + 250,
    ox - 400,
    ox - 520,
    ox - 640,
    ox + wd + 430,
    ox + wd + 560,
    ox + wd + 690,
  ].forEach((x, i) => {
    const bx = Math.round(x / G) * G
    const th = 1 + (i % 2)
    const cw = i % 3 ? 3 : 2
    const cx = bx - (cw === 3 ? G : 0)
    foot.trunk.push([bx, base - th * G, G, th * G])
    foot.crown.push([cx, base - (th + 2) * G, cw * G, 2 * G])
    foot.leaf.push([cx, base - (th + 2) * G, cw * G, G])
  })
  // Two of the town's black and white houses, timber over pale plaster under a striped round roof.
  for (const x of [ox - 250, ox + wd + 150])
    timbered((colour, list) => sc.rects(floor, colour, list), Math.round(x / G) * G, base)
  sc.rects(floor, P.trunk, foot.trunk)
  sc.rects(floor, P.leaf, foot.crown)
  sc.rects(floor, P.leafTop, foot.leaf, sc.strip)
  enter(s, floor, 'below', FLOOR_AT)
  enter(s, far, 'below', 220)
  fallOut(s, near, home, base, risen)
}
