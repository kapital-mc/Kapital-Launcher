import palette from '../../../assets/openings/palette.json'
import { range, scenery, type Scenery } from './scenery'
import { paint, type Paint } from './debris'
import { dust } from './smoke'
import { wholeMark } from './mark'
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
 * Neutron NRG: the company's headquarters at Cliffhanger and its windmill
 * tower come up among the red hills. Under the hall the ground starts to
 * glow where Severin Falkenrath has fused with the land, violet veins run out
 * through the earth and up into the walls, and they tear the buildings down
 * into the ground. The wordmark comes through as the dust settles.
 */
const P = palette.nrg
/** A block, in units: the scenery's snap grid. */
const G = 24
/** The floor, in units from the wordmark's top. */
const F = 430
/** Where Severin went into the ground, under the hall. */
const FX = 220
const FY = F + 5 * G
const HALL = { x: -40, w: 22, h: 13 }
const TOWER = { x: 620, w: 4, h: 19 }
const GLOW = 850
const CLIMB = 1250
const FALL = 1700

/** The sign's letters, NRG, four blocks wide and five high. */
const SIGN = [
  ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'],
  ['XXX.', 'X..X', 'XXX.', 'X.X.', 'X..X'],
  ['.XXX', 'X...', 'X.XX', 'X..X', '.XXX'],
]

/** The headquarters: a brick hall in courses, a roof and chimney, the lit sign on its face and lit windows under it. */
function hall(): Paint {
  const { x, w, h } = HALL
  const top = F - h * G
  const lit: Rect[] = []
  SIGN.forEach((rows, i) =>
    rows.forEach((row, r) =>
      [...row].forEach((c, k) => {
        if (c === 'X') lit.push([x + (4 + i * 5 + k) * G, top + (2 + r) * G, G, G])
      }),
    ),
  )
  for (let c = 2; c < w - 2; c += 3) if (c < 9 || c > 12) lit.push([x + c * G, F - 3 * G, G, G])
  const courses: Rect[] = []
  for (let r = 2; r < h; r += 3) courses.push([x, top + r * G, w * G, G])
  return [
    [P.brick, [[x, top, w * G, h * G]]],
    [P.brickDark, [...courses, [x + 9 * G, F - 4 * G, 4 * G, 4 * G]]],
    [
      P.roof,
      [
        [x - G, top - G, (w + 2) * G, G],
        [x + 17 * G, top - 4 * G, 2 * G, 3 * G],
      ],
    ],
    [P.panel, [[x + 3 * G, top + G, 16 * G, 7 * G]]],
    [P.sign, lit],
  ]
}

/** The windmill tower: a tall brick shaft with lit slits and a cap. */
function tower(): Paint {
  const { x, w, h } = TOWER
  const top = F - h * G
  const slits: Rect[] = []
  for (let r = 4; r < h - 2; r += 4) slits.push([x + G, top + r * G, 2 * G, G])
  return [
    [P.tower, [[x, top, w * G, h * G]]],
    [P.towerDark, [[x + w * G - G, top, G, h * G]]],
    [
      P.roof,
      [
        [x - G, top - G, (w + 2) * G, G],
        [x, top - 2 * G, w * G, G],
      ],
    ],
    [P.sign, slits],
  ]
}

/** The windmill's sails on the tower's top at hx, hy, turning slowly the whole time. */
function sails(s: Stage, sc: Scenery, l: Element, hx: number, hy: number) {
  const g = group(l, {
    origin: `${Math.round(s.left + (hx + G / 2) * s.u)}px ${Math.round(s.top + (hy + G / 2) * s.u)}px`,
  })
  sc.rects(g, P.sail, [
    [hx - 5 * G, hy, 11 * G, G],
    [hx, hy - 5 * G, G, 11 * G],
  ])
  sc.rects(g, P.sailBoard, [
    [hx - 5 * G, hy - G, 4 * G, G],
    [hx + 2 * G, hy + G, 4 * G, G],
    [hx + G, hy - 5 * G, G, 4 * G],
    [hx - G, hy + 2 * G, G, 4 * G],
  ])
  sc.rects(g, P.roof, [[hx, hy, G, G]])
  s.play(g, [{ transform: 'none' }, { transform: 'rotate(110deg)' }], {
    duration: s.motion.cap,
    easing: 'linear',
    fill: 'both',
  })
}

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

/** A run of vein, one block thick, and the end it grows from. */
type Run = { r: Rect; from: 'left' | 'right' | 'top' | 'bottom' }

/** A vein through the earth from x, y: runs out along `dir`, wandering up and down below the grass. */
function wander(rand: Rand, x: number, y: number, dir: -1 | 1, runs: number) {
  const out: Run[] = []
  for (let i = 0; i < runs; i++) {
    const n = 1 + Math.floor(rand() * 4)
    if (i % 2 === 0) {
      const w = (n + 3) * G
      out.push({ r: [dir < 0 ? x - w : x, y, w, G], from: dir < 0 ? 'right' : 'left' })
      x += dir * w
    } else {
      const h = n * G
      const up = y - h > F + G && (rand() < 0.5 || y + h > F + 13 * G)
      out.push({ r: [x, up ? y - h : y + G, G, h], from: up ? 'bottom' : 'top' })
      y += up ? -h : h
    }
  }
  return out
}

