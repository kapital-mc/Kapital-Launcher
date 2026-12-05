import palette from '../../../assets/openings/palette.json'
import {
  LOGO,
  LW,
  LH,
  ez,
  part,
  pick,
  seg,
  seeded,
  track,
  type Rand,
  type Stage,
  type Opening,
} from './stage'
import { cellSlices, settle, showAt } from './mark'

/**
 * Pioneers Outpost: a camp forms below the wordmark block by block, its fire
 * lights, and the sparks rise and light the wordmark a few blocks at a time,
 * nearest first.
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

/**
 * When each part of the camp forms, in ms. The ground spreads out from the
 * fire, the ring and logs follow, the fire lights, then the sparks fly. The
 * first blocks form as the cover's veil is half lifted.
 */
const AT = { ground: 160, step: 12, stones: 260, logs: 340, ignite: 470, sparks: 620 }

/** A camp block popping up into place at `at` ms, growing from its foot. */
function form(s: Stage, e: HTMLElement, at: number) {
  e.style.transformOrigin = '50% 100%'
  s.play(
    e,
    [
      { opacity: 0, transform: 'scale(0.4)' },
      { opacity: 1, transform: 'none' },
    ],
    {
      duration: s.motion.fast,
      delay: at,
      easing: s.motion.ease.out,
      fill: 'backwards',
    },
  )
}

/** The camp: ground, the fire's stone ring and logs, two benches, a crate, two lanterns and a tent, each block forming on its own. */
function camp(s: Stage) {
  const out: HTMLElement[] = []
  const b = (r: [number, number, number, number], bg: string, at: number, z?: number) => {
    const e = blockAt(s, r, bg, z)
    form(s, e, at)
    out.push(e)
  }
  for (let x = -16; x < 16; x++) {
    const at = AT.ground + Math.abs(x + 0.5) * AT.step
    b([x, 1, 1, 1], P.dirt, at, 1)
    b([x, 0, 1, 1], (x % 3 ? P.grass[0] : P.grass[1]) ?? P.dirt, at + 40, 1)
  }
  for (const x of [-2, 2, -3, 3]) b([x, -1, 1, 1], P.stone, AT.stones + (Math.abs(x) - 2) * 40)
  b([-2, -1.4, 4, 0.6], P.log, AT.logs)
  b([-1.2, -2, 2.4, 0.6], P.logDark, AT.logs + 50)
  for (const [x, at] of [
    [-10, 400],
    [7, 440],
  ] as const) {
    b([x, -1, 3, 1], P.bench, at)
    b([x, -1, 3, 0.25], P.benchTop, at + 40)
  }
  b([12, -2, 2, 2], P.crate, 460)
  b([12, -2, 2, 0.3], P.crateTop, 500)
  b([12.6, -1.6, 0.8, 1.2], P.crateBand, 520)
  for (const x of [-14, 15]) {
    b([x, -4, 0.5, 4], P.log, 380)
    b([x - 0.25, -5, 1, 1], P.lantern, 520)
    const lamp = blockAt(s, [x - 0.05, -4.8, 0.6, 0.6], P.lamp, 3, false)
    lamp.style.boxShadow = `0 0 ${Math.round(14 * s.u)}px ${Math.round(4 * s.u)}px ${P.lampGlow}`
    lamp.style.opacity = '0'
    showAt(s, lamp, AT.ignite + 300, s.motion.page)
    out.push(lamp)
  }
  for (let r = 0; r < 4; r++)
    b(
      [-8 + r * 0.5 + 0.5, -3 - r, 5 - r, 1],
      (r % 2 ? P.tent[1] : P.tent[0]) ?? P.dirt,
      420 + r * 60,
      1,
    )
  b([-6.2, -2, 1.4, 1], P.tentDoor, 660, 1)
  return out
}

/** 1 until the camp starts fading, then down to 0 over the last 400 ms. */
const fade = (t: number) => (t > END - 400 ? (END - t) / 400 : 1)

/**
 * Columns of block fire, each flickering to its own beat; smoke drifting off;
 * the glow on the ground. The fire lights at AT.ignite: the cores catch
 * first, then the outer flames, the middle columns before the side ones.
 */
function fire(s: Stage, rand: Rand) {
  const heights = [3.2, 2.6, 1.9, 1.1]
  for (let c = -2; c <= 1; c++) {
    const mid = c === -1 || c === 0
    P.flames.forEach((col, k) => {
      const w = 1 - k * 0.18
      const hh = (heights[k] ?? 1) * (mid ? 1 : 0.6)
      const f = blockAt(s, [c + (1 - w) / 2, -2 - hh, w, hh], col, 3 + k, false)
      f.style.transformOrigin = '50% 100%'
      const ph = rand() * 6
      const sp = 55 + rand() * 40
      const catches = AT.ignite + (heights.length - 1 - k) * 40 + (mid ? 0 : 90)
      track(
        s,
        f,
        END,
        (t) => {
          const g = ez.out(seg(t, catches, catches + 260))
          return {
            transform: `scaleY(${g * (0.75 + 0.3 * Math.abs(Math.sin(t / sp + ph)))})`,
            opacity: (g > 0 ? 1 : 0) * fade(t),
          }
        },
        { fill: 'both' },
      )
    })
  }
  for (let i = 0; i < 12; i++) {
    const at = AT.ignite + 200 + i * 140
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
        // The last puffs thin out sooner, gone when the camp is.
        duration: Math.min(1100, END - at),
        delay: at,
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
  track(
    s,
    glow,
    END,
    (t) => ({
      opacity: seg(t, AT.ignite, AT.ignite + 400) * fade(t) * (0.85 + 0.15 * Math.sin(t / 70)),
    }),
    { fill: 'both' },
  )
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
    const go = AT.sparks + (800 * (gr.d - dmin)) / (dmax - dmin || 1)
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
  settle(s, last + 120)
  for (const e of blocks) {
    s.play(e, [{ opacity: 1 }, { opacity: 0 }], {
      // Gone a few frames before the end, so the last frame holds the wordmark alone.
      duration: 400,
      delay: END - 450,
      easing: s.motion.ease.standard,
      fill: 'forwards',
    })
  }
  return Math.max(END, last + 520)
}

export const opening: Opening = { pictures: [LOGO], build }
