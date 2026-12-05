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
  svg,
  track,
  type Opening,
  type Rand,
  type Stage,
} from './stage'
import { uncover } from './mark'

/**
 * The Loop: the camera rides along with a FUN GUS Park train through The
 * Loop, then stops with the wordmark above the track, its blocks coming up
 * as the train passes under them. The track draws itself along its path,
 * from the right of the first view and then ahead of the train; the loop
 * is traced round once it is in view, before the train gets to it; the cars fade in on it, and each support rises once the track above
 * it is drawn; the mushrooms grow out of the
 * ground, those in the first view from the middle out, and every later
 * mushroom and support comes in as the camera reaches it.
 */
const P = palette.loop
const RUN = 2300
const GO = 80
/** How long the track takes to draw across the first view, in ms, and how far it then stays ahead of the train, in cover widths. */
const DRAW = 420
const LEAD = 0.3
/** How long after the train reaches the loop the loop's tracing ends, in ms. */
const TRACED = 120

/** The track: in from the right, once round the loop, out to the left; all in px of the world. */
function course(s: Stage) {
  const { W, mh } = s
  const base = s.top + Math.round(mh * 1.5)
  const R = Math.round(mh * 1.25)
  const Lx = Math.round(W * 1.35)
  const sx = Lx + Math.round(W * 0.95)
  const ex = -Math.round(W * 0.7)
  const lead = W
  const run = sx + lead - Lx
  const loop = 2 * Math.PI * R
  const total = run + loop + (Lx - ex)
  // Four pieces, each drawn through its own mask, so the pen at the loop's
  // foot never shows the rails that meet there: the loop's way down or the
  // way out under it.
  const half = loop / 2
  const pieces = [
    { d: `M ${sx + lead} ${base} L ${Lx} ${base}`, from: 0, len: run },
    { d: `M ${Lx} ${base} A ${R} ${R} 0 1 1 ${Lx} ${base - 2 * R}`, from: run, len: half },
    { d: `M ${Lx} ${base - 2 * R} A ${R} ${R} 0 1 1 ${Lx} ${base}`, from: run + half, len: half },
    { d: `M ${Lx} ${base} L ${ex} ${base}`, from: run + loop, len: Lx - ex },
  ]
  /** The point s px along the track. */
  const pt = (at: number) => {
    const t = Math.max(0, Math.min(total, at))
    if (t <= run) return { x: sx + lead - t, y: base }
    if (t <= run + loop) {
      const a = Math.PI / 2 + (t - run) / R
      return { x: Lx + R * Math.cos(a), y: base - R + R * Math.sin(a) }
    }
    return { x: Lx - (t - run - loop), y: base }
  }
  return {
    base,
    ground: base + Math.round(mh * 1.15),
    R,
    Lx,
    sx,
    ex,
    lead,
    total,
    run,
    loopEnd: run + loop,
    pieces,
    pt,
  }
}
type Course = ReturnType<typeof course>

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

/** When the mushrooms in the first view start to grow, in ms: near and far. */
const GROW_NEAR = 100
const GROW_FAR = 250

/**
 * The ride: how far along the track the lead car is at t ms, the camera that
 * follows it, when the camera shows a place, and how far the track is drawn.
 */
