import palette from '../../../assets/openings/palette.json'
import {
  LOGO,
  cellSlices,
  clamp01,
  enter,
  group,
  part,
  seeded,
  showAt,
  svg,
  track,
  type Opening,
  type Rand,
  type Stage,
} from './stage'

/**
 * The Loop: the camera rides along with a FUN GUS Park train through The
 * Loop, then stops with the wordmark above the track, its blocks coming up
 * as the train passes under them. The mushrooms in the first view grow out of
 * the ground, the near ones first, from the middle out.
 */
const P = palette.loop
const RUN = 2300
const GO = 80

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
  const d = `M ${sx + lead} ${base} L ${Lx} ${base} A ${R} ${R} 0 1 1 ${Lx} ${base - 2 * R} A ${R} ${R} 0 1 1 ${Lx} ${base} L ${ex} ${base}`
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
    loopEnd: run + loop,
    d,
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

/** When the mushrooms in the first view start to grow, in ms: near, far, and later by distance from the middle per px. */
const GROW_NEAR = 0
const GROW_FAR = 200
const GROW_SPREAD = 0.35

/** The park's giant mushrooms far off on the horizon, and the near ground with its red and tan caps. */
function park(s: Stage, c: Course, rand: Rand) {
  const { W, H, mh } = s
  const span = c.sx - c.ex + 3 * W
  /** A mushroom of its own standing at x; one in the first view, whose middle is at mid, grows from the ground at `at` ms on. */
  const mushroom = (l: Element, x: number, mid: number, at: number) => {
    const g = group(l, { origin: `${Math.round(x)}px ${c.ground}px`, z: 1 })
    const off = Math.abs(x - mid)
    if (off < W / 2 + mh) enter(s, g, 'grow', at + off * GROW_SPREAD)
    return g
  }
  // The first view's middle on each layer: the far one moves at 0.4 of the camera.
  const nearMid = c.sx
  const farMid = W / 2 - 0.4 * (W / 2 - c.sx)
  const far = part(s.cover, [0, 0, W, H], { z: 0 })
  const horizon = c.ground - mh * 0.35
  box(far, [c.ex - W, horizon, span, H * 2], P.horizon, 0, false)
  for (let x = c.ex - W * 0.5; x < c.sx + W * 2; x += mh * (1.1 + rand() * 0.9)) {
    const z = mh * (0.5 + rand() * 0.5)
    const top = horizon - z * (0.9 + rand() * 0.8)
    const m = mushroom(far, x, farMid, GROW_FAR)
    box(m, [x - z * 0.08, top, z * 0.16, c.ground - top], P.farStem, 1, false)
    box(m, [x - z / 2, top - z * 0.28, z, z * 0.3], P.farCap, 1, false)
    box(m, [x - z * 0.32, top - z * 0.46, z * 0.64, z * 0.2], P.farCap, 1, false)
  }
  const world = part(s.cover, [0, 0, W, H], { z: 1 })
  box(world, [c.ex - W, c.ground, span, H * 2], P.ground, 0, false)
  box(world, [c.ex - W, c.ground, span, Math.max(2, mh * 0.06)], P.groundTop, 0, false)
  for (let x = c.ex - W * 0.4; x < c.sx + W * 1.6; x += mh * (0.7 + rand() * 0.8)) {
    if (Math.abs(x - c.Lx) < c.R * 1.1) continue
    const z = mh * (0.32 + rand() * 0.3)
    const stem = mh * (0.25 + rand() * 0.45)
    const cap = c.ground - stem
    const m = mushroom(world, x, nearMid, GROW_NEAR)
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

/** Square blue supports down to the ground, a frame under the loop, and the rails on their bed. */
function rails(s: Stage, c: Course, world: Element) {
  const { W, H, mh } = s
  const root = svg('svg', { width: W, height: H }, world)
  root.setAttribute('class', 'absolute top-0 left-0 block overflow-visible')
  root.style.zIndex = '2'
  const sw = Math.max(3, Math.round(mh * 0.07))
  const post = (x: number) => {
    svg(
      'rect',
      { x: x - sw / 2, y: c.base, width: sw, height: c.ground - c.base, fill: P.support },
      root,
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
      root,
    )
  }
  for (let x = c.ex; x <= c.sx + W; x += Math.round(mh * 0.9))
    if (Math.abs(x - c.Lx) >= c.R * 1.05) post(x)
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
      root,
    )
  }
  svg(
    'rect',
    { x: c.Lx - sw / 2, y: c.base, width: sw, height: c.ground - c.base, fill: P.support },
    root,
  )
  const tw = Math.max(6, Math.round(mh * 0.11))
  const bed = Math.round(tw * 0.55)
  svg('path', { d: c.d, fill: 'none', stroke: P.rail, 'stroke-width': tw }, root)
  svg('path', { d: c.d, fill: 'none', stroke: P.bed, 'stroke-width': bed }, root)
  const ties = `${Math.max(2, Math.round(tw * 0.35))} ${Math.round(tw * 0.9)}`
  svg(
    'path',
    { d: c.d, fill: 'none', stroke: P.tie, 'stroke-width': bed, 'stroke-dasharray': ties },
    root,
  )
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
  const lift = ch * 0.5 + tw * 0.5
  for (let k = 0; k < 3; k++) {
    const car = box(world, [0, 0, cw, ch], P.car, 3)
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
  const { far, world } = park(s, c, seeded(57))
  const tw = rails(s, c, world)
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
  let last = 0
  for (const cell of cellSlices(s, 3)) {
    const t = passes(s.left + cell.x * s.u)
    last = Math.max(last, t)
    showAt(s, cell.el, t, 160)
  }
  return Math.max(GO + RUN - 200, last + 600)
}

export const opening: Opening = { pictures: [LOGO], build }
