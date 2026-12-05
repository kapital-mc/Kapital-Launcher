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
 * through the earth and over every wall, the sign flickers, and the veins
 * pull every column down into the ground. The wordmark comes through in the
 * dust.
 */
const P = palette.nrg
const GLOW = 450
const FALL = 1650
/** How long a vein takes per block it grows, in ms. */
const PACE = 9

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

/** A column of a building: its edges, its top and its group. */
type Slice = { x0: number; x1: number; top: number; g: HTMLElement }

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
    slices.push({ x0: c, x1: c + C, top: extent(look).top, g })
  }
  return { inner, slices, outs }
}

/** The range behind: dark earth banded with a second tone, flecked, grass on every column, rising in slices, with trees along its top. */
function range(s: Stage, sc: Scenery, rand: Rand) {
  const l = sc.layer(1, 6)
  const top = (x: number) =>
    Math.round(
      16 + 4 * Math.sin(x / 13) + 3 * Math.sin(x / 5.3 + 1) + Math.max(0, -x - 20, x - 82) * 0.35,
    )
  const L = Math.floor(sc.L0 / G) - 2
  const R = Math.ceil(sc.R0 / G) + 2
  for (let x0 = L; x0 < R;) {
    const x1 = x0 + 5 + Math.floor(rand() * 4)
    const g = group(l)
    enter(s, g, 'below', 40 + Math.abs((x0 + x1) / 2 - 34) * 2 + rand() * 60)
    const cols: Rect[] = []
    const bands: Rect[] = []
    const flecks: Rect[] = []
    const caps: Rect[] = []
    for (let x = x0; x < x1; x++) {
      const t = top(x)
      cols.push(B(x, -2, 1, t + 2))
      caps.push(B(x, t - 1, 1, 1))
      for (let k = 0; k < 4; k++) {
        const y = Math.round(2 + k * 4 + 1.5 * Math.sin(x / 6 + k * 1.9))
        const h = k % 2 ? 1 : 2
        if (y + h < t - 1) bands.push(B(x, y, 1, h))
      }
      if (rand() < 0.3) flecks.push(B(x, Math.floor(rand() * (t - 2)), 1, 1))
    }
    sc.rects(g, P.hill, cols)
    sc.rects(g, P.band, bands)
    sc.rects(g, P.speck, flecks)
    sc.rects(g, P.grass, caps)
    if (rand() < 0.75) {
      const t: Trees = { trunk: [], crown: [], leaf: [] }
      const mid = x0 + Math.floor((x1 - x0) / 2)
      tree(t, mid, top(mid), 1 + Math.floor(rand() * 2))
      sc.rects(g, P.trunk, t.trunk)
      sc.rects(g, P.leaves, t.crown)
      sc.rects(g, P.leavesTop, t.leaf, sc.strip)
    }
    x0 = x1
  }
}

/** A soft violet wash across the whole scene between y0 and y1, strongest at y1. */
function wash(s: Stage, parent: Element, [y0, y1]: [number, number]) {
  const u = s.u
  const top = Math.min(y0, y1)
  const e = part(parent, [0, Math.round(s.top + top * u), s.W, Math.round(Math.abs(y1 - y0) * u)], {
    opacity: 0,
  })
  e.style.background = `linear-gradient(${y1 > y0 ? 'to bottom' : 'to top'}, transparent, ${P.vein})`
  return e
}

/**
 * The floor: the curse's light coming up evenly from below and the earth
 * turning to obsidian in flecks. Returns the layer the veins grow in under
 * the ground.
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
  for (let bx = x; bx < x + w; bx += G)
    for (let by = F + 2 * G; by < sc.B0 + G; by += G)
      if (rand() < 0.1 + ((by - F) / (sc.B0 - F)) * 0.35) turned.push([bx, by, G, G])
  const glass = group(l, { opacity: 0 })
  sc.rects(glass, P.obsidian, turned)
  s.play(glass, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 1000,
    delay: GLOW + 200,
    easing: s.motion.ease.standard,
    fill: 'both',
  })
  // From below, a faint glow that breathes once and settles.
  s.play(
    wash(s, l, [F + 2 * G, sc.B0]),
    [
      { opacity: 0 },
      { opacity: 0.22, offset: 0.3 },
      { opacity: 0.14, offset: 0.5 },
      { opacity: 0.3, offset: 0.75 },
      { opacity: 0.2 },
    ],
    { duration: 2300, delay: GLOW - 200, easing: 'linear', fill: 'both' },
  )
  const veins = group(l)
  s.play(
    veins,
    [
      { opacity: 1 },
      { opacity: 0.75, offset: 0.3 },
      { opacity: 1, offset: 0.5 },
      { opacity: 0.8, offset: 0.7 },
      { opacity: 0.45 },
    ],
    { duration: 2300, delay: GLOW, easing: 'linear', fill: 'forwards' },
  )
  return veins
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

/**
 * The veins: one up under every third column of every building, out of the
 * deep below, through the earth and over the wall to near its top, all
 * starting within a moment of each other.
 */
