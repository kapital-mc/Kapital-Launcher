import palette from '../../../assets/openings/palette.json'
import { scenery, type Scenery } from './scenery'
import { paint, type Paint } from './debris'
import { dust } from './smoke'
import { wholeMark } from './mark'
import {
  B,
  F,
  X,
  G,
  HUB,
  INCINERATOR,
  bamboo,
  crown,
  escalator,
  hut,
  incinerator,
  sails,
  theater,
  tower,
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
 * Neutron NRG: the company's theater at Cliffhanger, its windmill tower and
 * the incinerator come up in front of the range. Under the theater the
 * ground starts to glow where Severin Falkenrath has fused with the land,
 * violet veins run out through the earth and up the walls, the sign
 * flickers out, and the land pulls the buildings down into it. The wordmark
 * comes through as the dust settles.
 */
const P = palette.nrg
/** Where Severin went into the ground, under the theater. */
const FX = X(18)
const FY = F + 8 * G
const GLOW = 800
const CLIMB = 1150
const FALL = 1600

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

/** The range behind, one flat colour, rising in slices, with jungle trees along its top. */
function range(s: Stage, sc: Scenery, rand: Rand) {
  const l = sc.layer(1, 6)
  const top = (x: number) =>
    Math.round(
      15 + 4 * Math.sin(x / 13) + 3 * Math.sin(x / 5.3 + 1) + Math.max(0, -x - 10, x - 85) * 0.35,
    )
  const L = Math.floor((sc.L0 - X(0)) / G) - 2
  const R = Math.ceil((sc.R0 - X(0)) / G) + 2
  for (let x0 = L; x0 < R;) {
    const x1 = x0 + 4 + Math.floor(rand() * 3)
    const g = group(l)
    enter(s, g, 'below', 40 + Math.abs((x0 + x1) / 2 - 35) * 2 + rand() * 60)
    const cols: Rect[] = []
    for (let x = x0; x < x1; x++) cols.push(B(x, -2, 1, top(x) + 2))
    sc.rects(g, P.hill, cols)
    const mid = x0 + Math.floor((x1 - x0) / 2)
    if (rand() < 0.8) paint(sc, g, crown(mid, top(mid) - 1, 2 + Math.floor(rand() * 2)))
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

/** The floor, the earth over the fusion turning to obsidian, and the violet light that rises off it. */
function floor(s: Stage, sc: Scenery, rand: Rand) {
  const l = sc.layer(4, 14)
  const g = group(l)
  enter(s, g, 'below', -100)
  const x = Math.floor((sc.L0 - 160) / G) * G
  const w = Math.ceil((sc.R0 - sc.L0 + 320) / G) * G
  sc.rects(g, P.ground, [[x, F, w, Math.ceil((sc.B0 - F + 64) / G) * G]])
  sc.rects(g, P.grass, [[x, F, w, G]])
  const turned: Rect[] = []
  for (let bx = FX - 26 * G; bx < FX + 26 * G; bx += G)
    for (let by = F + G; by < F + 16 * G; by += G)
      if (rand() < 0.8 - Math.hypot(bx - FX, (by - FY) * 2) / (28 * G)) turned.push([bx, by, G, G])
  const glass = group(l, { opacity: 0 })
  sc.rects(glass, P.obsidian, turned)
  s.play(glass, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 900,
    delay: GLOW,
    easing: s.motion.ease.standard,
    fill: 'both',
  })
  // Under the ground, a heartbeat that grows: two pulses and then a steady burn.
  s.play(
    light(s, l, [FX, FY, 30 * G, 10 * G]),
    [
      { opacity: 0 },
      { opacity: 0.5, offset: 0.12 },
      { opacity: 0.15, offset: 0.24 },
      { opacity: 0.7, offset: 0.36 },
      { opacity: 0.3, offset: 0.48 },
      { opacity: 0.9, offset: 0.62 },
      { opacity: 0.45 },
    ],
    { duration: 2000, delay: GLOW, easing: 'linear', fill: 'both' },
  )
  // Over the buildings, the same light thrown up off the ground.
  s.play(
    light(s, s.cover, [FX, F, 70 * G, 36 * G]),
    [
      { opacity: 0 },
      { opacity: 0.22, offset: 0.55 },
      { opacity: 0.32, offset: 0.75 },
      { opacity: 0 },
    ],
    { duration: 1900, delay: GLOW + 200, easing: 'linear', fill: 'both' },
  )
  const veins = group(l)
  s.play(
    veins,
    [
      { opacity: 1 },
      { opacity: 0.6, offset: 0.25 },
      { opacity: 1, offset: 0.4 },
      { opacity: 0.7, offset: 0.55 },
      { opacity: 1, offset: 0.7 },
      { opacity: 0.35 },
    ],
    { duration: 2000, delay: GLOW, easing: 'linear', fill: 'forwards' },
  )
  return veins
}

/** A run of vein, one block thick, and the end it grows from. */
type Run = { r: Rect; from: 'left' | 'right' | 'top' | 'bottom' }

/** A vein through the earth from x, y: out along `dir`, wandering up and down. */
function wander(rand: Rand, x: number, y: number, dir: -1 | 1, runs: number) {
  const out: Run[] = []
  for (let i = 0; i < runs; i++) {
    const n = 1 + Math.floor(rand() * 3)
    if (i % 2 === 0) {
      const w = (n + 2) * G
      out.push({ r: [dir < 0 ? x - w : x, y, w, G], from: dir < 0 ? 'right' : 'left' })
      x += dir * w
    } else {
      const h = n * G
      const up = y - h > F + G && (rand() < 0.6 || y + h > F + 18 * G)
      out.push({ r: [x, up ? y - h : y + G, G, h], from: up ? 'bottom' : 'top' })
      y += up ? -h : h
    }
  }
  return out
}

/** A vein up a wall from below the floor at x to `stop`, stepping a block aside now and then. */
function climb(rand: Rand, x: number, stop: number) {
  const out: Run[] = []
  let y = F + 3 * G
  while (y > stop) {
    const h = Math.min((1 + Math.floor(rand() * 3)) * G, y - stop)
    out.push({ r: [x, y - h, G, h], from: 'bottom' })
    y -= h
    const side = rand() < 0.5 ? -1 : 1
    const w = (1 + Math.floor(rand() * 2)) * G
    if (y > stop + G)
      out.push({ r: [side < 0 ? x - w : x + G, y - G, w, G], from: side < 0 ? 'right' : 'left' })
    x += side * w
    y -= G
  }
  return out
}

/** Shows a run growing from its root end at `at`. */
function grow(s: Stage, sc: Scenery, l: Element, { r, from }: Run, at: number, deep = false) {
  const e = sc.blk(l, r, deep ? P.veinDeep : P.vein, false)
  e.style.transformOrigin = from
  const axis = from === 'left' || from === 'right' ? 'scaleX' : 'scaleY'
  s.play(e, [{ transform: `${axis}(0)` }, { transform: 'none' }], {
    duration: 70 + (r[2] + r[3]) * 2,
    delay: at,
    easing: 'linear',
    fill: 'both',
  })
}

/** Where the veins climb: the building's index, the column in blocks, and how high, in blocks. */
const STOPS: [number, number, number][] = [
  [0, -3, 22],
  [0, 5, 27],
  [0, 14, 25],
  [0, 24, 28],
  [0, 31, 20],
  [2, 35, 8],
  [3, 48, 40],
  [3, 54, 32],
  [4, 62, 11],
  [4, 70, 12],
]

/** The veins: out through the earth from where Severin fused, then up the walls they reach. */
function veins(s: Stage, sc: Scenery, ground: Element, walls: Slice[][], rand: Rand) {
  // Bright where they leave the fusion, deeper violet as they run out.
  for (let i = 0; i < 8; i++) {
    let at = GLOW + 100 + i * 40
    const x = FX + (Math.floor(rand() * 7) - 3) * G
    const y = FY + (Math.floor(rand() * 5) - 2) * G
    wander(rand, x, y, i % 2 ? 1 : -1, 8 + Math.floor(rand() * 5)).forEach((run, k) => {
      grow(s, sc, ground, run, at, k > 4)
      at += 38
    })
  }
  STOPS.forEach(([b, x, h], i) => {
    const bx = X(x)
    let at = CLIMB + Math.abs(bx - FX) * 0.35 + i * 15
    const wall = walls[b] ?? []
    for (const run of climb(rand, bx, F - h * G)) {
      const on =
        run.r[1] >= F ? ground : wall.find((sl) => run.r[0] >= sl.x0 && run.r[0] < sl.x1)?.g
      // A step off the wall's edge has nothing to climb, and would stay standing in the air.
      if (on) grow(s, sc, on, run, at)
      at += 40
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
    { duration: FALL - CLIMB + 100, delay: CLIMB + 100, easing: 'linear', fill: 'none' },
  )
}

/**
 * Each column of a building sinks into the land, the nearest to the fusion
 * first, leaning out from it, and throws up dust where it goes in.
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
    const side = Math.sign(mid - FX) || 1
    const at = FALL - first + Math.abs(mid - FX) * 0.15 + rand() * 50
    const sink = (F - top + 4 * G) * u
    const lean = side * (4 + rand() * 8)
    g.style.transformOrigin = `${Math.round(s.left + mid * u)}px ${Math.round(s.top + F * u)}px`
    s.play(
      g,
      [
        { transform: 'none' },
        {
          transform: `translate(${side * 2 * u}px, ${G * 0.5 * u}px) rotate(${lean / 5}deg)`,
          offset: 0.15,
        },
        { transform: `translate(${side * 30 * u}px, ${sink}px) rotate(${lean}deg)` },
      ],
      { duration: 560 + rand() * 140, delay: at, easing: s.motion.ease.fall, fill: 'forwards' },
    )
    puff(mid, at + 80)
  }
}

/** The windmill's sails turning slowly on the hub the whole time. */
function turn(s: Stage, sc: Scenery, hub: HTMLElement) {
  const ox = Math.round(s.left + (X(HUB.x) + G / 2) * s.u)
  const oy = Math.round(s.top + (F - (HUB.y + 0.5) * G) * s.u)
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
  [-8, 10],
  [-6, 12],
  [-3, 9],
  [-1, 11],
  [2, 8],
  [4, 10],
  [7, 7],
  [64, 8],
  [66, 10],
  [69, 7],
]

/** The bamboo: up with the buildings, and over as the land goes under it. */
function grove(s: Stage, sc: Scenery, rand: Rand) {
  const l = sc.layer(5, 18)
  STALKS.forEach(([x, h], i) => {
    const bx = X(x)
    const origin = `${Math.round(s.left + (bx + G / 2) * s.u)}px ${Math.round(s.top + F * s.u)}px`
    const outer = group(l, { origin })
    enter(s, outer, 'grow', 420 + i * 25)
    const g = group(outer, { origin })
    paint(sc, g, bamboo(x, h))
    const side = Math.sign(bx - FX) || 1
    s.play(g, [{ transform: 'none' }, { transform: `rotate(${side * (70 + rand() * 15)}deg)` }], {
      duration: 650 + rand() * 150,
      delay: FALL + Math.abs(bx - FX) * 0.15 + 80 + rand() * 60,
      easing: s.motion.ease.fall,
      fill: 'forwards',
    })
  })
}

/** Dust where each column goes into the land, and smoke from the incinerator's stack before. */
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
        dx: (Math.sign(x - FX) || 1) * (10 + rand() * 40),
        dy: -50 - rand() * 90,
        peak: 0.9,
        z: 2,
      })
  }
  const stack = dust(s, rand, P.smoke)
  for (let k = 0; k < 5; k++)
    stack.puff({
      x: X(INCINERATOR.x + 19) + G / 2 + (rand() - 0.5) * G,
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
  range(s, sc, rand)
  const back = sc.layer(2, 10)
  const near = sc.layer(3, 14)
  const hall = theater()
  const list: Building[] = [
    { look: hall.look, out: hall.out, at: 260, layer: near },
    { look: escalator(), at: 420, layer: near },
    { look: hut(), at: 360, layer: near },
    { look: tower(), at: 180, layer: back, first: 180 },
    { look: incinerator(), at: 300, layer: back },
  ]
  const ground = floor(s, sc, rand)
  const smoke = dusts(s, rand)
  const built = list.map((b) => raise(s, sc, b))
  const walls = built.map((b) => b.slices)
  const hub = walls[3]?.find((sl) => X(HUB.x) >= sl.x0 && X(HUB.x) < sl.x1)
  if (hub) turn(s, sc, hub.g)
  veins(s, sc, ground, walls, rand)
  built.forEach((b, i) => {
    shake(s, b.inner)
    fall(s, b.slices, [extent(list[i]?.look ?? []).top, list[i]?.first ?? 0], rand, smoke.puff)
  })
  // The sign flickers and goes out once the veins are up the theater.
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
      { duration: 380, delay: CLIMB + 300, easing: 'steps(1, end)', fill: 'both' },
    )
  // The tower goes over a little as its base gives.
  const lean = built[3]?.inner
  if (lean)
    s.play(lean, [{ transform: 'none' }, { transform: 'rotate(6deg)' }], {
      duration: 700,
      delay: FALL - 150,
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
