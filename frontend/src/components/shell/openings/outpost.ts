import palette from '../../../assets/openings/palette.json'
import {
  LOGO,
  LW,
  LH,
  cellSlices,
  ez,
  part,
  pick,
  seeded,
  showAt,
  track,
  type Rand,
  type Stage,
  type Opening,
} from './stage'

/**
 * Pioneers Outpost: a camp below the wordmark, and the sparks of its fire
 * rise and light the wordmark a few blocks at a time, nearest first.
 */
const P = palette.outpost
/** A block of the camp, in units. */
const B = 22
const FX = LW / 2
const FY = LH + 330
const END = 2500

/** A camp block at bx, by blocks from the fire, w by h blocks. */
function blockAt(
  s: Stage,
  [bx, by, w, h]: [number, number, number, number],
  bg: string,
  z = 2,
  shade = true,
) {
  const u = s.u
  return part(
    s.box,
    [
      Math.round((FX + bx * B) * u),
      Math.round((FY + by * B) * u),
      Math.round(w * B * u) + 1,
      Math.round(h * B * u) + 1,
    ],
    { bg, z, shade: shade ? [w * B * u, h * B * u] : undefined },
  )
}

/** The camp: ground, the fire's stone ring and logs, two benches, a crate, two lanterns and a tent. */
function camp(s: Stage) {
  const out: HTMLElement[] = []
  const b = (r: [number, number, number, number], bg: string, z?: number) =>
    out.push(blockAt(s, r, bg, z))
  for (let x = -16; x < 16; x++) {
    b([x, 0, 1, 1], (x % 3 ? P.grass[0] : P.grass[1]) ?? P.dirt, 1)
    b([x, 1, 1, 1], P.dirt, 1)
  }
  for (const x of [-3, -2, 2, 3]) b([x, -1, 1, 1], P.stone)
  b([-2, -1.4, 4, 0.6], P.log)
  b([-1.2, -2, 2.4, 0.6], P.logDark)
  for (const x of [-10, 7]) {
    b([x, -1, 3, 1], P.bench)
    b([x, -1, 3, 0.25], P.benchTop)
  }
  b([12, -2, 2, 2], P.crate)
  b([12, -2, 2, 0.3], P.crateTop)
  b([12.6, -1.6, 0.8, 1.2], P.crateBand)
  for (const x of [-14, 15]) {
    b([x, -4, 0.5, 4], P.log)
    b([x - 0.25, -5, 1, 1], P.lantern)
    const lamp = blockAt(s, [x - 0.05, -4.8, 0.6, 0.6], P.lamp, 3, false)
    lamp.style.boxShadow = `0 0 ${Math.round(14 * s.u)}px ${Math.round(4 * s.u)}px ${P.lampGlow}`
    out.push(lamp)
  }
  for (let r = 0; r < 4; r++)
    b([-8 + r * 0.5 + 0.5, -3 - r, 5 - r, 1], (r % 2 ? P.tent[1] : P.tent[0]) ?? P.dirt, 1)
  b([-6.2, -2, 1.4, 1], P.tentDoor, 1)
  out.forEach((e, i) =>
    s.play(
      e,
      [
        { opacity: 0, transform: `translateY(${4 * s.u}px)` },
        { opacity: 1, transform: 'none' },
      ],
      {
        duration: 220,
        delay: (i % 7) * 18,
        easing: s.motion.ease.out,
        fill: 'both',
      },
    ),
  )
  return out
}

/** In over the first t0 ms, out over the last 400. */
const lit = (t: number, t0: number) => (t < t0 ? t / t0 : t > END - 400 ? (END - t) / 400 : 1)

