import palette from '../../../assets/openings/palette.json'
import { range, scenery, type Scenery } from './scenery'
import { dust } from './smoke'
import {
  LOGO,
  enter,
  group,
  part,
  seeded,
  seg,
  svg,
  track,
  type Opening,
  type Rand,
  type Rect,
  type Stage,
} from './stage'
import { wholeMark } from './mark'

/**
 * Tuff Tank: the hangar of Basis Amärika comes up out of the Erak desert, and
 * Ruslant's Tuff Tank, half its height, drives in from the left and fires
 * once, rolling back from the recoil. The shell goes off inside, the roof
 * comes off in one piece, a tyre bounces out of the right wall and rolls to
 * a stop, and a cloud of smoke climbs off the building; the wordmark is left
 * as it thins.
 */
const P = palette.tuff
const D = palette.erak
/** A block, in units: the scenery's snap grid. */
const G = 24
/** The desert floor, in units from the wordmark's top. */
const F = 520
/** The hangar's width in blocks and its left wall, centred under the wordmark so its smoke covers it. */
const HW = 34
const HX = 400 - (HW * G) / 2
/** The tank drives in over START to STOP and fires once, at SHOT. */
const START = 200
const STOP = 950
const SHOT = 1150
/** How long a shell takes from the muzzle to the wall. */
const FLIGHT = 90
const BOOM = SHOT + FLIGHT + 60
/** How far the recoil rolls the tank back, in units. */
const ROLL = 60

/** The tank sprite's size in pixels, each a quarter block, so it stands half as tall as the hangar. */
const TW = 60
const TH = 24
const TL = (TW * G) / 4

/**
 * The Tuff Tank from the side, drawn nose to the left as in the author's
 * sketch and mirrored to face right: the long main cannon at mid height, a
 * second one on top, the brick hull with its sandstone upper part
 * and machine window, and three dark-tyred wheels, one under the main gun and two
 * at the back. Its left edge is at x.
 */
function tank(s: Stage, parent: Element, x: number) {
  const u = s.u
  const w = Math.round(TL * u)
  const h = Math.round(((TH * G) / 4) * u)
  const el = part(parent, [Math.round(s.left + x * u), Math.round(s.top + F * u) - h, w, h])
  const root = svg(
    'svg',
    { viewBox: `0 0 ${TW} ${TH}`, width: w, height: h, 'shape-rendering': 'crispEdges' },
    el,
  )
  root.setAttribute('class', 'block')
  const paths: Record<string, string> = {}
  const px = (fill: string, list: Rect[]) => {
    for (const [bx, by, bw, bh] of list)
      paths[fill] = (paths[fill] ?? '') + `M${TW - bx - bw} ${by}h${bw}v${bh}h${-bw}z`
  }
  px(P.mud, [[22, 18, 34, 2]])
  px(P.brick, [[18, 12, 40, 6]])
  px(P.brickDark, [[18, 17, 40, 1]])
  px(P.body, [
    [22, 7, 34, 5],
    [44, 4, 12, 3],
  ])
  px(P.bodyDark, [[22, 11, 34, 1]])
  px(P.turret, [[44, 1, 8, 6]])
  px(P.turretDark, [[51, 1, 1, 6]])
  px(P.glass, [[33, 8, 7, 3]])
  px(P.lamp, [[47, 5, 2, 1]])
  px(P.barrel, [
    [14, 1, 32, 3],
    [0, 9, 30, 3],
  ])
  px(P.barrelDark, [
    [14, 3, 32, 1],
    [0, 11, 30, 1],
    [10, 9, 1, 3],
    [20, 9, 1, 3],
    [28, 1, 1, 3],
  ])
  for (const wx of [19, 46, 53]) {
    px(P.wheel, [
      [wx + 1, 18, 5, 6],
      [wx, 19, 7, 4],
    ])
    px(P.hub, [[wx + 2, 20, 2, 2]])
  }
  for (const [fill, d] of Object.entries(paths)) svg('path', { d, fill }, root)
  return el
}

/** The hangar from the side: posts, rows of green crates between stone bands, lit windows under the roof. Returns the roof. */
function hangar(s: Stage, sc: Scenery, l: Element) {
  const u = s.u
  const body = group(l, {
    origin: `${Math.round(s.left + (HX + (HW * G) / 2) * u)}px ${Math.round(s.top + F * u)}px`,
  })
  enter(s, body, 'grow', 260)
  const w = HW * G
  const row = (y: number, h: number): Rect => [HX, F - y * G, w, h * G]
  sc.rects(body, P.band, [row(1, 1), row(4, 1), row(7, 1)])
  sc.rects(body, P.crate, [row(3, 2), row(6, 2)])
  sc.rects(body, P.crateDark, [row(1.5, 0.5), row(4.5, 0.5)])
  sc.rects(body, P.frame, [row(9, 2)])
  const lights: Rect[] = []
  for (let k = 2; k < HW - 1; k += 3) lights.push([HX + k * G, F - 8.5 * G, G, G])
  sc.rects(body, P.light, lights)
  sc.rects(
    body,
    P.post,
    [0, 11, 22, HW - 1].map((k): Rect => [HX + k * G, F - 9 * G, G, 9 * G]),
  )
  // The roof, in rows of x from and to in blocks from the left wall, as one piece the blast lifts off.
  const roof = group(body)
  sc.rects(roof, P.beam, [
    [HX - G, F - 10 * G, (HW + 2) * G, G],
    [HX + 3 * G, F - 11 * G, (HW - 6) * G, G],
    [HX + 7 * G, F - 12 * G, (HW - 14) * G, G],
  ])
  sc.rects(roof, P.beamDark, [[HX - G, F - 10 * G, (HW + 2) * G, G / 2]])
  return roof
}

