import palette from '../../../assets/openings/palette.json'
import type { Scenery } from './scenery'
import { LW, enter, group, seeded, type Rect, type Stage } from './stage'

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
  return hx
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
  const hx = house(paint, sc.strip, topsR, ox + wd + 150, trees)
  paint(P.trunk, trees.trunk)
  paint(P.leaf, trees.crown)
  paint(P.leafTop, trees.leaf, sc.strip)
  // The mountains are cut into slices two to five columns wide, none through
  // the house, and each slice erupts out of the ground on its own, rising
  // from below the cover behind the floor.
  const rand = seeded(17)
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
    s.play(sl.g, [{ transform: `translateY(${s.H - top}px)` }, { transform: 'none' }], {
      duration: 380 + rand() * 280,
      delay: s.motion.page / 2 + 160 + rand() * 340,
      easing: s.motion.ease.out,
      fill: 'backwards',
    })
  }
  const floor = group(near)
  const GX = Math.floor((sc.L0 - 160) / G) * G
  const GW = Math.ceil((sc.R0 - sc.L0 + 320) / G) * G
  sc.rects(floor, P.ground, [[GX, base, GW, Math.ceil((sc.B0 - base + 64) / G) * G]])
  sc.rects(floor, P.grass, [[GX, base, GW, G]], sc.strip)
  // Trees at the castle's foot: a trunk one or two blocks tall, a crown three or two blocks wide.
  const foot: Trees = { trunk: [], crown: [], leaf: [] }
  ;[ox - 60, ox + 40, ox + wd - 40, ox + wd + 70, LW / 2 - 260, LW / 2 + 250].forEach((x, i) => {
    const bx = Math.round(x / G) * G
    const th = 1 + (i % 2)
    const cw = i % 3 ? 3 : 2
    const cx = bx - (cw === 3 ? G : 0)
    foot.trunk.push([bx, base - th * G, G, th * G])
    foot.crown.push([cx, base - (th + 2) * G, cw * G, 2 * G])
    foot.leaf.push([cx, base - (th + 2) * G, cw * G, G])
  })
  sc.rects(floor, P.trunk, foot.trunk)
  sc.rects(floor, P.leaf, foot.crown)
  sc.rects(floor, P.leafTop, foot.leaf, sc.strip)
  // The floor comes up first, mostly under the veil, so the castle has ground to rise from.
  enter(s, floor, 'below', -100)
  enter(s, far, 'below', 220)
}
