import palette from '../../../assets/openings/palette.json'
import { range as far, scenery, type Scenery } from './scenery'
import { paint, type Paint } from './debris'
import { dust } from './smoke'
import { wholeMark } from './mark'
import {
  B,
  F,
  G,
  HUB,
  INCINERATOR,
  X,
  bamboo,
  escalator,
  hill,
  hut,
  incinerator,
  sails,
  theater,
  tower,
  tree,
  wood,
  type Trees,
} from './nrgscene'
import {
  LOGO,
  enter,
  group,
  part,
  seeded,
  type Opening,
  type Rand,
  type Rect,
  type Stage,
} from './stage'

/**
 * Neutron NRG: the company's theater on its hill at Cliffhanger, its
 * windmill tower and the incinerator come up in front of the range. Violet
 * veins of Severin Falkenrath's curse climb out of the deep below, up
 * through the earth and into every wall, the sign flickers out, and a
 * sinkhole opens in the middle that pulls everything in. The wordmark comes
 * through as the dust settles.
 */
const P = palette.nrg
/** The middle of the scene, where the curse comes up and the sinkhole opens. */
const CX = X(32)
const GLOW = 450
const FALL = 1650
/** How long a vein takes per block it grows, in ms. */
const PACE = 10

/** The part of a paint list between x0 and x1. */
const columns = (list: Paint, x0: number, x1: number): Paint =>
  list.map(([colour, rects]) => [
    colour,
    rects.flatMap(([x, y, w, h]) => {
      const L = Math.max(x, x0)
      const R = Math.min(x + w, x1)
      return R > L ? [[L, y, R - L, h] as Rect] : []
    }),
  ])

const extent = (list: Paint) => {
  const all = list.flatMap(([, r]) => r)
  return {
    x0: Math.min(...all.map((r) => r[0])),
    x1: Math.max(...all.map((r) => r[0] + r[2])),
    top: Math.min(...all.map((r) => r[1])),
  }
}

type Slice = { x0: number; x1: number; g: HTMLElement }

/** A building that the curse pulls down: its look, what it looks like put out, when it comes up, and its layer. */
interface Building {
  look: Paint
  out?: Paint
  at: number
  layer: Element
  /** How much sooner than the rest it starts to go, in ms. */
  first?: number
}

/**
 * A building in two-block columns inside a group that grows up from the
 * floor, so the veins can climb each column and the land pull it down on
 * its own. Returns the columns, the group to shake, and what puts it out.
 */
function raise(s: Stage, sc: Scenery, b: Building) {
  const { x0, x1 } = extent(b.look)
  const origin = `${Math.round(s.left + ((x0 + x1) / 2) * s.u)}px ${Math.round(s.top + F * s.u)}px`
  const outer = group(b.layer, { origin })
  enter(s, outer, 'grow', b.at)
  const inner = group(outer, { origin })
  const slices: Slice[] = []
  const outs: HTMLElement[] = []
  const C = 2 * G
  for (let c = Math.floor(x0 / C) * C; c < x1; c += C) {
    const look = columns(b.look, c, c + C)
    if (!look.some(([, r]) => r.length)) continue
    const g = group(inner)
    paint(sc, g, look)
    if (b.out) {
      const o = group(g, { opacity: 0 })
      paint(sc, o, columns(b.out, c, c + C))
      outs.push(o)
    }
    slices.push({ x0: c, x1: c + C, g })
  }
  return { inner, slices, outs }
}

