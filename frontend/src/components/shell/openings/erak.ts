import palette from '../../../assets/openings/palette.json'
import { paint, shatter, type Paint } from './debris'
import { range, scenery, type Scenery } from './scenery'
import { dust } from './smoke'
import {
  LOGO,
  enter,
  group,
  part,
  seeded,
  svg,
  track,
  type Opening,
  type Rand,
  type Rect,
  type Stage,
} from './stage'
import { wholeMark } from './mark'

/**
 * Erak raid: a desert village of sandstone houses comes up out of the sand at
 * dusk, three green jets from Basis Amärika pass high over it in a soft
 * swoop from the right, and their bombs fall on the houses as they pass. The
 * smoke gathers into one cloud over the village, and the wordmark is left as
 * it thins.
 */
const P = palette.erak
/** A block, in units: the scenery's snap grid. */
const G = 24
/** The village's floor, in units from the wordmark's top. */
const F = 520
/** A jet's length and height in units, drawn from a 150 by 44 sprite, and its formation: how far behind the lead and at what height. */
const JS = 1.7
const JL = 150 * JS
const JH = 44 * JS
const WING = [
  [0, 60],
  [200, -40],
  [330, 160],
] as const
const START = 200
const RUN = 1150
/** The lead jet's lowest point, in units, over x = DIP, and how sharply its path curves. */
const LOW = -200
const DIP = 380
const CURVE = 0.0003
const GRAV = 0.0021

/** The houses, x and width and wall height in blocks, and whether one is bombed. */
const HOUSES = [
  [-330, 6, 4, false],
  [-150, 7, 5, true],
  [60, 6, 4, true],
  [250, 7, 4, false],
  [530, 7, 5, true],
  [740, 6, 4, true],
  [930, 7, 5, true],
  [1150, 6, 4, false],
] as const

/** A red sandstone house, as at Basis Ruslant, wb by hb blocks with a darker trim and a flat roof, maybe a second storey, at x. */
function house(x: number, wb: number, hb: number, rand: Rand): Paint {
  const top = F - hb * G
  const door = x + Math.floor(wb / 2) * G
  const wall: Rect[] = [[x, top, wb * G, hb * G]]
  const trim: Rect[] = [
    [x - G, top - G, (wb + 2) * G, G],
    [x, F - G, wb * G, G],
  ]
  const dark: Rect[] = [[x + (wb - 2) * G, top + G, G, G]]
  const lit = rand() < 0.5
  if (hb > 4) {
    const ux = x + 2 * G
    wall.push([ux, top - 4 * G, (wb - 4) * G, 3 * G])
    trim.push([ux - G, top - 5 * G, (wb - 2) * G, G])
    dark.push([ux + G, top - 3 * G, G, G])
  }
  return [
    [P.wall, wall],
    [P.trim, trim],
    [P.door, [[door, F - 3 * G, G, 2 * G]]],
    [P.window, dark],
    [lit ? P.lamp : P.window, [[x + G, top + G, G, G]]],
  ]
}

/** The far dunes, the sand floor in front of all, and the village, each part coming up in turn. Returns each bombed house: its groups, centre and roof. */
function village(s: Stage, sc: Scenery, rand: Rand) {
  const u = s.u
  range(s, sc, P.far, F - 60, 130, 290)
  const far = sc.layer(0, 6)
  const dunes = group(far)
  enter(s, dunes, 'below', 140)
  const cols: Rect[] = []
  for (let x = sc.L0 - 2 * G; x < sc.R0 + 2 * G; x += G) {
    const t = Math.round((F - 70 - 40 * Math.sin(x / 160) - 16 * Math.sin(x / 53)) / G) * G
    cols.push([x, t, G, F + G - t])
  }
  sc.rects(dunes, P.dune, cols)
  const near = sc.layer(1, 14)
  const origin = (x: number) => `${Math.round(s.left + x * u)}px ${Math.round(s.top + F * u)}px`
  const grow = (l: Element, x: number, at: number) => {
    const g = group(l, { origin: origin(x) })
    enter(s, g, 'grow', at)
    return g
  }
  const targets: { g: HTMLElement; look: Paint; cx: number; wb: number }[] = []
  for (const [x, wb, hb, hit] of HOUSES) {
    const cx = x + (wb * G) / 2
    const at = 200 + Math.abs(cx - 400) * 0.3 + rand() * 80
    const g = grow(near, cx, at)
    const look = house(x, wb, hb, seeded(Math.abs(x) + 7))
    if (hit) targets.push({ g, look, cx, wb })
    else paint(sc, g, look)
  }
  // A well and a few cacti between the houses.
  const well = grow(near, 473, 420)
  sc.rects(well, P.cobble, [[425, F - 2 * G, 4 * G, 2 * G]])
  sc.rects(well, P.post, [
    [425, F - 5 * G, G, 3 * G],
    [425 + 3 * G, F - 5 * G, G, 3 * G],
  ])
  sc.rects(well, P.cut, [[425, F - 6 * G, 4 * G, G]])
  for (const [x, h, arm] of [
    [-460, 4, true],
    [215, 3, false],
    [710, 2, false],
    [1270, 4, true],
  ] as const) {
    const c = grow(near, x, 300 + rand() * 300)
    sc.rects(c, P.cactus, [[x, F - h * G, G, h * G]])
    if (arm)
      sc.rects(c, P.cactus, [
        [x + G, F - 3 * G, G, G],
        [x + 2 * G, F - 4 * G, G, 2 * G],
      ])
  }
  const ground = group(near)
  enter(s, ground, 'below', -100)
  const gx = Math.floor((sc.L0 - 160) / G) * G
  const gw = Math.ceil((sc.R0 - sc.L0 + 320) / G) * G
  sc.rects(ground, P.ground, [[gx, F, gw, Math.ceil((sc.B0 - F + 64) / G) * G]])
  sc.rects(ground, P.groundTop, [[gx, F, gw, G]])
  return { near, targets }
}

