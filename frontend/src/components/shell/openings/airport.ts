import palette from '../../../assets/openings/palette.json'
import {
  LOGO,
  arrival,
  clamp01,
  enter,
  ez,
  group,
  part,
  seeded,
  seg,
  spawnPuff,
  track,
  type Opening,
  type Rand,
  type Rect,
  type Stage,
} from './stage'
import { uncover } from './mark'

/**
 * Citadel Airport: the camera follows the Bamboo Expedition coming in from
 * the top right as it lands on the runway on its copper wall, rolls out and taxis
 * past the control tower, and the wordmark above the runway lights a column at a time
 * as the plane passes under it. The far hills rise first; the Wet Lands'
 * stone columns behind them, the tower, the terminal and the trees come up as
 * the camera reaches them.
 */
/** The colours an island's airport is drawn in: the Citadel's, or another island's with the same keys. */
type Colours = Omit<typeof palette.airport, 'trunk' | 'leaves' | 'leavesDark'>

/** What changes from one island to the next: its colours, its far landmarks and what grows in front of the runway wall. */
export interface Isle {
  P: Colours
  /**
   * Draws the far landscape across the reach of the far layer above the
   * horizon: what rises first into `g`, and each landmark into the group
   * `col(x)` hands it, which rises as the camera comes to x.
   */
  far: (
    g: Element,
    col: (x: number) => Element,
    reach: number,
    horizon: number,
    s: Stage,
    rand: Rand,
  ) => void
  /**
   * Draws the airport by the runway at x, the right of the wordmark, its foot
   * on the runway at `base`: each building into the group `rise(x, first)`
   * hands it, which grows as the camera comes to x.
   */
  hall: (rise: (x: number, first: number) => Element, x: number, base: number, mh: number) => void
  /** One plant in front of the wall, growing from the ground at x. */
  plant: (g: Element, x: number, ground: number, mh: number, rand: Rand) => void
  /** The plane that lands, facing left, drawn into g about its wheels' foot at 0, 0. */
  craft: (s: Stage, g: Element) => void
  /** How the plane comes in: from where, as fractions of the cover right and up, down what glide slope (height per px flown), nosed down how far in degrees. */
  approach: { from: [number, number]; slope: number; dive: number }
}
const RUN = 2300
/** When the wheels touch the runway, in ms, and when the plane starts and stops slowing to a taxi, from then. */
const TOUCH = 820
const SLOW = [-180, 1000] as const
/** How long the plane takes to come in from the top right into its glide, in ms. */
const ENTRY = 900
/** The air speed against the taxi speed. */
const AIR = 3.2

/** A block in px with flat shading unless told not to. */
export const box = (
  parent: Element,
  [x, y, w, h]: [number, number, number, number],
  bg: string,
  z = 0,
  shade = true,
) =>
  part(parent, [Math.round(x), Math.round(y), Math.round(w), Math.round(h)], {
    bg,
    z,
    shade: shade ? [w, h] : undefined,
  })

/**
 * The flight, in px of the world: where the plane is at t ms (its wheels'
 * x, and their height over the runway), its pitch, and the camera that
 * follows it and comes to rest with the wordmark in its place.
 */
function flight(s: Stage, { from, slope, dive }: Isle['approach']) {
  const base = s.top + Math.round(s.mh * 2.1)
  const taxi = s.W / 2000
  const air = taxi * AIR
  const speed = (t: number) => air + (taxi - air) * ez.io(seg(t, TOUCH + SLOW[0], TOUCH + SLOW[1]))
  // The plane ends past the wordmark's left edge; its track is summed back from there.
  const end = s.left - s.W * 0.3
  const xs: number[] = []
  let x = end
  for (let t = RUN; t >= 0; t -= 10) {
    xs.push(x)
    x += speed(t) * 10
  }
  xs.reverse()
  const at = (t: number) => xs[Math.min(xs.length - 1, Math.max(0, Math.round(t / 10)))] ?? end
  const high = air * TOUCH * slope
  const height = (t: number) => high * Math.pow(clamp01((TOUCH - t) / TOUCH), 1.6)
  // It comes in from off the cover, slowing into its glide.
  const t0 = s.motion.page / 2
  const away = (t: number) => 1 - ez.out(seg(t, t0, t0 + ENTRY))
  const entry = (t: number) => ({ x: away(t) * s.W * from[0], y: -away(t) * s.H * from[1] })
  /** Nose down along the way in and the glide, levelling out as the sink rate falls, level from touchdown on (the author, 2026-11-30); a positive angle lifts the nose. */
  const pitch = (t: number) => {
    const sink = (high * 1.6 * Math.pow(clamp01((TOUCH - t) / TOUCH), 0.6)) / TOUCH
    return (-Math.atan(sink / air) * 180 * 0.6) / Math.PI - dive * away(t)
  }
  const D = s.W * 0.25
  const follow = (q: number) => (q > D ? q : D * Math.exp((q - D) / D))
  const rest = follow(end - s.W / 2)
  const cam = (t: number) => ({
    x: rest - follow(at(t) - s.W / 2),
    y: height(t) * 0.55,
  })
  return {
    base,
    ground: base + Math.round(s.mh * 0.4),
    at,
    height,
    pitch,
    entry,
    cam,
    start: at(0),
    touch: at(TOUCH),
    end,
  }
}
type Flight = ReturnType<typeof flight>
type Arrive = ReturnType<typeof arrival>