/** The range behind, one flat colour, rising in slices, with trees along its top. */
function range(s: Stage, sc: Scenery, rand: Rand) {
  const l = sc.layer(1, 6)
  const top = (x: number) =>
    Math.round(
      16 + 4 * Math.sin(x / 13) + 3 * Math.sin(x / 5.3 + 1) + Math.max(0, -x - 14, x - 82) * 0.35,
    )
  const L = Math.floor(sc.L0 / G) - 2
  const R = Math.ceil(sc.R0 / G) + 2
  for (let x0 = L; x0 < R;) {
    const x1 = x0 + 5 + Math.floor(rand() * 4)
    const g = group(l)
    enter(s, g, 'below', 40 + Math.abs((x0 + x1) / 2 - 34) * 2 + rand() * 60)
    const cols: Rect[] = []
    for (let x = x0; x < x1; x++) cols.push(B(x, -2, 1, top(x) + 2))
    sc.rects(g, P.hill, cols)
    if (rand() < 0.75) {
      const t: Trees = { trunk: [], crown: [], leaf: [] }
      const mid = x0 + Math.floor((x1 - x0) / 2) - 1
      tree(t, mid, top(mid) - 1, 1 + Math.floor(rand() * 2))
      sc.rects(g, P.trunk, t.trunk)
      sc.rects(g, P.leaves, t.crown)
      sc.rects(g, P.leavesTop, t.leaf, sc.strip)
    }
    x0 = x1
  }
}

/** A soft violet light on the cover: an ellipse rx by ry units round cx, cy. */
function light(s: Stage, parent: Element, [cx, cy, rx, ry]: Rect) {
  const u = s.u
  const e = part(
    parent,
    [Math.round(s.left + (cx - rx) * u), Math.round(s.top + (cy - ry) * u), 2 * rx * u, 2 * ry * u],
    { opacity: 0 },
  )
  e.style.background = `radial-gradient(closest-side, ${P.vein}, transparent)`
  return e
}

/**
 * The floor: the curse's light coming up from below, the earth in the middle
 * turning to obsidian, and the sinkhole that opens there before everything
 * goes in. Returns the layer the veins grow in under the ground.
 */
function floor(s: Stage, sc: Scenery, rand: Rand) {
  const l = sc.layer(4, 14)
  const g = group(l)
  enter(s, g, 'below', -100)
  const x = Math.floor((sc.L0 - 160) / G) * G
  const w = Math.ceil((sc.R0 - sc.L0 + 320) / G) * G
  sc.rects(g, P.ground, [[x, F, w, Math.ceil((sc.B0 - F + 64) / G) * G]])
  sc.rects(g, P.grass, [[x, F, w, G]])
  const turned: Rect[] = []
  for (let bx = CX - 30 * G; bx < CX + 30 * G; bx += G)
    for (let by = F + G; by < sc.B0 + G; by += G)
      if (rand() < 0.85 - Math.abs(bx - CX) / (34 * G) - (by - F) / (60 * G))
        turned.push([bx, by, G, G])
  const glass = group(l, { opacity: 0 })
  sc.rects(glass, P.obsidian, turned)
  s.play(glass, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 1000,
    delay: GLOW + 200,
    easing: s.motion.ease.standard,
    fill: 'both',
  })
  // From below, a heartbeat that grows: two pulses and then a steady burn.
  s.play(
    light(s, l, [CX, sc.B0, 40 * G, 26 * G]),
    [
      { opacity: 0 },
      { opacity: 0.5, offset: 0.12 },
      { opacity: 0.2, offset: 0.24 },
      { opacity: 0.75, offset: 0.36 },
      { opacity: 0.35, offset: 0.48 },
      { opacity: 0.95, offset: 0.62 },
      { opacity: 0.6 },
    ],
    { duration: 2300, delay: GLOW - 200, easing: 'linear', fill: 'both' },
  )
  // Over the buildings, the same light thrown up off the ground.
  s.play(
    light(s, s.cover, [CX, F, 70 * G, 36 * G]),
    [{ opacity: 0 }, { opacity: 0.2, offset: 0.5 }, { opacity: 0.3, offset: 0.75 }, { opacity: 0 }],
    { duration: 2000, delay: GLOW + 300, easing: 'linear', fill: 'both' },
  )
  const veins = group(l)
  s.play(
    veins,
    [
      { opacity: 1 },
      { opacity: 0.65, offset: 0.25 },
      { opacity: 1, offset: 0.4 },
      { opacity: 0.7, offset: 0.55 },
      { opacity: 1, offset: 0.7 },
      { opacity: 0.4 },
    ],
    { duration: 2300, delay: GLOW, easing: 'linear', fill: 'forwards' },
  )
  sinkhole(s, sc, l)
  return veins
}