/** A vein up a wall from below the floor at x to `stop`, stepping a block aside now and then. */
function climb(rand: Rand, x: number, stop: number) {
  const out: Run[] = []
  let y = F + 2 * G
  while (y > stop) {
    const h = Math.min((2 + Math.floor(rand() * 3)) * G, y - stop)
    out.push({ r: [x, y - h, G, h], from: 'bottom' })
    y -= h
    const side = rand() < 0.5 ? -1 : 1
    if (y > stop + G)
      out.push({ r: [x + side * G, y - G, G, G], from: side < 0 ? 'right' : 'left' })
    x += side * G
    y -= G
  }
  return out
}

/** Shows a run growing from its root end at `at`. */
function grow(s: Stage, sc: Scenery, l: Element, { r, from }: Run, at: number) {
  const e = sc.blk(l, r, P.vein, false)
  e.style.transformOrigin = from
  const axis = from === 'left' || from === 'right' ? 'scaleX' : 'scaleY'
  s.play(e, [{ transform: `${axis}(0)` }, { transform: 'none' }], {
    duration: 90 + (r[2] + r[3]) * 2,
    delay: at,
    easing: 'linear',
    fill: 'both',
  })
}

/** The hills round the town: dark red earth in slices that rise one by one, bamboo along their tops. */
function hills(s: Stage, sc: Scenery, rand: Rand) {
  const l = sc.layer(1, 10)
  const top = (x: number) =>
    Math.round((F - 60 - Math.max(0, -x, x - 760) * 0.55 - 18 * Math.sin(x / 41)) / G) * G
  for (let x0 = Math.floor((sc.L0 - 2 * G) / G) * G; x0 < sc.R0 + 2 * G;) {
    const x1 = x0 + (2 + Math.floor(rand() * 2)) * G
    const g = group(l)
    enter(s, g, 'below', 60 + Math.abs((x0 + x1) / 2 - 400) * 0.25 + rand() * 80)
    for (let x = x0; x < x1; x += G) {
      const t = top(x)
      sc.rects(g, P.hill, [[x, t, G, F + G - t]])
      sc.rects(g, P.hillTop, [[x, t, G, 2 * G]])
      if (rand() < 0.35)
        sc.rects(g, P.bamboo, [[x, t - (2 + Math.floor(rand() * 3)) * G, G, 2 * G]])
    }
    x0 = x1
  }
}

type Slice = { x0: number; x1: number; g: HTMLElement }
const wallAt = (slices: Slice[], x: number) => slices.find((sl) => x >= sl.x0 && x < sl.x1)?.g

/** The hall and the tower, in two-column slices that the veins climb and then pull down. */
function buildings(s: Stage, sc: Scenery, near: Element, rand: Rand) {
  const slices: Slice[] = []
  for (const [look, { x, w }, at] of [
    [hall(), HALL, 260],
    [tower(), TOWER, 380],
  ] as const) {
    const whole = group(near, {
      origin: `${Math.round(s.left + (x + (w * G) / 2) * s.u)}px ${Math.round(s.top + F * s.u)}px`,
    })
    enter(s, whole, 'grow', at)
    for (let c = -1; c < w + 1; c += 2) {
      const x0 = x + c * G
      const g = group(whole)
      paint(sc, g, columns(look, x0, x0 + 2 * G))
      slices.push({ x0, x1: x0 + 2 * G, g })
    }
  }
  const hx = TOWER.x + 2 * G
  const hub = wallAt(slices, hx)
  if (hub) sails(s, sc, hub, hx, F - TOWER.h * G + 2 * G)
  for (const { x0, x1, g } of slices) {
    const mid = (x0 + x1) / 2
    const side = Math.sign(mid - FX) || 1
    const isTower = mid >= TOWER.x - G
    g.style.transformOrigin = `${Math.round(s.left + mid * s.u)}px ${Math.round(s.top + F * s.u)}px`
    const at = FALL + Math.abs(mid - FX) * (isTower ? 0.35 : 0.55) + rand() * 60
    const sink = ((isTower ? TOWER.h : HALL.h) + 4) * G * s.u
    const lean = -side * (isTower ? 24 : 8 + rand() * 10)
    s.play(
      g,
      [
        { transform: 'none' },
        {
          transform: `translate(${-side * 14 * s.u}px, ${G * s.u}px) rotate(${lean / 4}deg)`,
          offset: 0.2,
        },
        { transform: `translate(${-side * 40 * s.u}px, ${sink}px) rotate(${lean}deg)` },
      ],
      { duration: 620 + rand() * 160, delay: at, easing: s.motion.ease.fall, fill: 'forwards' },
    )
  }
  return (x: number) => wallAt(slices, x)
}

