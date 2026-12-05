import stahlstern from '../../../assets/openings/stahlstern.png'
import palette from '../../../assets/openings/palette.json'
import {
  LH,
  LOGO,
  LW,
  fill,
  part,
  pick,
  seeded,
  type Opening,
  type Rand,
  type Stage,
} from './stage'
import { CELL, CELLS, settle, slice } from './mark'

/**
 * Rocket: the Stahlstern crosses the screen on a diagonal through the
 * wordmark's middle and leaves a trail of block smoke; where it crosses the
 * wordmark the smoke hangs as a cloud and thins out onto it.
 */
const P = palette.rocket
const RUN = 1100
const START = 40
/** The rocket, in units: 47 by 21 blocks, larger than the wordmark. */
const RW = 980
const RH = (RW * 21) / 47
const BAND = 80
const CX = LW / 2
const CY = LH / 2

interface Cloud {
  x: number
  y: number
  r: number
  /** When it is thick enough over a point to hide it. */
  t: number
  gone: number
}

/** The path, in units: through the wordmark's middle, rising left to right, and the axes along and across it. */
function path(s: Stage) {
  const slope = ((-0.42 * s.H) / s.W) * (s.mw / s.mh) * (LH / LW) * 2.2
  const a = Math.atan(slope)
  const x0 = -(s.left / s.u) - 1000
  const x1 = (s.W - s.left) / s.u + 1000
  const nx = -Math.sin(a)
  const ny = Math.cos(a)
  return {
    slope,
    deg: (a * 180) / Math.PI,
    x0,
    x1,
    nx,
    ny,
    yAt: (x: number) => CY + (x - CX) * slope,
    at: (x: number) => START + (RUN * (x - x0)) / (x1 - x0),
    perp: (x: number, y: number) => (x - CX) * nx + (y - CY) * ny,
    along: (x: number, y: number) => (x - CX) * ny - (y - CY) * nx,
  }
}
type Path = ReturnType<typeof path>

interface Billow {
  /** Its place and size, in units. */
  at: [x: number, y: number, size: number]
  /** Where it is born, from its place, in units: at the nozzle. */
  from: [number, number]
  born: number
  /** How long it holds before it thins, and its whole life, in ms. */
  hold: number
  life: number
  /** How far it drifts, in px, how much of that it has drifted when it starts to thin, and its scale then and at the end. */
  drift: [number, number]
  half: number
  grow: [number, number]
  peak: number
}

