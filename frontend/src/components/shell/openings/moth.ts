import sprite from '../../../assets/openings/moth.png'
import palette from '../../../assets/openings/palette.json'
import { WORDMARK } from '../../../lib/wordmark'
import {
  LOGO,
  LW,
  cellSlices,
  clamp01,
  fill,
  markSvg,
  part,
  pick,
  rings,
  seeded,
  share,
  showAt,
  svg,
  track,
  type Opening,
  type Rand,
  type Stage,
} from './stage'

/**
 * The M.O.T.H-90 crosses head-on from left to right, slows over the wordmark
 * and never stops. Four lasers under it weld the letters: each tip runs round
 * a letter's border, the letter glows white-hot and cools through orange and
 * red, and the wordmark is there underneath.
 */
const P = palette.moth
/** Where the craft flies, in units: over the wordmark's middle, above it. */
const LX = LW / 2
const LY = -140
/** The sprite's part of the traced front shot, in the shot's pixels, and the craft's width in units. */
const SX0 = 50
const SY0 = 195
const SW = 1776
const SH = 252
const MW = 1500
const MH = (MW * SH) / SW
/** The pass, the lasers' working time and the pause as a tip jumps to its next letter, in ms. */
const T = 2800
const L0 = 720
const L1 = 1700
const JUMP = 40
const SHOT = 45

type Pt = [number, number]
interface Pose {
  x: number
  y: number
  b: number
}

/** A box on the craft, from shot pixels x0, y0 to x1, y1. */
function onCraft(craft: Element, [x0, y0, x1, y1]: [number, number, number, number], bg = '') {
  const l = ((x0 - SX0) / SW) * 100
  const t = ((y0 - SY0) / SH) * 100
  return share(craft, [l, t, ((x1 - x0) / SW) * 100, ((y1 - y0) / SH) * 100], bg)
}

/** A rotor of radius r at x, y in shot pixels: two crossed blades that spin through the pass. */
function rotor(s: Stage, craft: Element, [x, y, r]: Pt3, i: number, bar: number, colour: string) {
  const rot = onCraft(craft, [x - r, y - r, x + r, y + r])
  const bt = (bar / (2 * r)) * 100
  share(rot, [0, 50 - bt / 2, 100, bt], colour)
  share(rot, [50 - bt / 2, 0, bt, 100], colour)
  const turn = i * 30 + (i % 2 ? -1 : 1) * 360 * 7
  s.play(rot, [{ transform: `rotate(${i * 30}deg)` }, { transform: `rotate(${turn}deg)` }], {
    duration: T,
    easing: 'linear',
  })
}
type Pt3 = [number, number, number]

/** The craft with its sprite, cockpit glass and rotors, flown through one pass. Returns its pose over time. */
function craft(s: Stage): (t: number) => Pose {
  const u = s.u
  const box = part(
    s.box,
    [
      Math.round((LX - MW / 2) * u),
      Math.round((LY - MH / 2) * u),
      Math.round(MW * u),
      Math.round(MH * u),
    ],
    { z: 4 },
  )
  // Glass behind the cockpit window, so one sees through the craft; the picture goes over it.
  onCraft(box, [932, 278, 1008, 314], P.glass)
  fill(box, { pic: { src: sprite, pixels: true } })
  const ducts: Pt3[] = [
    [927, 237, 19],
    [1020, 237, 18],
    [926, 366, 18],
    [1020, 368, 17],
  ]
  ducts.forEach((d, i) => rotor(s, box, d, i, 6, P.rotor))
  ;[
    [540, 404],
    [1390, 410],
  ].forEach(([x = 0, y = 0], i) => {
    onCraft(box, [x - 4, 380, x + 4, y], P.strut)
    rotor(s, box, [x, y, 34], i, 8, P.prop)
    onCraft(box, [x - 6, y - 6, x + 6, y + 6], P.hub)
  })
  // In fast, slow over the wordmark, out fast.
  const k = 0.9
  const X = s.W / 2 / u + MW * 0.55
  const xOf = (t: number) => {
    const q = clamp01(t / T)
    return X * (2 * (q + (k * Math.sin(2 * Math.PI * q)) / (2 * Math.PI)) - 1)
  }
  const vMax = (2 * X * (1 + k)) / T
  const pose = (t: number): Pose => {
    const q = clamp01(t / T)
    const v = (xOf(t + 12) - xOf(t - 12)) / 24 / vMax
    return { x: xOf(t), y: -40 * Math.cos(Math.PI * q) ** 2 + Math.sin(t / 260) * 3, b: 2.5 * v }
  }
  track(s, box, T, (t) => {
    const p = pose(t)
    return { transform: `translate(${p.x * u}px, ${p.y * u}px) rotate(${p.b}deg)` }
  })
  return pose
}