/** The sinkhole: a dark hollow under the grass in the middle, opening out from its centre. */
function sinkhole(s: Stage, sc: Scenery, l: Element) {
  const pit = group(l, {
    origin: `${Math.round(s.left + CX * s.u)}px ${Math.round(s.top + F * s.u)}px`,
  })
  const rows: Rect[] = []
  for (let k = 0; k < 7; k++) {
    const w = 64 - 7 * k
    rows.push([CX - (w / 2) * G, F + k * G, w * G, G])
  }
  sc.rects(pit, P.pit, rows)
  s.play(pit, [{ transform: 'scaleX(0)' }, { transform: 'none' }], {
    duration: 520,
    delay: FALL - 150,
    easing: s.motion.ease.out,
    fill: 'both',
  })
}

/** A run of vein, one block thick, and the end it grows from. */
type Run = { r: Rect; from: 'left' | 'right' | 'top' | 'bottom' }

/**
 * A vein from x, y up to `stop`, stepping sideways towards `tx` as it
 * climbs, and once above the floor kept between x0 and x1, on its wall.
 */
function rise(
  rand: Rand,
  [x, y]: [number, number],
  tx: number,
  stop: number,
  [x0, x1]: [number, number],
) {
  const out: Run[] = []
  while (y > stop) {
    const h = Math.min((1 + Math.floor(rand() * 3)) * G, y - stop)
    out.push({ r: [x, y - h, G, h], from: 'bottom' })
    y -= h
    if (y <= stop + G) break
    const want = Math.sign(tx - x) || (rand() < 0.5 ? -1 : 1)
    const side = rand() < 0.75 ? want : -want
    let w = (1 + Math.floor(rand() * 2)) * G
    if (y < F + 2 * G) w = Math.max(0, Math.min(w, side < 0 ? x - x0 : x1 - G - x))
    if (!w) continue
    out.push({ r: [side < 0 ? x - w : x + G, y - G, w, G], from: side < 0 ? 'right' : 'left' })
    x += side * w
    y -= G
  }
  return out
}

/** Shows a run growing from its root end at `at`, for as long as it is long. */
function grow(s: Stage, sc: Scenery, l: Element, { r, from }: Run, at: number) {
  const e = sc.blk(l, r, P.vein, false)
  e.style.transformOrigin = from
  const axis = from === 'left' || from === 'right' ? 'scaleX' : 'scaleY'
  const duration = ((r[2] + r[3]) / G - 1) * PACE
  s.play(e, [{ transform: `${axis}(0)` }, { transform: 'none' }], {
    duration,
    delay: at,
    easing: 'linear',
    fill: 'both',
  })
  return duration
}

/** Where the veins go: the building's index, the column in blocks, and how high, in blocks. */
const TARGETS: [number, number, number][] = [
  [5, -13, 6],
  [0, -2, 30],
  [0, 6, 33],
  [0, 14, 31],
  [0, 23, 33],
  [0, 28, 28],
  [1, 38, 11],
  [2, 42, 8],
  [3, 44, 44],
  [3, 50, 54],
  [3, 56, 40],
  [2, 55, 8],
  [4, 66, 15],
  [4, 75, 22],
]

/** The veins: up out of the deep below the middle, fanning out through the earth and up every wall. */
function veins(s: Stage, sc: Scenery, ground: Element, walls: Slice[][], rand: Rand) {
  TARGETS.forEach(([b, tx, h], i) => {
    const wall = walls[b] ?? []
    const x0 = Math.min(...wall.map((sl) => sl.x0))
    const x1 = Math.max(...wall.map((sl) => sl.x1))
    const bx = X(tx)
    const start = Math.round((CX + (bx - CX) * 0.3) / G + (rand() - 0.5) * 6) * G
    let at = GLOW + i * 25 + rand() * 60
    for (const run of rise(rand, [start, sc.B0 + G], bx, F - h * G, [x0, x1])) {
      const on =
        run.r[1] >= F ? ground : wall.find((sl) => run.r[0] >= sl.x0 && run.r[0] < sl.x1)?.g
      if (on) at += grow(s, sc, on, run, at)
    }
  })
}