/** Far stepped hills, rising from below first, and a few of the Wet Lands' stone columns, each rising as the camera comes to it. */
function hills(s: Stage, isle: Isle, f: Flight, arrive: Arrive, rand: Rand) {
  const { P } = isle
  const far = part(s.cover, [0, 0, s.W, s.H], { z: 0 })
  const g = group(far)
  enter(s, g, 'below', 0)
  const horizon = f.base + s.mh * 0.1
  // The far layer moves at 0.4 of the camera, so this much of it comes past.
  const reach = s.W + 0.4 * (f.start - s.W / 2)
  const col = (x: number) => {
    const g = group(far)
    const at = arrive(x, 0.4, 60)
    if (at < Infinity) enter(s, g, 'below', at)
    return g
  }
  isle.far(g, col, reach, horizon, s, rand)
  box(g, [-s.mh, horizon, reach + 2 * s.mh, s.H - horizon], P.hillFar, 0, false)
  return far
}

/**
 * A stone column w wide from the foot up to top, stepped wider towards the
 * foot, with the Ravana Ruins' bushes on its top, all one flat silhouette in
 * the far hills' colour.
 */
function spire(l: Element, cx: number, foot: number, w: number, top: number, rand: Rand) {
  const h = foot - top
  const flat = (r: Rect) => box(l, r, CITADEL.hillFar, 0, false)
  for (const [f, k] of [
    [0, 0.72],
    [0.22, 0.86],
    [0.5, 1],
  ] as const)
    flat([cx - (w * k) / 2, top + f * h, w * k, h * (1 - f)])
  for (let j = 0; j < 7; j++) {
    const z = w * (0.45 + rand() * 0.45)
    const x = cx - w / 2 + rand() * (w - z * 0.6) - z * 0.2
    flat([x, top - z * 0.45 + rand() * w * 0.08, z, z * 0.6])
  }
}

/** The runway on its wall, the ground below, and the plants in front of the wall. */
function runway(s: Stage, isle: Isle, f: Flight, world: Element, arrive: Arrive, rand: Rand) {
  const { mh } = s
  const { P } = isle
  // Only what the camera passes is built: from the final view's left edge to the first view's right.
  const L = -mh
  const E = f.start + s.W / 2 + mh
  const deck = Math.max(4, Math.round(mh * 0.1))
  // The ground, the wall and the runway rise from below first.
  const ground = group(world, { z: 1 })
  enter(s, ground, 'below', 0)
  box(ground, [L, f.ground, E - L, s.H - f.ground], P.ground, 0, false)
  box(ground, [L, f.ground, E - L, Math.max(2, mh * 0.05)], P.groundTop, 0, false)
  box(ground, [L, f.base, E - L, f.ground - f.base], P.wall, 0)
  box(ground, [L, f.base + deck, E - L, Math.max(2, mh * 0.04)], P.wallTop, 0, false)
  const seam = Math.max(1, Math.round(mh * 0.015))
  for (let x = L + mh * 0.3; x < E; x += mh * 0.3)
    box(ground, [x, f.base + deck, seam, f.ground - f.base - deck], P.wallSeam, 0, false)
  box(ground, [L, f.base, E - L, deck], P.deck, 0, false)
  box(ground, [L, f.base, E - L, Math.max(2, deck * 0.3)], P.deckTop, 0, false)
  for (let x = L + mh * 0.2; x < E; x += mh * 0.7)
    box(ground, [x, f.base, mh * 0.28, Math.max(2, deck * 0.3)], P.dash, 0, false)
  // Plants in front of the wall, each growing from the ground as the camera comes to it.
  for (let x = L + mh * 0.4; x < E; x += mh * (2.2 + rand() * 2)) {
    const g = group(world, { origin: `${Math.round(x)}px ${f.ground}px`, z: 4 })
    const at = arrive(x, 1, 120)
    if (at < Infinity) enter(s, g, 'grow', at)
    isle.plant(g, x, f.ground, mh, rand)
  }
}