/** Columns of block fire, each flickering to its own beat; smoke drifting off; the glow on the ground. */
function fire(s: Stage, rand: Rand) {
  const heights = [3.2, 2.6, 1.9, 1.1]
  for (let c = -2; c <= 1; c++) {
    P.flames.forEach((col, k) => {
      const w = 1 - k * 0.18
      const hh = (heights[k] ?? 1) * (c === -1 || c === 0 ? 1 : 0.6)
      const f = blockAt(s, [c + (1 - w) / 2, -2 - hh, w, hh], col, 3 + k, false)
      f.style.transformOrigin = '50% 100%'
      const ph = rand() * 6
      const sp = 55 + rand() * 40
      track(
        s,
        f,
        END,
        (t) => ({
          transform: `scaleY(${0.75 + 0.3 * Math.abs(Math.sin(t / sp + ph))})`,
          opacity: lit(t, 120),
        }),
        { fill: 'both' },
      )
    })
  }
  for (let i = 0; i < 16; i++) {
    const e = blockAt(s, [-0.5, -5, 1, 1], P.smoke, 2, false)
    const to = `translate(${(30 + rand() * 40) * s.u}px, ${-(90 + rand() * 50) * s.u}px) scale(${1.6 + rand() * 0.8})`
    s.play(
      e,
      [
        { opacity: 0, transform: 'none' },
        { opacity: 0.55, offset: 0.2 },
        { opacity: 0, transform: to },
      ],
      {
        duration: 1100,
        delay: 100 + i * 140,
        easing: s.motion.ease.out,
        fill: 'both',
      },
    )
  }
  const u = s.u
  const glow = part(
    s.box,
    [
      Math.round((FX - 240) * u),
      Math.round((FY - 220) * u),
      Math.round(480 * u),
      Math.round(300 * u),
    ],
    { bg: P.glow, z: 0 },
  )
  track(s, glow, END, (t) => ({ opacity: lit(t, 200) * (0.85 + 0.15 * Math.sin(t / 70)) }), {
    fill: 'both',
  })
}

/** One spark per 2 by 2 cells of the wordmark, flying from ox, oy, nearest first; each lights its cells warm. */
function sparks(s: Stage, rand: Rand, ox: number, oy: number) {
  const u = s.u
  const groups = new Map<string, ReturnType<typeof cellSlices>>()
  for (const c of cellSlices(s)) {
    const k = `${Math.floor(c.x / 32)},${Math.floor(c.y / 32)}`
    groups.set(k, [...(groups.get(k) ?? []), c])
  }
  const list = [...groups.values()].map((cs) => {
    const x = cs.reduce((a, c) => a + c.x, 0) / cs.length
    const y = cs.reduce((a, c) => a + c.y, 0) / cs.length
    return { cs, x, y, d: Math.hypot(x - ox, y - oy) + rand() * 260 }
  })
  const dmin = Math.min(...list.map((l) => l.d))
  const dmax = Math.max(...list.map((l) => l.d))
  const ss = Math.max(2, Math.round(5 * u))
  let last = 0
  for (const gr of list) {
    const go = 260 + (1100 * (gr.d - dmin)) / (dmax - dmin || 1)
    const fly = 420 + rand() * 200
    const wob = (rand() - 0.5) * 80
    const ph = rand() * 6
    const sp = part(s.box, [0, 0, ss, ss], { bg: pick(rand, P.spark), z: 6, opacity: 0 })
    track(
      s,
      sp,
      fly,
      (t) => {
        const f = ez.out(t / fly)
        const x = ox + (gr.x - ox) * f + wob * Math.sin(Math.PI * f) * Math.sin(ph + t / 60)
        const y = oy + (gr.y - oy) * f
        return {
          transform: `translate(${x * u - ss / 2}px, ${y * u - ss / 2}px)`,
          opacity: t < fly - 60 ? 1 : (fly - t) / 60,
        }
      },
      { delay: go, fill: 'forwards' },
    )
    const at = go + fly - 40
    last = Math.max(last, at)
    for (const c of gr.cs) showAt(s, c.el, at, 120)
    const L = Math.round((Math.min(...gr.cs.map((c) => c.x)) - 8) * u)
    const T = Math.round((Math.min(...gr.cs.map((c) => c.y)) - 8) * u)
    const R = Math.round((Math.max(...gr.cs.map((c) => c.x)) + 8) * u)
    const Bm = Math.round((Math.max(...gr.cs.map((c) => c.y)) + 8) * u)
    const warm = part(s.box, [L, T, R - L, Bm - T], { bg: P.warm, z: 3, opacity: 0 })
    s.play(warm, [{ opacity: 0 }, { opacity: 0.85, offset: 0.08 }, { opacity: 0 }], {
      duration: 460,
      delay: at - 30,
      easing: 'linear',
      fill: 'both',
    })
  }
  return last
}

function build(s: Stage): number {
  const rand = seeded(23)
  const blocks = camp(s)
  fire(s, rand)
  const last = sparks(s, rand, FX, FY - 3 * B)
  for (const e of blocks) {
    s.play(e, [{ opacity: 1 }, { opacity: 0 }], {
      duration: 400,
      delay: END - 400,
      easing: s.motion.ease.standard,
      fill: 'forwards',
    })
  }
  return Math.max(END, last + 520)
}

export const opening: Opening = { pictures: [LOGO], build }