/** The building shakes harder and harder until the land takes it. */
function shake(s: Stage, g: HTMLElement) {
  const k = (i: number) => ((i % 2 ? 1 : -1) * (0.3 + i * 0.12) * s.u).toFixed(2)
  s.play(
    g,
    Array.from({ length: 11 }, (_, i) => ({
      transform: `translateX(${i === 10 ? 0 : k(i)}px)`,
    })),
    { duration: 600, delay: FALL - 500, easing: 'linear', fill: 'none' },
  )
}

/**
 * Each column of a building goes into the sinkhole, the middle first: it
 * drops, slides in towards the middle and tips its top that way, and throws
 * up dust where it goes in.
 */
function fall(
  s: Stage,
  slices: Slice[],
  [top, first]: [number, number],
  rand: Rand,
  puff: (x: number, at: number) => void,
) {
  const u = s.u
  for (const { x0, x1, g } of slices) {
    const mid = (x0 + x1) / 2
    const side = Math.sign(mid - CX) || 1
    const d = Math.abs(mid - CX)
    const at = FALL - first + d * 0.12 + rand() * 40
    const sink = (F - top + 4 * G) * u
    const pull = Math.min(d * 0.4, 140)
    const tip = -side * (6 + rand() * 10)
    g.style.transformOrigin = `${Math.round(s.left + mid * u)}px ${Math.round(s.top + F * u)}px`
    s.play(
      g,
      [
        { transform: 'none' },
        {
          transform: `translate(${-side * 4 * u}px, ${G * 0.5 * u}px) rotate(${tip / 5}deg)`,
          offset: 0.15,
        },
        { transform: `translate(${-side * pull * u}px, ${sink}px) rotate(${tip}deg)` },
      ],
      { duration: 560 + rand() * 140, delay: at, easing: s.motion.ease.fall, fill: 'forwards' },
    )
    puff(mid, at + 80)
  }
}

/** The windmill's sails turning slowly on the hub the whole time, round the hub's own block on the grid. */
function turn(s: Stage, sc: Scenery, hub: HTMLElement) {
  const grid = Math.max(2, Math.round(G * s.u))
  const ox = Math.round(s.left) + Math.round(X(HUB.x) / G) * grid + grid / 2
  const oy = Math.round(s.top + F * s.u) - (HUB.y + 0.5) * grid
  const g = group(hub, { origin: `${ox}px ${oy}px` })
  paint(sc, g, sails())
  s.play(g, [{ transform: 'none' }, { transform: 'rotate(120deg)' }], {
    duration: s.motion.cap,
    easing: 'linear',
    fill: 'both',
  })
}

/** The bamboo in front of the theater and the incinerator, x and height in blocks. */
const STALKS: [number, number][] = [
  [-9, 10],
  [-7, 12],
  [-4, 9],
  [-2, 11],
  [1, 8],
  [3, 10],
  [6, 7],
  [67, 8],
  [69, 10],
  [72, 7],
]

/** The bamboo: up with the buildings, and over into the middle as the land goes. */
function grove(s: Stage, sc: Scenery, rand: Rand) {
  const l = sc.layer(5, 18)
  STALKS.forEach(([x, h], i) => {
    const bx = X(x)
    const origin = `${Math.round(s.left + (bx + G / 2) * s.u)}px ${Math.round(s.top + F * s.u)}px`
    const outer = group(l, { origin })
    enter(s, outer, 'grow', 420 + i * 25)
    const g = group(outer, { origin })
    paint(sc, g, bamboo(x, h))
    const side = Math.sign(bx - CX) || 1
    s.play(g, [{ transform: 'none' }, { transform: `rotate(${-side * (70 + rand() * 15)}deg)` }], {
      duration: 650 + rand() * 150,
      delay: FALL + Math.abs(bx - CX) * 0.12 + 80 + rand() * 60,
      easing: s.motion.ease.fall,
      fill: 'forwards',
    })
  })
}