/** The copper terminal behind the runway and its control tower beside the wordmark, rising as the camera comes to them. */
function terminal(s: Stage, isle: Isle, f: Flight, world: Element, arrive: Arrive) {
  const rise = (x: number, first: number) => {
    const g = group(world, { origin: `${Math.round(x)}px ${f.base}px`, z: 0 })
    const at = arrive(x, 1, first)
    if (at < Infinity) enter(s, g, 'grow', at)
    return g
  }
  isle.hall(rise, s.left + s.mw + s.W * 0.07, f.base, s.mh)
}

/** The Citadel's copper terminal and its control tower. */
function citadelHall(
  rise: (x: number, first: number) => Element,
  tx: number,
  base: number,
  mh: number,
) {
  const P = CITADEL
  const f = { base }
  const hall = rise(tx + mh * 0.8, 200)
  const top = f.base - mh * 0.55
  box(hall, [tx - mh * 0.7, top, mh * 3, f.base - top], P.copper, 0)
  box(hall, [tx - mh * 0.55, top + mh * 0.14, mh * 2.7, mh * 0.18], P.glass, 0, false)
  box(hall, [tx - mh * 0.75, top - mh * 0.06, mh * 3.1, mh * 0.08], P.copperShade, 0, false)
  const tower = rise(tx, 280)
  const cab = f.base - mh * 1.9
  const sw = mh * 0.34
  box(tower, [tx - sw / 2, cab + mh * 0.45, sw, f.base - cab - mh * 0.45], P.copper, 0)
  for (let y = cab + mh * 0.7; y < f.base - mh * 0.2; y += mh * 0.32)
    box(tower, [tx - sw * 0.18, y, sw * 0.36, mh * 0.12], P.window, 0, false)
  box(tower, [tx - mh * 0.4, cab + mh * 0.1, mh * 0.8, mh * 0.36], P.cab, 0)
  box(tower, [tx - mh * 0.34, cab + mh * 0.15, mh * 0.68, mh * 0.2], P.glass, 0, false)
  box(tower, [tx - mh * 0.46, cab, mh * 0.92, mh * 0.12], P.roof, 0)
  box(tower, [tx - mh * 0.3, cab - mh * 0.08, mh * 0.6, mh * 0.1], P.roof, 0)
}

/**
 * A painter for a plane drawn in its own units of q px: a box at x, y, w, h
 * of them, where ax, ay is the wheels' foot the plane pitches about.
 */
export const painter =
  (g: Element, q: number, ax: number, ay: number) =>
  (x: number, y: number, w: number, h: number, bg: string, shade = true) =>
    box(g, [(x - ax) * q, (y - ay) * q, w * q, h * q], bg, 0, shade)

/** A propeller's blur, flicking in height as it turns. */
export function spin(s: Stage, prop: HTMLElement) {
  prop.style.transformOrigin = '50% 50%'
  track(s, prop, RUN, (t) => ({ transform: `scaleY(${0.3 + 0.7 * Math.abs(Math.sin(t / 18))})` }), {
    fill: 'both',
  })
}

/**
 * The Bamboo Expedition, facing left: a bamboo body and wings, thick copper
 * struts with crossed bracing wires, a copper nose, a maroon cockpit frame
 * and a pale tail.
 */
function bamboo(s: Stage, g: Element) {
  const P = CITADEL
  const q = (s.mh * 1.2) / 20
  const at = painter(g, q, 10, 10.8)
  /** A bracing wire from x0, y0 to x1, y1. */
  const wire = (x0: number, y0: number, x1: number, y1: number) => {
    const e = at(x0, y0, Math.hypot(x1 - x0, y1 - y0), 0.3, P.brace, false)
    e.style.transformOrigin = '0 50%'
    e.style.transform = `rotate(${(Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI}deg)`
  }
  at(15, 4, 2.5, 2.5, P.plane)
  at(16, 1.5, 3, 2.6, P.tail)
  at(17, 2, 1.2, 1.2, P.trimLight, false)
  at(15, 4.2, 5, 0.8, P.tail, false)
  at(1.5, 3.5, 14, 4, P.plane)
  at(1.5, 3.5, 14, 0.5, P.planeLight, false)
  at(1.5, 6.6, 14, 0.9, P.planeDark, false)
  at(9, 2.2, 2, 1.3, P.cockpit, false)
  wire(5.2, 1.6, 11.5, 6.2)
  wire(5.2, 6.2, 11.5, 1.6)
  at(4, 1, 1.2, 6.5, P.trim)
  at(11.5, 1, 1, 6.5, P.trim)
  at(2, 0, 13, 1, P.plane)
  at(2, 0, 13, 0.3, P.planeLight, false)
  at(2.5, 7.5, 11, 0.8, P.planeLight)
  at(0.6, 3, 1.6, 5, P.trim)
  at(5, 8.3, 0.4, 1.4, P.wheel, false)
  at(7.6, 8.3, 0.4, 1.4, P.wheel, false)
  at(4.4, 8.8, 2, 2, P.wheel)
  at(7, 8.8, 2, 2, P.wheel)
  at(17.2, 6.5, 0.8, 0.8, P.wheel, false)
  spin(s, at(0, 0.6, 0.6, 9.4, P.prop, false))
}