/** Fall speed, in units per ms each ms. */
const GRAV = 0.0024

/**
 * A tyre the blast throws out of the hangar's right wall at `from`: it flies,
 * bounces twice, rolls and stops. Hidden until it is thrown.
 */
function tyre(s: Stage, l: Element, from: number, total: number) {
  const u = s.u
  const D = 3 * G
  const size = Math.round(D * u)
  const el = part(l, [0, 0, size, size], { origin: '50% 50%' })
  // First in its layer, so it comes out from behind the hangar's wall.
  l.prepend(el)
  const root = svg(
    'svg',
    { viewBox: '0 0 8 8', width: size, height: size, 'shape-rendering': 'crispEdges' },
    el,
  )
  root.setAttribute('class', 'block')
  const d = (list: Rect[]) => list.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}z`).join('')
  svg(
    'path',
    {
      d: d([
        [2, 0, 4, 1],
        [1, 1, 6, 1],
        [0, 2, 8, 4],
        [1, 6, 6, 1],
        [2, 7, 4, 1],
      ]),
      fill: P.wheel,
    },
    root,
  )
  // The hub, and one bolt off its centre, so the roll shows.
  svg(
    'path',
    {
      d: d([
        [3, 3, 2, 2],
        [3, 1, 1, 1],
      ]),
      fill: P.hub,
    },
    root,
  )
  // Where it is at t ms: thrown up and out, bouncing at half its speed, then rolling to a stop.
  const at = (t: number) => {
    let x = HX + HW * G - G
    let y = F - 4 * G
    let vx = 0.5
    let vy = -0.55
    let a = 0
    for (let k = from; k < t; k += 4) {
      vy += GRAV * 4
      x += vx * 4
      y += vy * 4
      if (y > F - D / 2) {
        y = F - D / 2
        vy = Math.abs(vy) > 0.12 ? -Math.abs(vy) * 0.45 : 0
      }
      if (vy === 0) vx *= 0.985
      a += (vx * 4) / (D / 2)
    }
    return { x, y, a: (a * 180) / Math.PI }
  }
  track(s, el, total, (t) => {
    const { x, y, a } = at(t)
    return {
      opacity: t < from ? 0 : 1,
      transform: `translate(${Math.round(s.left + (x - D / 2) * u)}px, ${Math.round(s.top + (y - D / 2) * u)}px) rotate(${Math.round(a)}deg)`,
    }
  })
}

/** The far mountains, the dunes, the floor, then the hangar. Returns the near layer and the hangar's roof. */
function desert(s: Stage, sc: Scenery) {
  range(s, sc, D.far, F - 60, 130, 290)
  const far = sc.layer(0, 6)
  const dunes = group(far)
  enter(s, dunes, 'below', 120)
  const cols: Rect[] = []
  for (let x = Math.floor((sc.L0 - 2 * G) / G) * G; x < sc.R0 + 2 * G; x += G) {
    const t = Math.round((F - 80 - 40 * Math.sin(x / 170) - 16 * Math.sin(x / 61)) / G) * G
    cols.push([x, t, G, F + G - t])
  }
  sc.rects(dunes, D.dune, cols)
  const near = sc.layer(1, 12)
  const roof = hangar(s, sc, near)
  const ground = group(near)
  enter(s, ground, 'below', -100)
  const gx = Math.floor((sc.L0 - 160) / G) * G
  const gw = Math.ceil((sc.R0 - sc.L0 + 320) / G) * G
  sc.rects(ground, D.ground, [[gx, F, gw, Math.ceil((sc.B0 - F + 64) / G) * G]])
  sc.rects(ground, D.groundTop, [[gx, F, gw, G]])
  return { near, roof }
}

type Dust = ReturnType<typeof dust>

/** The shot: a flash at the muzzle and the shell across into the hangar. */
function fireShot(s: Stage, near: Element, muzzle: number, fire: Dust, smoke: Dust, rand: Rand) {
  const u = s.u
  const shellY = F - ((TH - 10.5) * G) / 4
  for (let n = 0; n < 3; n++)
    fire.puff({
      x: muzzle + 10 + n * 14,
      y: shellY,
      size: 36 + rand() * 20,
      born: SHOT + n * 15,
      life: 160 + rand() * 60,
      dx: 40,
      dy: -10,
      peak: 1,
      z: 3,
    })
  smoke.puff({
    x: muzzle + 30,
    y: shellY - 10,
    size: 70,
    born: SHOT + 40,
    life: 700,
    dx: 30,
    dy: -60,
    peak: 0.6,
    z: 2,
  })
  const shell = part(near, [0, 0, Math.round(G * 0.6 * u), Math.round(G * 0.35 * u)], {
    bg: P.shell,
  })
  // First in its layer, so it flies in behind the hangar's wall.
  near.prepend(shell)
  shell.style.opacity = '0'
  const px = (x: number) =>
    `translate(${Math.round(s.left + x * u)}px, ${Math.round(s.top + (shellY - G * 0.18) * u)}px)`
  s.play(
    shell,
    [
      { transform: px(muzzle), opacity: 1 },
      { transform: px(HX + 4 * G), opacity: 1 },
    ],
    // Seen only in flight: hidden before the shot and after it reaches the wall.
    { duration: FLIGHT + 40, delay: SHOT, easing: 'linear', fill: 'none' },
  )
}

/** The roof lifts off in one piece and tips while fire bursts up out of the hall. */
function blowRoof(s: Stage, roof: HTMLElement, fire: Dust, rand: Rand) {
  const u = s.u
  const mid = HX + (HW * G) / 2
  roof.style.transformOrigin = `${Math.round(s.left + mid * u)}px ${Math.round(s.top + (F - 11 * G) * u)}px`
  const lift = (k: number) => ({
    transform: `translate(${60 * k * u}px, ${(1000 * k * k - 800 * k) * u}px) rotate(${18 * k}deg)`,
    opacity: k < 0.5 ? 1 : Math.max(0, (0.8 - k) / 0.3),
    offset: k,
  })
  s.play(
    roof,
    Array.from({ length: 11 }, (_, i) => lift(i / 10)),
    { duration: 900, delay: BOOM, easing: 'linear', fill: 'forwards' },
  )
  for (let n = 0; n < 12; n++)
    fire.puff({
      x: mid + (rand() - 0.5) * HW * G * 0.8,
      y: F - 8 * G - rand() * 40,
      size: 80 + rand() * 60,
      born: BOOM + n * 15,
      life: 340 + rand() * 160,
      dx: (rand() - 0.5) * 60,
      dy: -150 - rand() * 100,
      peak: 1,
      z: 3,
    })
}

function build(s: Stage): number {
  const u = s.u
  const rand = seeded(41)
  const sc = scenery(s, { size: G, y0: F })
  const fire = dust(s, rand, D.fire)
  const smoke = dust(s, rand, D.smoke)
  const sand = dust(s, rand, P.sand)
  const { near, roof } = desert(s, sc)

  // The tank drives in from off the left edge, stops short of the hangar, and the shot rolls it back.
  const TX = HX - 6 * G - TL
  const muzzle = TX + TL
  const from = sc.L0 - TL - G
  const total = SHOT + 700
  const tk = tank(s, near, TX)
  const at = (t: number) => {
    const k = seg(t, START, STOP)
    const kick = t < SHOT ? 0 : ROLL * (1 - Math.exp(-(t - SHOT) / 140))
    return TX + (from - TX) * (1 - k) ** 2 - kick
  }
  track(s, tk, total, (t) => ({ transform: `translateX(${Math.round((at(t) - TX) * u)}px)` }), {
    fill: 'both',
  })
  for (let t = START + 40; t < STOP; t += 70)
    sand.puff({
      x: at(t) + 2 * G,
      y: F - G,
      size: 40 + rand() * 30,
      born: t,
      life: 600 + rand() * 200,
      dx: -30 - rand() * 30,
      dy: -30 - rand() * 20,
      peak: 0.6,
      z: 1,
    })

  fireShot(s, near, muzzle, fire, smoke, rand)

  blowRoof(s, roof, fire, rand)
  // A big cloud of smoke climbs off the hangar alone, and the wordmark is there when it thins.
  const cloud = BOOM + 60
  for (let qy = F - 9 * G; qy >= -20; qy -= 56)
    for (let qx = HX + G; qx <= HX + (HW - 1) * G; qx += 64)
      smoke.puff({
        x: qx + (rand() - 0.5) * 30,
        y: qy,
        size: 130 + rand() * 60,
        born: cloud + rand() * 140 + (F - 9 * G - qy) * 0.5,
        life: 1000 + rand() * 300,
        dx: (rand() - 0.5) * 40,
        dy: -170,
        peak: 0.95,
        z: 3,
      })
  const mark = wholeMark(s, { z: 1, opacity: 0 })
  s.play(mark, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 200,
    delay: cloud + 560,
    easing: 'linear',
    fill: 'both',
  })
  const end = Math.max(total + 400, BOOM + 900, smoke.gone() - 300)
  tyre(s, near, BOOM + 40, end)
  sc.done(Math.min(end, s.motion.cap))
  return end
}

export const opening: Opening = { pictures: [LOGO], build }
