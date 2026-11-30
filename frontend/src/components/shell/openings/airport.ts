import palette from '../../../assets/openings/palette.json'
import {
  LOGO,
  arrival,
  cellSlices,
  clamp01,
  enter,
  ez,
  group,
  part,
  seeded,
  seg,
  showAt,
  spawnPuff,
  track,
  type Opening,
  type Rand,
  type Stage,
} from './stage'

/**
 * Citadel Airport: the camera follows a biplane coming in from the right as it
 * lands on the runway on its copper wall, rolls out and taxis past the
 * control tower, and the wordmark above the runway lights a column at a time
 * as the plane passes under it. The far hills rise first; the tower, the
 * terminal and the trees come up as the camera reaches them.
 */
const P = palette.airport
const RUN = 2300
/** When the wheels touch the runway, and how long the plane takes to slow to a taxi, in ms. */
const TOUCH = 820
const SLOW = 700
/** The air speed against the taxi speed. */
const AIR = 3.2
/** The glide slope, height per px flown. */
const SLOPE = 0.11

/** A block in px with flat shading unless told not to. */
const box = (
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
function flight(s: Stage) {
  const base = s.top + Math.round(s.mh * 1.5)
  const taxi = s.W / 2000
  const air = taxi * AIR
  const speed = (t: number) =>
    t < TOUCH ? air : air + (taxi - air) * ez.io(seg(t, TOUCH, TOUCH + SLOW))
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
  const high = air * TOUCH * SLOPE
  const height = (t: number) => high * Math.pow(clamp01((TOUCH - t) / TOUCH), 1.6)
  /** Nose down along the glide, up for the flare just before the wheels touch; a positive angle lifts the nose. */
  const pitch = (t: number) => {
    const sink = (high * 1.6 * Math.pow(clamp01((TOUCH - t) / TOUCH), 0.6)) / TOUCH
    const flare = seg(t, TOUCH - 260, TOUCH - 60) * (1 - seg(t, TOUCH + 40, TOUCH + 260))
    return (-Math.atan(sink / air) * 180 * 0.6) / Math.PI + 3 * flare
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
    ground: base + Math.round(s.mh * 0.95),
    at,
    height,
    pitch,
    cam,
    start: at(0),
    touch: at(TOUCH),
    end,
  }
}
type Flight = ReturnType<typeof flight>

/** Far stepped hills, rising from below first. */
function hills(s: Stage, f: Flight, rand: Rand) {
  const far = part(s.cover, [0, 0, s.W, s.H], { z: 0 })
  const g = group(far)
  enter(s, g, 'below', 0)
  const step = s.mh * 0.22
  const horizon = f.base + s.mh * 0.1
  for (let x = f.end - s.W; x < f.start * 0.4 + s.W * 1.5; x += s.mh * (0.9 + rand() * 1.1)) {
    const w = s.mh * (1.4 + rand() * 1.6)
    const tiers = 2 + Math.floor(rand() * 3)
    const bg = rand() < 0.5 ? P.hill : P.hillFar
    for (let i = 0; i < tiers; i++) {
      const inset = (w * i) / (tiers * 2.2)
      box(g, [x + inset, horizon - step * (i + 1), w - 2 * inset, step + 1], bg, 0, false)
    }
  }
  box(g, [f.end - s.W * 2, horizon, f.start + s.W * 4, s.H * 2], P.hillFar, 0, false)
  return far
}

/** The runway on its copper wall, the ground below, and the jungle trees in front of the wall. */
function runway(
  s: Stage,
  f: Flight,
  world: Element,
  arrive: ReturnType<typeof arrival>,
  rand: Rand,
) {
  const { mh } = s
  const L = f.end - s.W * 1.2
  const R = f.start + s.W
  const deck = Math.max(4, Math.round(mh * 0.1))
  box(world, [f.end - s.W * 2, f.ground, f.start + s.W * 4, s.H * 2], P.ground, 1, false)
  box(
    world,
    [f.end - s.W * 2, f.ground, f.start + s.W * 4, Math.max(2, mh * 0.05)],
    P.groundTop,
    1,
    false,
  )
  box(world, [L, f.base, R - L, f.ground - f.base], P.wall, 1)
  box(world, [L, f.base + deck, R - L, Math.max(2, mh * 0.04)], P.wallTop, 1, false)
  const seam = Math.max(1, Math.round(mh * 0.015))
  for (let x = L + mh * 0.3; x < R; x += mh * 0.3)
    box(world, [x, f.base + deck, seam, f.ground - f.base - deck], P.wallSeam, 1, false)
  box(world, [L, f.base, R - L, deck], P.deck, 1, false)
  box(world, [L, f.base, R - L, Math.max(2, deck * 0.3)], P.deckTop, 1, false)
  for (let x = L + mh * 0.2; x < R; x += mh * 0.7)
    box(world, [x, f.base, mh * 0.28, Math.max(2, deck * 0.3)], P.dash, 1, false)
  // Jungle trees in front of the wall, each growing from the ground as the camera comes to it.
  for (let x = L + mh * 0.4; x < R + s.W; x += mh * (0.8 + rand() * 1.2)) {
    const z = mh * (0.45 + rand() * 0.35)
    const trunk = mh * (0.35 + rand() * 0.3)
    const g = group(world, { origin: `${Math.round(x)}px ${f.ground}px`, z: 4 })
    const at = arrive(x, 1, 120)
    if (at < Infinity) enter(s, g, 'grow', at)
    box(g, [x - z * 0.08, f.ground - trunk, z * 0.16, trunk], P.trunk, 0)
    box(g, [x - z / 2, f.ground - trunk - z * 0.55, z, z * 0.6], P.leaves, 0)
    box(g, [x - z * 0.32, f.ground - trunk - z * 0.8, z * 0.64, z * 0.3], P.leavesDark, 0)
  }
}

/** The copper terminal behind the runway and its control tower beside the wordmark, rising as the camera comes to them. */
function terminal(s: Stage, f: Flight, world: Element, arrive: ReturnType<typeof arrival>) {
  const { mh } = s
  const tx = s.left + s.mw + s.W * 0.07
  const rise = (x: number, first: number) => {
    const g = group(world, { origin: `${Math.round(x)}px ${f.base}px`, z: 0 })
    const at = arrive(x, 1, first)
    if (at < Infinity) enter(s, g, 'grow', at)
    return g
  }
  const hall = rise(tx + mh * 0.8, 200)
  const top = f.base - mh * 0.55
  box(hall, [tx - mh * 0.7, top, mh * 3, f.base - top], P.copper, 0)
  box(hall, [tx - mh * 0.55, top + mh * 0.14, mh * 2.7, mh * 0.18], P.glass, 0, false)
  box(hall, [tx - mh * 0.75, top - mh * 0.06, mh * 3.1, mh * 0.08], P.copperShade, 0, false)
  const tower = rise(tx, 280)
  const cab = s.top + mh * 0.05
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
 * The biplane, facing left, drawn round its wheels' foot so it pitches about
 * them: cream with copper trim, two wings on struts, a spinning propeller.
 */
function plane(s: Stage, f: Flight, world: Element) {
  const q = (s.mh * 1.1) / 20
  const g = group(world, { origin: '0 0', z: 3 })
  // Every piece is placed from the wheels' foot: x from the nose's tip at -10q, y up from the foot at -10.4q.
  const at = (x: number, y: number, w: number, h: number, bg: string, shade = true) =>
    box(g, [(x - 10) * q, (y - 10.4) * q, w * q, h * q], bg, 0, shade)
  at(2, 4, 15, 3, P.plane)
  at(13, 4.5, 6, 1.6, P.plane, false)
  at(16.5, 1.5, 2.5, 3, P.trim)
  at(15, 4.8, 4.5, 0.6, P.trim, false)
  at(8, 3.4, 2.2, 0.7, P.seat, false)
  at(1.2, 3.8, 1.8, 3.2, P.trim)
  at(5, 0.8, 0.4, 3.2, P.strut, false)
  at(11, 0.8, 0.4, 3.2, P.strut, false)
  at(4, 0, 8, 0.8, P.plane, false)
  at(4, 0.6, 8, 0.25, P.trim, false)
  at(4.5, 6.4, 7, 0.7, P.plane, false)
  at(6, 7, 0.4, 2, P.strut, false)
  at(8.6, 7, 0.4, 2, P.strut, false)
  at(5.6, 8.6, 1.8, 1.8, P.wheel, false)
  at(8.2, 8.6, 1.8, 1.8, P.wheel, false)
  at(17.4, 6, 0.4, 1.4, P.strut, false)
  const prop = at(0.6, 1.5, 0.5, 8, P.prop, false)
  prop.style.transformOrigin = '50% 50%'
  track(s, prop, RUN, (t) => ({ transform: `scaleY(${0.3 + 0.7 * Math.abs(Math.sin(t / 18))})` }), {
    fill: 'both',
  })
  track(
    s,
    g,
    RUN,
    (t) => ({
      transform: `translate(${f.at(t)}px, ${f.base - f.height(t)}px) rotate(${f.pitch(t)}deg)`,
    }),
    { fill: 'both' },
  )
}

function build(s: Stage): number {
  const rand = seeded(31)
  const f = flight(s)
  const arrive = arrival(s, (t) => f.cam(t).x, RUN)
  const far = hills(s, f, rand)
  const world = part(s.cover, [0, 0, s.W, s.H], { z: 1 })
  terminal(s, f, world, arrive)
  runway(s, f, world, arrive, rand)
  plane(s, f, world)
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
  let last = 0
  for (const cell of cellSlices(s, 3)) {
    const t = passes(s.left + cell.x * s.u)
    last = Math.max(last, t)
    showAt(s, cell.el, t, 160)
  }
  return Math.max(RUN - 200, last + 600)
}

export const opening: Opening = { pictures: [LOGO], build }