/** One square puff of smoke: born at the nozzle, billowing out to its place, drifting and thinning out. */
function puff(s: Stage, rand: Rand, b: Billow) {
  const u = s.u
  const [x, y, size] = b.at
  const e = part(
    s.box,
    [
      Math.round((x - size / 2) * u),
      Math.round((y - size / 2) * u),
      Math.round(size * u),
      Math.round(size * u),
    ],
    { bg: pick(rand, P.smoke), z: 2, opacity: 0 },
  )
  const [dx, dy] = b.drift
  const start = `translate(${b.from[0] * u}px, ${b.from[1] * u}px) scale(.6)`
  const mid = `translate(${dx * b.half}px, ${dy * b.half}px) scale(${b.grow[0]})`
  s.play(
    e,
    [
      { opacity: b.peak, transform: start, easing: s.motion.ease.out },
      { opacity: b.peak, transform: mid, offset: b.hold / b.life },
      { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(${b.grow[1]})` },
    ],
    { duration: b.life, delay: b.born, easing: 'linear', fill: 'forwards' },
  )
  return e
}

/** A narrow trail behind the nozzle, its core burning gold as it leaves the thrusters. */
function trail(s: Stage, rand: Rand, p: Path, clouds: Cloud[]) {
  const u = s.u
  const vis0 = -(s.left / u) - BAND
  const vis1 = (s.W - s.left) / u + BAND
  for (let x = Math.max(p.x0 + 40, vis0); x < Math.min(p.x1 - 40, vis1); x += 26) {
    const born = p.at(x)
    for (let k = 0; k < 3; k++) {
      const off = -BAND + (2 * BAND * (k + rand())) / 3
      const drift = (rand() - 0.5) * 40
      const px0 = x + p.nx * off
      const py0 = p.yAt(x) + p.ny * off
      const size = 56 + rand() * 26
      const grow = 1.9 + rand() * 0.8
      const life = 900 + rand() * 450
      const hold = 340 + rand() * 240
      // It leaves from anywhere across the base, where all the thrusters are, not from one point.
      const back = off - (off * RH * 0.3) / BAND
      const e = puff(s, rand, {
        at: [px0, py0, size],
        from: [-p.nx * back, -p.ny * back],
        born,
        hold,
        life,
        drift: [p.nx * drift * u, p.ny * drift * u - 10 * u],
        half: 0.5,
        grow: [grow * 0.8, grow],
        peak: 0.95,
      })
      if (Math.abs(off) < BAND * 0.45) {
        const fire = fill(e, { bg: pick(rand, P.fire) })
        s.play(fire, [{ opacity: 1 }, { opacity: 1, offset: 0.2 }, { opacity: 0 }], {
          duration: 520,
          delay: born,
          easing: 'linear',
          fill: 'forwards',
        })
      }
      clouds.push({
        x: px0 + p.nx * drift * 0.5,
        y: py0 + p.ny * drift * 0.5,
        r: size * grow * 0.4,
        t: born + hold,
        gone: Math.abs(x - CX) < LW ? born + life : 0,
      })
    }
  }
}

/** Over the wordmark the trail leaves a ragged oval cloud along it, just big enough to cover every block. */
function cloud(s: Stage, rand: Rand, p: Path, clouds: Cloud[]) {
  const u = s.u
  const marks = CELLS.map(([gx, gy]) => {
    const x = gx * CELL + CELL / 2
    const y = gy * CELL + CELL / 2
    return { a: p.along(x, y), p: p.perp(x, y) }
  })
  const EP = Math.max(...marks.map((m) => Math.abs(m.p))) + 40
  const EA =
    Math.max(...marks.map((m) => Math.abs(m.a) / Math.sqrt(Math.max(0.05, 1 - (m.p / EP) ** 2)))) +
    30
  for (let qa = -EA - 60; qa <= EA + 60; qa += 46) {
    for (let qp = -EP - 40; qp <= EP + 40; qp += 40) {
      const ja = qa + (rand() - 0.5) * 30
      const jp = qp + (rand() - 0.5) * 26
      const r = (ja / EA) ** 2 + (jp / EP) ** 2
      if (r > 1.15 - rand() * 0.35) continue
      const x = CX + ja * p.ny + jp * p.nx
      const y = CY - ja * p.nx + jp * p.ny
      const size = (78 + rand() * 30) * (1 - 0.35 * Math.min(1, r))
      // Born with the trail as the nozzle passes: it leaves the rocket's base and billows out to its place.
      const toP = p.perp(x, y)
      const born = p.at(x - p.nx * toP) - 10 + rand() * 30
      const from = Math.max(-RH * 0.3, Math.min(RH * 0.3, toP))
      const hold = (520 + rand() * 260) * (1 - 0.4 * Math.min(1, r))
      const life = hold + 520 + rand() * 260
      const back = toP - from
      puff(s, rand, {
        at: [x, y, size],
        from: [-p.nx * back, -p.ny * back],
        born,
        hold,
        life,
        drift: [(rand() - 0.5) * 30 * u, (-10 - rand() * 20) * u],
        half: 0.4,
        grow: [1.15, 1.4],
        peak: 0.92,
      })
      clouds.push({ x, y, r: size * 0.6, t: born + hold * 0.7, gone: born + life })
    }
  }
}

function build(s: Stage): number {
  const u = s.u
  const rand = seeded(7)
  const p = path(s)
  const rk = part(s.box, [0, 0, Math.round(RW * u), Math.round(RH * u)], {
    z: 3,
    pic: { src: stahlstern, pixels: true },
  })
  // The nozzle is the anchor that rides the path.
  rk.style.transformOrigin = `0px ${Math.round((RH / 2) * u)}px`
  const place = (x: number) =>
    `translate(${x * u}px, ${(p.yAt(x) - RH / 2) * u}px) rotate(${p.deg}deg)`
  s.play(rk, [{ transform: place(p.x0) }, { transform: place(p.x1) }], {
    duration: RUN,
    delay: START,
    easing: 'linear',
    fill: 'both',
  })
  const clouds: Cloud[] = []
  // The cloud first, so the trail and its burning core are drawn over it.
  cloud(s, rand, p, clouds)
  trail(s, rand, p, clouds)
  // The wordmark, in 32-unit blocks, appears under the thickest smoke, so the smoke thins out onto it.
  const C2 = 2 * CELL
  const big = new Set(CELLS.map(([gx, gy]) => `${gx >> 1},${gy >> 1}`))
  let shown = 0
  for (const k of big) {
    const [gx = 0, gy = 0] = k.split(',').map(Number)
    const x = gx * C2 + CELL
    const y = gy * C2 + CELL
    let t = Infinity
    let best = Infinity
    let bt = 0
    for (const c of clouds) {
      const d = Math.hypot(c.x - x, c.y - y)
      if (d < c.r) t = Math.min(t, c.t)
      if (d < best) {
        best = d
        bt = c.t
      }
    }
    if (t === Infinity) t = bt
    shown = Math.max(shown, t)
    s.play(slice(s, [gx * C2, gy * C2, C2, C2]), [{ opacity: 0 }, { opacity: 1 }], {
      duration: 160,
      delay: t - 160,
      easing: 'linear',
      fill: 'both',
    })
  }
  settle(s, shown)
  // Ends once the cloud over the wordmark has cleared.
  return Math.max(...clouds.map((c) => c.gone)) + 250
}

export const opening: Opening = { pictures: [stahlstern, LOGO], build }