/** A jet in Basis Amärika's green, facing left, as an SVG in its own units. */
function jet(s: Stage, z: number) {
  const u = s.u
  const box = part(s.cover, [0, 0, Math.round(JL * u), Math.round(JH * u)], { z })
  const host = svg(
    'svg',
    {
      width: Math.round(JL * u),
      height: Math.round(JH * u),
      viewBox: '0 0 150 44',
      'shape-rendering': 'crispEdges',
    },
    box,
  )
  host.setAttribute('class', 'block overflow-visible')
  const paint = (fill: string, list: Rect[]) =>
    svg(
      'path',
      { fill, d: list.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}z`).join('') },
      host,
    )
  paint(P.jet, [
    [0, 22, 6, 6],
    [6, 20, 8, 10],
    [14, 18, 126, 12],
    [118, 4, 14, 14],
    [124, 0, 10, 4],
  ])
  paint(P.jetLight, [
    [14, 18, 104, 3],
    [118, 4, 6, 14],
  ])
  paint(P.jetDark, [
    [14, 27, 126, 3],
    [52, 22, 10, 6],
    [62, 28, 52, 6],
    [72, 34, 32, 4],
    [120, 26, 24, 5],
  ])
  paint(P.glass, [
    [22, 14, 26, 5],
    [28, 11, 14, 3],
  ])
  paint(P.exhaust, [[140, 20, 6, 8]])
  const flame = svg('g', {}, host)
  svg('path', { fill: P.flame, d: 'M146 21h10v6h-10z' }, flame)
  svg('path', { fill: P.flameHot, d: 'M146 22h6v4h-6z' }, flame)
  return { box, flame }
}

type Dust = ReturnType<typeof dust>

/** The bomb goes off on the ground at `aim` at `hit`: the house crumbles, its pieces thrown out from the crater, a fireball bursts and smoke climbs. */
function burst(
  s: Stage,
  sc: Scenery,
  h: ReturnType<typeof village>['targets'][number],
  aim: number,
  hit: number,
  fire: Dust,
  smoke: Dust,
  rand: Rand,
) {
  shatter(s, sc, h.g, h.look, rand, { x: aim, y: F, at: hit, floor: F, block: G, head: 0 })
  for (let n = 0; n < 6; n++) {
    fire.puff({
      x: aim + (rand() - 0.5) * h.wb * G * 0.6,
      y: F - 40 - rand() * 60,
      size: 60 + rand() * 50,
      born: hit + n * 25,
      life: 380 + rand() * 160,
      dx: (rand() - 0.5) * 60,
      dy: -30 - rand() * 40,
      peak: 1,
      z: 3,
    })
  }
  for (let n = 0; n < 7; n++) {
    smoke.puff({
      x: h.cx + (rand() - 0.5) * h.wb * G,
      y: F - 30 - rand() * 50,
      size: 90 + rand() * 60,
      born: hit + 80 + n * 60,
      life: 1000 + rand() * 400,
      dx: -20 - rand() * 50,
      dy: -90 - rand() * 60,
      peak: 0.85,
      z: 2,
    })
  }
}

/** The smoke rises into one cloud over the wordmark from `cloud` ms, and the wordmark is there when it thins. */
function cloudOver(s: Stage, smoke: Dust, rand: Rand, cloud: number) {
  for (let qy = -60; qy <= 280; qy += 56)
    for (let qx = -100; qx <= 900; qx += 64) {
      smoke.puff({
        x: qx + (rand() - 0.5) * 30,
        y: qy + 70,
        size: 120 + rand() * 60,
        born: cloud + rand() * 200 + (280 - qy) * 0.5,
        life: 1100 + rand() * 300,
        dx: (rand() - 0.5) * 40,
        dy: -170,
        peak: 0.95,
        z: 3,
      })
    }
  const mark = wholeMark(s, { z: 1, opacity: 0 })
  s.play(mark, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 200,
    delay: cloud + 620,
    easing: 'linear',
    fill: 'both',
  })
}

/** A bomb from its release at drop until it lands at hit, keeping the jet's speed V along and falling under gravity. */
function dropBomb(
  s: Stage,
  px: (x: number, y: number) => string,
  {
    x0,
    y0,
    vy,
    fall,
    drop,
    hit,
    V,
  }: Record<'x0' | 'y0' | 'vy' | 'fall' | 'drop' | 'hit' | 'V', number>,
) {
  const u = s.u
  const bomb = part(s.cover, [0, 0, Math.round(28 * u), Math.round(10 * u)], { bg: P.bomb, z: 2 })
  part(bomb, [Math.round(22 * u), Math.round(-3 * u), Math.round(7 * u), Math.round(16 * u)], {
    bg: P.bomb,
  })
  track(
    s,
    bomb,
    hit + 24,
    (t) => {
      const k = Math.max(0, Math.min(fall, t - drop))
      const x = x0 - V * k - 14
      const y = y0 + vy * k + (GRAV * k * k) / 2
      return {
        transform: `${px(x, y)} rotate(${-55 * (k / fall)}deg)`,
        opacity: t < drop || t > hit ? 0 : 1,
      }
    },
    { fill: 'both' },
  )
}

function build(s: Stage): number {
  const u = s.u
  const rand = seeded(31)
  const sc = scenery(s, { size: G, y0: F })
  const { targets } = village(s, sc, rand)
  const fire = dust(s, rand, P.fire)
  const smoke = dust(s, rand, P.smoke)
  const from = sc.R0 + 60
  const V = (sc.R0 - sc.L0 + JL + 260 + 400) / RUN
  const lead = (t: number) => from - Math.max(0, t - START) * V
  const total = START + RUN
  const px = (x: number, y: number) =>
    `translate(${Math.round(s.left + x * u)}px, ${Math.round(s.top + y * u)}px)`
  /** The swoop: a jet's height over x, and its slope, which pitches it. */
  const height = (x: number, y: number) => LOW + y - CURVE * (x - DIP) ** 2
  const slope = (x: number) => -2 * CURVE * (x - DIP)
  const jets = WING.map(([dx, y], j) => {
    const { box, flame } = jet(s, 5 + j)
    box.style.transformOrigin = '50% 50%'
    track(
      s,
      box,
      total,
      (t) => {
        const x = lead(t) + dx + JL / 2
        return {
          transform: `${px(lead(t) + dx, height(x, y) - JH / 2)} rotate(${(Math.atan(slope(x)) * 180) / Math.PI}deg)`,
        }
      },
      { fill: 'both' },
    )
    s.play(flame, [{ opacity: 1 }, { opacity: 0.55 }, { opacity: 1 }], {
      duration: 120,
      iterations: Math.ceil(total / 120),
      easing: 'linear',
    })
    return { dx, y }
  })
  let impacts = 0
  targets.forEach((h, i) => {
    // Each bomb lands on the ground just in front of its house's middle.
    const aim = h.cx + (i % 2 ? -1 : 1) * G
    /** A bomb let go at t from under jet j: it keeps the jet's speed, along and down, and gravity takes it from there. */
    const release = (t: number, j: { dx: number; y: number }) => {
      const x0 = lead(t) + j.dx + JL * 0.4
      const y0 = height(x0, j.y) + JH * 0.2
      const vy = -slope(x0) * V
      const fall = (Math.sqrt(vy * vy + 2 * GRAV * Math.max(0, F - G - y0)) - vy) / GRAV
      return { x0, y0, vy, fall, lands: x0 - V * fall }
    }
    // The two upper jets carry the bombs; a house the first jet to reach it is already past goes to the next one, so every bomb is seen leaving a jet on the cover.
    const order = [jets[i % 2], jets[1 - (i % 2)], jets[2]].filter((j) => j !== undefined)
    let drop = START
    let j = order[0] ?? { dx: 0, y: 60 }
    for (const c of order) {
      let t = START
      while (t < total && release(t, c).lands > aim) t += 4
      if (release(t, c).x0 < sc.R0 - G && t < total) {
        drop = t
        j = c
        break
      }
    }
    const { x0, y0, vy, fall } = release(drop, j)
    const hit = drop + fall
    impacts = Math.max(impacts, hit)
    dropBomb(s, px, { x0, y0, vy, fall, drop, hit, V })
    burst(s, sc, h, aim, hit, fire, smoke, rand)
  })
  const cloud = impacts - 150
  cloudOver(s, smoke, rand, cloud)
  const end = Math.max(total + 400, impacts + 900, smoke.gone() - 300)
  sc.done(Math.min(end, s.motion.cap))
  return end
}

export const opening: Opening = { pictures: [LOGO], build }