/** The veins: out through the earth from where Severin fused, then up the walls of the hall and the tower. */
function veins(
  s: Stage,
  sc: Scenery,
  ground: Element,
  wall: (x: number) => Element | undefined,
  rand: Rand,
) {
  for (let i = 0; i < 10; i++) {
    let at = GLOW + i * 35
    const y = FY + (Math.floor(rand() * 7) - 3) * G
    for (const run of wander(
      rand,
      FX + (Math.floor(rand() * 9) - 4) * G,
      y,
      i % 2 ? 1 : -1,
      8 + Math.floor(rand() * 4),
    )) {
      grow(s, sc, ground, run, at)
      at += 45
    }
  }
  const stops: [number, number][] = [
    [HALL.x + 2 * G, F - 10 * G],
    [HALL.x + 8 * G, F - 12 * G],
    [HALL.x + 14 * G, F - 11 * G],
    [HALL.x + 19 * G, F - 9 * G],
    [TOWER.x + G, F - 16 * G],
    [TOWER.x + 3 * G, F - 12 * G],
  ]
  stops.forEach(([x, stop], i) => {
    let at = CLIMB + Math.abs(x - FX) * 0.4 + i * 20
    for (const run of climb(rand, x, stop)) {
      const l = run.r[1] >= F ? ground : (wall(run.r[0]) ?? ground)
      grow(s, sc, l, run, at)
      at += 50
    }
  })
}

/** The floor, the ground over the fusion turning to obsidian, and the curse's light over everything. */
function floor(s: Stage, sc: Scenery, near: Element, rand: Rand) {
  const g = group(near)
  enter(s, g, 'below', -100)
  const x = Math.floor((sc.L0 - 160) / G) * G
  const w = Math.ceil((sc.R0 - sc.L0 + 320) / G) * G
  sc.rects(g, P.ground, [[x, F, w, Math.ceil((sc.B0 - F + 64) / G) * G]])
  sc.rects(g, P.grass, [[x, F, w, G]])
  // The ground over the fusion turns to obsidian, as one layer, thinning out from the middle.
  const glass = group(near)
  const turned: Rect[] = []
  for (let bx = FX - 16 * G; bx < FX + 16 * G; bx += G)
    for (let by = F; by < F + 8 * G; by += G)
      if (rand() < 0.75 - Math.hypot(bx - FX, (by - FY) * 2) / (18 * G)) turned.push([bx, by, G, G])
  sc.rects(glass, P.obsidian, turned)
  s.play(glass, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 700,
    delay: GLOW,
    easing: s.motion.ease.standard,
    fill: 'both',
  })
  const veinLayer = group(near)
  const light = part(s.cover, [0, 0, s.W, s.H], { bg: P.vein, z: 2, opacity: 0 })
  s.play(
    light,
    [
      { opacity: 0 },
      { opacity: 0.08, offset: 0.4 },
      { opacity: 0.22, offset: 0.7 },
      { opacity: 0 },
    ],
    { duration: 1500, delay: GLOW, easing: 'linear', fill: 'both' },
  )
  // The veins pulse, brighter each time, and dim once the buildings are down.
  s.play(
    veinLayer,
    [
      { opacity: 1 },
      { opacity: 0.55, offset: 0.2 },
      { opacity: 1, offset: 0.35 },
      { opacity: 0.65, offset: 0.5 },
      { opacity: 1, offset: 0.65 },
      { opacity: 0.3 },
    ],
    { duration: 1900, delay: GLOW, easing: 'linear', fill: 'forwards' },
  )
  return veinLayer
}

function build(s: Stage): number {
  const rand = seeded(29)
  const sc = scenery(s, { size: G, y0: F })
  range(s, sc, P.far, F, 180, 360)
  hills(s, sc, rand)
  const near = sc.layer(2, 14)
  const wall = buildings(s, sc, near, rand)
  const ground = floor(s, sc, near, rand)
  veins(s, sc, ground, wall, rand)
  // The dust of the fall rolls up and settles, and the wordmark is there under it.
  const smoke = dust(s, rand, P.dust)
  for (let n = 0; n < 24; n++)
    smoke.puff({
      x: -120 + rand() * 920,
      y: F - 10 - rand() * 160,
      size: 110 + rand() * 90,
      born: FALL + 120 + rand() * 450,
      life: 1000 + rand() * 300,
      dx: (rand() - 0.5) * 90,
      dy: -90 - rand() * 70,
      peak: 0.85,
      z: 2,
    })
  const mark = wholeMark(s, { z: 1, opacity: 0 })
  s.play(mark, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 600,
    delay: FALL + 520,
    easing: s.motion.ease.standard,
    fill: 'both',
  })
  const end = Math.max(FALL + 1250, smoke.gone() - 400)
  sc.done(Math.min(end, s.motion.cap))
  return end
}

export const opening: Opening = { pictures: [LOGO], build }