/** The island's plane, pitching about its wheels' foot as it flies the landing. */
function plane(s: Stage, isle: Isle, f: Flight, world: Element) {
  const g = group(world, { origin: '0 0', z: 3 })
  isle.craft(s, g)
  track(
    s,
    g,
    RUN,
    (t) => ({
      transform: `translate(${f.at(t) + f.entry(t).x}px, ${f.base - f.height(t) + f.entry(t).y}px) rotate(${f.pitch(t)}deg)`,
    }),
    { fill: 'both' },
  )
}

/** The landing at an island's airport. */
export const landing =
  (isle: Isle) =>
  (s: Stage): number => {
    const rand = seeded(31)
    const f = flight(s, isle.approach)
    const arrive = arrival(s, (t) => f.cam(t).x, RUN)
    const far = hills(s, isle, f, arrive, rand)
    const world = part(s.cover, [0, 0, s.W, s.H], { z: 1 })
    terminal(s, isle, f, world, arrive)
    runway(s, isle, f, world, arrive, rand)
    plane(s, isle, f, world)
    track(s, world, RUN, (t) => ({ transform: `translate(${f.cam(t).x}px, ${f.cam(t).y}px)` }), {
      fill: 'both',
    })
    track(
      s,
      far,
      RUN,
      (t) => ({ transform: `translate(${f.cam(t).x * 0.4}px, ${f.cam(t).y * 0.3}px)` }),
      { fill: 'both' },
    )
    // The wordmark hangs above the runway, and dust kicks up where the wheels touch.
    world.appendChild(s.box)
    s.box.style.zIndex = '2'
    const foot = (x: number, y: number) => [(x - s.left) / s.u, (y - s.top) / s.u + 20] as const
    for (const dx of [0, s.mh * 0.12]) spawnPuff(s, ...foot(f.touch + dx, f.base), TOUCH)
    const passes = (x: number) => {
      for (let t = 0; t <= RUN; t += 10) if (f.at(t) <= x) return t
      return RUN
    }
    uncover(s, f.at, RUN)
    return Math.max(RUN - 200, passes(s.left) + 600)
  }

const CITADEL = palette.airport

/** The Citadel's own island: the Wet Lands' stone columns far off and jungle trees before the wall. */
const citadel: Isle = {
  P: CITADEL,
  craft: bamboo,
  approach: { from: [0.6, 0.7], slope: 0.11, dive: 12 },
  far: (g, col, reach, horizon, { mh }, rand) => {
    for (const k of [0.12, 0.42, 0.63, 0.9]) {
      const x = reach * k + (rand() - 0.5) * mh
      spire(
        col(x),
        x,
        horizon,
        mh * (0.6 + rand() * 0.3),
        horizon - mh * (1.3 + rand() * 0.6),
        rand,
      )
    }
    const step = mh * 0.22
    for (let x = -mh * 2; x < reach + mh; x += mh * (0.9 + rand() * 1.1)) {
      const w = mh * (1.4 + rand() * 1.6)
      const tiers = 2 + Math.floor(rand() * 3)
      for (let i = 0; i < tiers; i++) {
        const inset = (w * i) / (tiers * 2.2)
        box(
          g,
          [x + inset, horizon - step * (i + 1), w - 2 * inset, step + 1],
          CITADEL.hillFar,
          0,
          false,
        )
      }
    }
  },
  hall: citadelHall,
  plant: (g, x, ground, mh, rand) => {
    const z = mh * (0.45 + rand() * 0.35)
    const trunk = mh * (0.2 + rand() * 0.2)
    box(g, [x - z * 0.08, ground - trunk, z * 0.16, trunk], CITADEL.trunk, 0)
    box(g, [x - z / 2, ground - trunk - z * 0.55, z, z * 0.6], CITADEL.leaves, 0)
    box(g, [x - z * 0.32, ground - trunk - z * 0.8, z * 0.64, z * 0.3], CITADEL.leavesDark, 0)
  },
}

export const opening: Opening = { pictures: [LOGO], build: landing(citadel) }