function ride(s: Stage, c: Course) {
  const along = (t: number) => {
    const f = clamp01((t - GO) / RUN)
    return c.lead + (c.total - c.lead) * (0.9 * f + 0.1 * f * f)
  }
  // The camera keeps the lead car centred, half following it up the loop, then eases to a stop over the wordmark.
  const atMark = c.total - (s.W / 2 - c.ex)
  const D = s.W * 0.3
  const camAt = (at: number) =>
    at < atMark - D ? at : atMark - D * Math.exp(-(at - atMark + D) / D)
  const cam = (t: number) => {
    const p = c.pt(camAt(along(t)))
    return { x: s.W / 2 - p.x, y: (c.base - p.y) * 0.55 }
  }
  const arrive = arrival(s, (t) => cam(t).x, GO + RUN)
  // The track draws itself along its path ahead of the train: its drawn end
  // sweeps from the right edge of the first view to a little past the train,
  // once the cover's veil is half lifted, and keeps that lead. Once the whole
  // loop is in view it is traced round at its own pace, ending just after the
  // train reaches it, so the loop never waits for the train.
  const t0 = s.motion.page / 2
  const sweep = (t: number) => -s.W / 2 + (s.W / 2 + LEAD * s.W) * ez.out(seg(t, t0, t0 + DRAW))
  const when = (at: number) => {
    for (let t = 0; t <= GO + RUN; t += 10) if (along(t) >= at) return t
    return GO + RUN
  }
  const end = when(c.run) + TRACED
  const start = Math.min(when(c.run + c.R - s.W / 2), end - 200)
  const gain = Math.max(0, c.loopEnd + s.mh - along(end) - sweep(end))
  const ahead = (t: number) => sweep(t) + gain * ez.io(seg(t, start, end))
  /** How far along the track it is drawn at t ms. */
  const drawnTo = (t: number) => Math.min(c.total, along(t) + ahead(t))
  /** When the track at x on the straights is drawn, in ms. */
  const drawnAt = (x: number) => {
    const l = x >= c.Lx ? c.sx + c.lead - x : c.loopEnd + c.Lx - x
    for (let t = 0; t <= GO + RUN; t += 10) if (drawnTo(t) >= l) return t
    return GO + RUN
  }
  return { along, cam, arrive, drawnTo, drawnAt }
}
type Ride = ReturnType<typeof ride>

/** The park's giant mushrooms far off on the horizon in its one flat colour, and the near ground with its red and tan caps. */
function park(s: Stage, c: Course, r: Ride, rand: Rand) {
  const { W, H, mh } = s
  const span = c.sx - c.ex + 3 * W
  /** A mushroom of its own standing at x on a layer moving at k of the camera, growing from the ground as it comes in. */
  const mushroom = (l: Element, x: number, k: number, first: number) => {
    const g = group(l, { origin: `${Math.round(x)}px ${c.ground}px`, z: 1 })
    const at = r.arrive(x, k, first)
    if (at < Infinity) enter(s, g, 'grow', at)
    return g
  }
  const far = part(s.cover, [0, 0, W, H], { z: 0 })
  const horizon = c.ground - mh * 0.35
  // The horizon and the ground rise from below first.
  const back = group(far)
  enter(s, back, 'below', 60)
  box(back, [c.ex - W, horizon, span, H * 2], P.horizon, 0, false)
  for (let x = c.ex - W * 0.5; x < c.sx + W * 2; x += mh * (1.1 + rand() * 0.9)) {
    const z = mh * (0.5 + rand() * 0.5)
    const top = horizon - z * (0.9 + rand() * 0.8)
    const m = mushroom(far, x, 0.4, GROW_FAR)
    box(m, [x - z * 0.08, top, z * 0.16, c.ground - top], P.horizon, 1, false)
    box(m, [x - z / 2, top - z * 0.28, z, z * 0.3], P.horizon, 1, false)
    box(m, [x - z * 0.32, top - z * 0.46, z * 0.64, z * 0.2], P.horizon, 1, false)
  }
  const world = part(s.cover, [0, 0, W, H], { z: 1 })
  // The ground stands in front of the coaster, which rises from behind it.
  const ground = group(world, { z: 3 })
  enter(s, ground, 'below', 0)
  box(ground, [c.ex - W, c.ground, span, H * 2], P.ground, 0, false)
  box(ground, [c.ex - W, c.ground, span, Math.max(2, mh * 0.06)], P.groundTop, 0, false)
  for (let x = c.ex - W * 0.4; x < c.sx + W * 1.6; x += mh * (0.7 + rand() * 0.8)) {
    if (Math.abs(x - c.Lx) < c.R * 1.1) continue
    const z = mh * (0.32 + rand() * 0.3)
    const stem = mh * (0.25 + rand() * 0.45)
    const cap = c.ground - stem
    const m = mushroom(world, x, 1, GROW_NEAR)
    box(m, [x - z * 0.1, cap, z * 0.2, stem], P.stem, 1)
    if (rand() < 0.55) {
      box(m, [x - z / 2, cap - z * 0.42, z, z * 0.44], P.red, 1)
      box(m, [x - z * 0.32, cap - z * 0.62, z * 0.64, z * 0.22], P.red, 1)
      for (const [fx, fy] of [
        [-0.3, -0.3],
        [0.12, -0.2],
        [-0.05, -0.55],
      ] as const) {
        box(m, [x + fx * z, cap + fy * z, z * 0.12, z * 0.12], P.spot, 2, false)
      }
    } else {
      box(m, [x - z * 0.62, cap - z * 0.2, z * 1.24, z * 0.2], P.tan, 1)
    }
  }
  return { far, world }
}