function veins(s: Stage, sc: Scenery, ground: Element, walls: Slice[][], rand: Rand) {
  for (const wall of walls) {
    const x0 = Math.min(...wall.map((sl) => sl.x0))
    const x1 = Math.max(...wall.map((sl) => sl.x1))
    wall.forEach((sl, i) => {
      if (i % 3 && wall.length > 3) return
      const bx = sl.x0 + Math.floor(rand() * 2) * G
      const start = bx + Math.round((rand() - 0.5) * 6) * G
      const stop = Math.min(F - G, sl.top + Math.floor(rand() * 4) * G)
      let at = GLOW + rand() * 320
      for (const run of rise(rand, [start, sc.B0 + G], bx, stop, [x0, x1])) {
        const on = run.r[1] >= F ? ground : wall.find((w) => run.r[0] >= w.x0 && run.r[0] < w.x1)?.g
        if (on) at += grow(s, sc, on, run, at)
      }
    })
  }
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
 * Each column of a building is pulled down into the ground where it stands,
 * in no order, tipping a little either way, and throws up dust as it goes.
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
    const at = FALL - first + rand() * 280
    const sink = (F - top + 4 * G) * u
    const tip = (rand() - 0.5) * 8
    g.style.transformOrigin = `${Math.round(s.left + mid * u)}px ${Math.round(s.top + F * u)}px`
    s.play(
      g,
      [
        { transform: 'none' },
        { transform: `translateY(${G * 0.5 * u}px) rotate(${tip / 4}deg)`, offset: 0.15 },
        { transform: `translate(${tip * 2 * u}px, ${sink}px) rotate(${tip}deg)` },
      ],
      { duration: 620 + rand() * 160, delay: at, easing: s.motion.ease.fall, fill: 'forwards' },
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

/** The bamboo: up with the buildings, and over to one side as the land goes. */
function grove(s: Stage, sc: Scenery, rand: Rand) {
  const l = sc.layer(5, 18)
  STALKS.forEach(([x, h], i) => {
    const bx = X(x)
    const origin = `${Math.round(s.left + (bx + G / 2) * s.u)}px ${Math.round(s.top + F * s.u)}px`
    const outer = group(l, { origin })
    enter(s, outer, 'grow', 420 + i * 25)
    const g = group(outer, { origin })
    paint(sc, g, bamboo(x, h))
    const side = rand() < 0.5 ? -1 : 1
    s.play(g, [{ transform: 'none' }, { transform: `rotate(${side * (70 + rand() * 15)}deg)` }], {
      duration: 650 + rand() * 150,
      delay: FALL + 80 + rand() * 300,
      easing: s.motion.ease.fall,
      fill: 'forwards',
    })
  })
}

/**
 * Dust where each column goes in, a cloud that rises over the whole scene
 * behind the wordmark, and smoke from the incinerator's stack before.
 */
function dusts(s: Stage, rand: Rand) {
  const smoke = dust(s, rand, P.dust)
  const puff = (x: number, at: number) => {
    for (let k = 0; k < 3; k++)
      smoke.puff({
        x: x + (rand() - 0.5) * 3 * G,
        y: F - rand() * 4 * G,
        size: (2.5 + rand() * 2.5) * G,
        born: at + k * 70,
        life: 1100 + rand() * 300,
        dx: (rand() - 0.5) * 60,
        dy: -80 - rand() * 120,
        peak: 0.9,
        z: 0,
      })
  }
  const cloud = dust(s, rand, P.cloud)
  for (let k = 0; k < 40; k++)
    cloud.puff({
      x: X(-18 + (k / 39) * 96) + (rand() - 0.5) * 3 * G,
      y: F - 4 * G - rand() * 26 * G,
      size: (7 + rand() * 5) * G,
      born: FALL + rand() * 250,
      life: 1500 + rand() * 300,
      dx: (rand() - 0.5) * 80,
      dy: -60 - rand() * 80,
      peak: 0.95,
      z: 0,
    })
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
      z: 0,
    })
  return { puff, gone: () => Math.max(smoke.gone(), cloud.gone(), stack.gone()) }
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
    { look: tower(), at: 180, layer: back, first: 250 },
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
  // The sign flickers as the veins reach it and stays lit as it goes down.
  for (const o of built[0]?.outs ?? [])
    s.play(
      o,
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { opacity: 0, offset: 0.3 },
        { opacity: 1, offset: 0.55 },
        { opacity: 0.2, offset: 0.65 },
        { opacity: 1, offset: 0.8 },
        { opacity: 0 },
      ],
      { duration: 380, delay: FALL - 450, easing: 'steps(1, end)', fill: 'both' },
    )
  // The tower tips over as its base gives.
  const lean = built[3]?.inner
  if (lean)
    s.play(lean, [{ transform: 'none' }, { transform: 'rotate(-4deg)' }], {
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
  const end = Math.min(s.motion.cap, Math.max(FALL + 1350, smoke.gone() - 400))
  sc.done(end)
  return end
}

export const opening: Opening = { pictures: [LOGO], build }