interface Letter {
  d: string
  pts: Pt[]
  len: number
  cx: number
  cy: number
}

/** Each letter's face with points every 2 units round its border, left to right. */
function letters(): Letter[] {
  return WORDMARK.faces
    .map(({ d }) => {
      const pts: Pt[] = []
      let len = 0
      for (const q of rings(d))
        q.forEach(([ax, ay], j) => {
          const [bx, by] = q[(j + 1) % q.length] ?? [ax, ay]
          const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 2))
          len += Math.hypot(bx - ax, by - ay)
          for (let m = 0; m < n; m++) pts.push([ax + ((bx - ax) * m) / n, ay + ((by - ay) * m) / n])
        })
      const cx = pts.reduce((a, q) => a + q[0], 0) / Math.max(1, pts.length)
      const cy = pts.reduce((a, q) => a + q[1], 0) / Math.max(1, pts.length)
      return { d, pts, len, cx, cy }
    })
    .sort((a, b) => a.cx - b.cx)
}

interface Weld {
  l: Letter
  t0: number
  du: number
}

/** The letter's border drawn by the tip, then the face white-hot, cooling through orange and red: three layers, each fading off the one below. */
function weld(s: Stage, [lines, melt]: [Element, Element], { l, t0, du }: Weld) {
  const e = t0 + du
  const line = svg(
    'path',
    { d: l.d, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 },
    lines,
  )
  s.play(line, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
    duration: du,
    delay: t0,
    easing: 'linear',
    fill: 'forwards',
  })
  s.play(line, [{ opacity: 1 }, { opacity: 0 }], {
    duration: 300,
    delay: e + 380,
    easing: 'linear',
    fill: 'forwards',
  })
  const layers: [string, number, number][] = [
    [P.red, 0.7, 1],
    [P.orange, 0.4, 0.7],
    [P.hot, 0.12, 0.4],
  ]
  for (const [colour, from, to] of layers) {
    const m = svg('path', { d: l.d, 'fill-rule': 'evenodd', fill: colour, opacity: 0 }, melt)
    s.play(
      m,
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, offset: from },
        { opacity: 0, offset: to },
        { opacity: 0 },
      ],
      { duration: 900, delay: e - 40, easing: 'linear' },
    )
  }
}

/** Where one laser's tip is at t: on its letters' borders in turn, jumping between them. */
function tipOf(plan: Weld[]) {
  const on = (w: Weld, f: number): Pt =>
    w.l.pts[
      Math.min(w.l.pts.length - 1, Math.max(0, Math.round(clamp01(f) * (w.l.pts.length - 1))))
    ] ?? [0, 0]
  return (t: number): Pt => {
    let j = 0
    while (j < plan.length - 1 && t >= (plan[j + 1]?.t0 ?? Infinity)) j++
    const w = plan[j]
    const next = plan[j + 1]
    if (!w) return [0, 0]
    if (t < w.t0) return on(w, 0)
    if (t <= w.t0 + w.du || !next) return on(w, (t - w.t0) / w.du)
    const a = on(w, 1)
    const b = on(next, 0)
    const q = (t - w.t0 - w.du) / JUMP
    return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]
  }
}