/** Square blue supports from the track down to the ground, and the frame under the loop. */
function supports(s: Stage, c: Course, r: Ride, frame: Element) {
  const { W, mh } = s
  /** One support, rising from behind the ground once the track above it is drawn and in view. */
  const support = (x: number) => {
    const g = svg('g', {}, frame)
    const at = Math.max(r.arrive(x, 1, -Infinity), r.drawnAt(x) - s.motion.page / 2)
    if (at < Infinity) enter(s, g, 'below', at)
    return g
  }
  const sw = Math.max(3, Math.round(mh * 0.07))
  const post = (x: number) => {
    const g = support(x)
    svg(
      'rect',
      { x: x - sw / 2, y: c.base, width: sw, height: c.ground - c.base, fill: P.support },
      g,
    )
    const edge = Math.max(1, sw * 0.3)
    svg(
      'rect',
      {
        x: x + sw / 2 - edge,
        y: c.base,
        width: edge,
        height: c.ground - c.base,
        fill: P.supportShade,
      },
      g,
    )
  }
  for (let x = c.ex; x <= c.sx + W; x += Math.round(mh * 0.9))
    if (Math.abs(x - c.Lx) >= c.R * 1.05) post(x)
  const under = support(c.Lx)
  for (const dx of [-c.R * 0.55, c.R * 0.55]) {
    const y = c.base - c.R * 0.2
    svg(
      'line',
      {
        x1: c.Lx + dx,
        y1: y,
        x2: c.Lx + dx * 1.5,
        y2: c.ground,
        stroke: P.support,
        'stroke-width': sw,
      },
      under,
    )
  }
  svg(
    'rect',
    { x: c.Lx - sw / 2, y: c.base, width: sw, height: c.ground - c.base, fill: P.support },
    under,
  )
}

/** Square blue supports down to the ground, a frame under the loop, and the rails on their bed. */
function rails(s: Stage, c: Course, r: Ride, world: Element) {
  const { W, H, mh } = s
  const layer = () => {
    const e = svg('svg', { width: W, height: H }, world)
    e.setAttribute('class', 'absolute top-0 left-0 block overflow-visible')
    e.style.zIndex = '2'
    return e
  }
  const frame = layer()
  const root = layer()
  // A pen along each piece of the track draws the mask its rails show through.
  const pieces = c.pieces.map(({ d, from, len }, k) => {
    const mask = svg(
      'mask',
      {
        id: `loop-drawn-${k}`,
        maskUnits: 'userSpaceOnUse',
        x: c.ex - W,
        y: -2 * H,
        width: c.sx + 3 * W - c.ex,
        height: 5 * H,
      },
      root,
    )
    const pen = svg(
      'path',
      { d, fill: 'none', stroke: palette.mask.white, 'stroke-dasharray': `${len} ${len}` },
      mask,
    )
    const drawn = (t: number) => Math.max(0, Math.min(len, r.drawnTo(t) - from))
    track(s, pen, GO + RUN, (t) => ({ strokeDashoffset: `${len - drawn(t)}` }), { fill: 'both' })
    return { d, pen, rail: svg('g', { mask: `url(#loop-drawn-${k})` }, root) }
  })
  supports(s, c, r, frame)
  const tw = Math.max(6, Math.round(mh * 0.11))
  const bed = Math.round(tw * 0.55)
  const ties = `${Math.max(2, Math.round(tw * 0.35))} ${Math.round(tw * 0.9)}`
  for (const { d, pen, rail } of pieces) {
    pen.setAttribute('stroke-width', String(tw * 2))
    svg('path', { d, fill: 'none', stroke: P.rail, 'stroke-width': tw }, rail)
    svg('path', { d, fill: 'none', stroke: P.bed, 'stroke-width': bed }, rail)
    svg(
      'path',
      { d, fill: 'none', stroke: P.tie, 'stroke-width': bed, 'stroke-dasharray': ties },
      rail,
    )
  }
  return tw
}