/** Dust where each column goes in, drawn towards the middle, and smoke from the incinerator's stack before. */
function dusts(s: Stage, rand: Rand) {
  const smoke = dust(s, rand, P.dust)
  const puff = (x: number, at: number) => {
    for (let k = 0; k < 3; k++)
      smoke.puff({
        x: x + (rand() - 0.5) * 3 * G,
        y: F - rand() * 4 * G,
        size: (1.5 + rand() * 2) * G,
        born: at + k * 60,
        life: 800 + rand() * 300,
        dx: -(Math.sign(x - CX) || 1) * (20 + rand() * 50),
        dy: -50 - rand() * 90,
        peak: 0.9,
        z: 2,
      })
  }
  const stack = dust(s, rand, P.smoke)
  for (let k = 0; k < 5; k++)
    stack.puff({
      x: X(INCINERATOR.x + 19) + (rand() - 0.5) * G,
      y: F - 27 * G,
      size: 2 * G + rand() * G,
      born: 300 + k * 220,
      life: 1300,
      dx: 40 + rand() * 30,
      dy: -110 - rand() * 40,
      peak: 0.6,
      z: 2,
    })
  return { puff, gone: () => Math.max(smoke.gone(), stack.gone()) }
}

function build(s: Stage): number {
  const rand = seeded(29)
  const sc = scenery(s, { size: G, y0: F })
  far(s, sc, P.far, F, 330, 480)
  range(s, sc, rand)
  const back = sc.layer(2, 10)
  const near = sc.layer(3, 14)
  const hall = theater()
  const list: Building[] = [
    { look: [...hill(), ...hall.look], out: hall.out, at: 260, layer: near },
    { look: escalator(), at: 420, layer: near },
    { look: hut(), at: 360, layer: near },
    { look: tower(), at: 180, layer: back, first: 120 },
    { look: incinerator(), at: 300, layer: back },
    { look: wood(), at: 380, layer: near },
  ]
  const ground = floor(s, sc, rand)
  const smoke = dusts(s, rand)
  const built = list.map((b) => raise(s, sc, b))
  const walls = built.map((b) => b.slices)
  const hub = walls[3]?.find((sl) => X(HUB.x) >= sl.x0 && X(HUB.x) < sl.x1)
  if (hub) {
    // The sails turn in front of the whole tower, not just the column they hang on.
    hub.g.style.zIndex = '1'
    turn(s, sc, hub.g)
  }
  veins(s, sc, ground, walls, rand)
  built.forEach((b, i) => {
    shake(s, b.inner)
    fall(s, b.slices, [extent(list[i]?.look ?? []).top, list[i]?.first ?? 0], rand, smoke.puff)
  })
  // The sign flickers and goes out as the veins reach it.
  for (const o of built[0]?.outs ?? [])
    s.play(
      o,
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { opacity: 0, offset: 0.3 },
        { opacity: 1, offset: 0.55 },
        { opacity: 0.2, offset: 0.65 },
        { opacity: 1 },
      ],
      { duration: 380, delay: FALL - 450, easing: 'steps(1, end)', fill: 'both' },
    )
  // The tower tips in towards the hole as its base gives.
  const lean = built[3]?.inner
  if (lean)
    s.play(lean, [{ transform: 'none' }, { transform: 'rotate(-7deg)' }], {
      duration: 700,
      delay: FALL - 100,
      easing: s.motion.ease.fall,
      fill: 'forwards',
    })
  grove(s, sc, rand)
  const mark = wholeMark(s, { z: 1, opacity: 0 })
  s.play(mark, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 600,
    delay: FALL + 500,
    easing: s.motion.ease.standard,
    fill: 'both',
  })
  const end = Math.max(FALL + 1350, smoke.gone() - 400)
  sc.done(Math.min(end, s.motion.cap))
  return end
}

export const opening: Opening = { pictures: [LOGO], build }