/** One laser: its beam from the emitter to the tip, a white-hot spot there, and sparks off the cut. */
function laser(s: Stage, rand: Rand, i: number, plan: Weld[], emitter: (t: number) => Pt) {
  const u = s.u
  const BW = Math.max(2, Math.round(5 * u))
  const SP = Math.max(2, Math.round(4 * u))
  const tip = tipOf(plan)
  const first = plan[0]?.t0 ?? L0
  const lastW = plan[plan.length - 1]
  const end = lastW ? lastW.t0 + lastW.du : L1
  const beam = part(s.box, [-BW / 2, 0, BW, Math.round(100 * u)], {
    bg: P.beam,
    z: 5,
    opacity: 0,
    origin: '50% 0',
  })
  const spot = part(s.box, [-BW * 1.5, -BW * 1.5, BW * 3, BW * 3], { bg: P.spot, z: 6, opacity: 0 })
  spot.style.boxShadow = `0 0 ${Math.round(10 * u)}px ${Math.round(4 * u)}px ${P.glow}`
  // The beam shoots out of its emitter onto the first letter and pulls back into it after the last.
  const reach = (t: number) =>
    Math.min(clamp01((t - first + SHOT) / SHOT), clamp01((end + SHOT - t) / SHOT))
  const flick = (t: number) => 0.85 + 0.15 * Math.sin(t / 17 + i)
  track(s, beam, T, (t) => {
    const f = 1 - (1 - reach(t)) ** 2
    const [ex, ey] = emitter(t)
    const [tx, ty] = tip(t)
    const len = Math.hypot(tx - ex, ty - ey) * f
    const turn = (-Math.atan2(tx - ex, ty - ey) * 180) / Math.PI
    return {
      transform: `translate(${ex * u}px, ${ey * u}px) rotate(${turn}deg) scaleY(${len / 100})`,
      opacity: f > 0.01 ? flick(t) : 0,
    }
  })
  track(s, spot, T, (t) => {
    const [tx, ty] = tip(t)
    return {
      transform: `translate(${tx * u}px, ${ty * u}px)`,
      opacity: reach(t) > 0.97 ? flick(t) : 0,
    }
  })
  for (let t = L0 + 20; t < end; t += 40) {
    const [x, y] = tip(t)
    const vx = (rand() - 0.5) * 160
    const vy = -40 - rand() * 100
    const life = 320 + rand() * 160
    const spark = part(s.box, [-SP / 2, -SP / 2, SP, SP], {
      bg: pick(rand, P.sparks),
      z: 6,
      opacity: 0,
    })
    const at = (f: number) => {
      const tt = (f * life) / 1000
      return `translate(${(x + vx * tt) * u}px, ${(y + vy * tt + 420 * tt * tt) * u}px)`
    }
    s.play(
      spark,
      [0, 0.33, 0.66, 1].map((f) => ({ offset: f, transform: at(f), opacity: f < 1 ? 1 : 0 })),
      { duration: life, delay: t, easing: 'linear', fill: 'forwards' },
    )
  }
}

function build(s: Stage): number {
  const rand = seeded(90)
  const pose = craft(s)
  // The four emitters, the two pods and the two bottom ducts, in units from the craft's middle.
  const EM = [
    [830, 404],
    [926, 392],
    [1020, 393],
    [1118, 404],
  ].map(([x = 0, y = 0]) => [((x - SX0) / SW - 0.5) * MW, ((y - SY0) / SH - 0.5) * MH])
  const emitter =
    (i: number) =>
    (t: number): Pt => {
      const p = pose(t)
      const r = (p.b * Math.PI) / 180
      const [ox = 0, oy = 0] = EM[i] ?? []
      return [
        LX + p.x + ox * Math.cos(r) - oy * Math.sin(r),
        LY + p.y + ox * Math.sin(r) + oy * Math.cos(r),
      ]
    }
  const root = markSvg(s, 3)
  const melt = svg('g', {}, root)
  const lines = svg(
    'g',
    {
      fill: 'none',
      stroke: P.weld,
      'stroke-width': 2.5,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    },
    root,
  )
  const all = letters()
  const per = Math.ceil(all.length / 4)
  const hits: [number, number, number][] = []
  for (let i = 0; i < 4; i++) {
    const mine = all.slice(i * per, (i + 1) * per).sort((a, b) => a.cy - b.cy || a.cx - b.cx)
    if (!mine.length) continue
    const speed = mine.reduce((a, l) => a + l.len, 0) / (L1 - L0 - JUMP * (mine.length - 1))
    let t0 = L0 + i * 30
    const plan = mine.map((l) => {
      const w = { l, t0, du: l.len / speed }
      t0 += w.du + JUMP
      return w
    })
    for (const w of plan) {
      weld(s, [lines, melt], w)
      for (const [x, y] of w.l.pts) hits.push([x, y, w.t0 + w.du])
    }
    laser(s, rand, i, plan, emitter(i))
  }
  // The wordmark's blocks come in under the cooling metal, each when the letter nearest it is welded.
  for (const c of cellSlices(s, 2)) {
    let bd = Infinity
    let bt = L1
    for (const [x, y, t] of hits) {
      const d = (x - c.x) ** 2 + (y - c.y) ** 2
      if (d < bd) {
        bd = d
        bt = t
      }
    }
    showAt(s, c.el, bt + 300, 260)
  }
  return T - 80
}

export const opening: Opening = { pictures: [LOGO, sprite], build }