/**
 * Three yellow cars facing left, riding on top of the rail, inside the loop.
 * Each rides on two wheel sets a chord apart; the cars are spaced so their
 * inner corners just clear each other where the loop fans them in.
 */
function train(s: Stage, c: Course, world: Element, tw: number, along: (t: number) => number) {
  const cw = Math.round(s.mh * 0.5)
  const ch = Math.round(s.mh * 0.26)
  const cb = cw * 0.6
  const inner = c.R * Math.cos(Math.asin(cb / 2 / c.R)) - tw / 2 - ch
  const gap = Math.ceil(2 * c.R * Math.atan(cw / 2 / inner) + s.mh * 0.04)
  // The cars fade in once the track under them is drawn.
  const riders = group(world, { z: 2 })
  s.play(riders, [{ opacity: 0 }, { opacity: 1 }], {
    duration: s.motion.page,
    delay: s.motion.page / 2 + DRAW / 3,
    easing: s.motion.ease.standard,
    fill: 'backwards',
  })
  const lift = ch * 0.5 + tw * 0.5
  for (let k = 0; k < 3; k++) {
    const car = box(riders, [0, 0, cw, ch], P.car, 3)
    box(car, [0, ch * 0.66, cw, ch * 0.34], P.skirt, 0, false)
    box(car, [cw * 0.22, 0, cw * 0.56, ch * 0.26], P.seat, 0, false)
    for (const f of [0.12, 0.72])
      box(car, [cw * f, ch * 0.92, cw * 0.16, ch * 0.2], P.wheel, 0, false)
    if (k === 0) box(car, [0, ch * 0.1, cw * 0.1, ch * 0.56], P.nose, 0, false)
    // The angle is unwrapped against the last frame's, so the car never spins the long way round.
    let prev = 0
    track(
      s,
      car,
      GO + RUN,
      (t) => {
        const at = along(t) - k * gap
        const q = c.pt(at + cb / 2)
        const r = c.pt(at - cb / 2)
        const dx = q.x - r.x
        const dy = q.y - r.y
        const n = Math.hypot(dx, dy) || 1
        let a = (Math.atan2(dy, dx) * 180) / Math.PI - 180
        a += 360 * Math.round((prev - a) / 360)
        prev = a
        const x = (q.x + r.x) / 2 + (-dy / n) * lift - cw / 2
        const y = (q.y + r.y) / 2 + (dx / n) * lift - ch / 2
        return { transform: `translate(${x}px, ${y}px) rotate(${a}deg)` }
      },
      { fill: 'both' },
    )
  }
}

function build(s: Stage): number {
  const c = course(s)
  const r = ride(s, c)
  const { along, cam } = r
  const { far, world } = park(s, c, r, seeded(57))
  const tw = rails(s, c, r, world)
  track(s, world, GO + RUN, (t) => ({ transform: `translate(${cam(t).x}px, ${cam(t).y}px)` }), {
    fill: 'both',
  })
  track(
    s,
    far,
    GO + RUN,
    (t) => ({ transform: `translate(${cam(t).x * 0.4}px, ${cam(t).y * 0.3}px)` }),
    {
      fill: 'both',
    },
  )
  train(s, c, world, tw, along)
  // The wordmark stands above the track at the end of the ride.
  world.appendChild(s.box)
  s.box.style.zIndex = '4'
  const pass: [number, number][] = []
  for (let t = GO; t <= GO + RUN; t += 10) {
    const at = along(t)
    if (at > c.loopEnd) pass.push([c.pt(at).x, t])
  }
  const passes = (x: number) => pass.find(([px]) => px <= x)?.[1] ?? GO + RUN
  uncover(s, (t) => (t < GO ? Infinity : c.pt(Math.max(c.loopEnd, along(t))).x), GO + RUN)
  return Math.max(GO + RUN - 200, passes(s.left) + 600)
}

export const opening: Opening = { pictures: [LOGO], build }
