import cannon from '../../../assets/openings/schematicannon.png'
import barrelPic from '../../../assets/openings/schematicannon-barrel.png'
import palette from '../../../assets/openings/palette.json'
import { WORDMARK } from '../../../lib/wordmark'
import {
  LH,
  LOGO,
  LW,
  ez,
  part,
  seeded,
  spawnPuff,
  svg,
  track,
  type Opening,
  type Stage,
} from './stage'
import { CELL, CELLS, markSvg, settle, slice } from './mark'

/**
 * Schematic: the wordmark's outline stands as a hologram, and a
 * schematicannon on the left lobs blocks into it, layer by layer from the
 * ground up, as in Create; the outline goes from each block as it lands.
 */
const P = palette.schematic
const GAP = 30
const FLY = 380
const START = 320
const SHOTS = 42
/** The cannon's base, in units, standing left of the wordmark level with LAUNCHER's foot. */
const BASE = { w: 117, h: 72, x: -170, y: LH + 6 }
const PIVOT = { x: BASE.x, y: BASE.y - BASE.h + 27 }

/**
 * The outline, drawn faintly as the schematic's hologram. It shows through a
 * mask that each landed block blacks out, so the outline goes where the
 * wordmark stands.
 */
function hologram(s: Stage) {
  const root = markSvg(s)
  const mask = svg(
    'mask',
    {
      id: 'schematic-built',
      maskUnits: 'userSpaceOnUse',
      x: -20,
      y: -20,
      width: LW + 40,
      height: LH + 40,
    },
    root,
  )
  svg('rect', { x: -20, y: -20, width: LW + 40, height: LH + 40, fill: palette.mask.white }, mask)
  const lines = svg(
    'g',
    {
      fill: 'none',
      stroke: P.hologram,
      'stroke-opacity': 0.55,
      'stroke-width': 1,
      'stroke-linejoin': 'round',
      mask: 'url(#schematic-built)',
    },
    root,
  )
  for (const shape of [...WORDMARK.outline, ...WORDMARK.faces]) {
    const p = svg(
      'path',
      {
        d: shape.d,
        pathLength: 1,
        'stroke-dasharray': 1,
        'stroke-dashoffset': 1,
        'vector-effect': 'non-scaling-stroke',
      },
      lines,
    )
    s.play(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
      duration: 320,
      easing: s.motion.ease.glide,
    })
  }
  /** Hides the outline over the cell at x, y from `at` ms, a little past its edges so the stroke on them goes too. */
  const built = (x: number, y: number, at: number) => {
    const r = svg(
      'rect',
      { x: x - 2, y: y - 2, width: CELL + 4, height: CELL + 4, fill: palette.mask.black },
      mask,
    )
    s.play(r, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 160,
      delay: at,
      easing: s.motion.ease.out,
      fill: 'both',
    })
  }
  return { lines, built }
}

function cannonParts(s: Stage) {
  const u = s.u
  const base = part(
    s.box,
    [
      Math.round((BASE.x - BASE.w / 2) * u),
      Math.round((BASE.y - BASE.h) * u),
      Math.round(BASE.w * u),
      Math.round(BASE.h * u),
    ],
    { z: 2, pic: { src: cannon, pixels: true } },
  )
  const barrel = part(
    s.box,
    [
      Math.round((PIVOT.x - 18) * u),
      Math.round((PIVOT.y - 81) * u),
      Math.round(36 * u),
      Math.round(90 * u),
    ],
    { z: 1, origin: '50% 90%', pic: { src: barrelPic, pixels: true } },
  )
  s.play(
    base,
    [
      { opacity: 0, transform: `translateX(${-40 * u}px)` },
      { opacity: 1, transform: 'none' },
    ],
    {
      duration: 300,
      easing: s.motion.ease.out,
    },
  )
  s.play(barrel, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 300,
    easing: s.motion.ease.out,
    fill: 'backwards',
  })
  return { base, barrel }
}

/** The muzzle's place at an aim of deg from upright, in units. */
function muzzle(deg: number) {
  const r = (deg * Math.PI) / 180
  return { x: PIVOT.x + Math.sin(r) * 75, y: PIVOT.y - Math.cos(r) * 75 }
}

/** The wordmark's cells from the ground up, each row the other way from the one below, in shots of a few. */
function shots() {
  const cells = CELLS.map(([cx, cy]) => ({ x: cx * CELL, y: cy * CELL })).sort(
    (a, b) => b.y - a.y || (((LH - a.y) / CELL) % 2 ? b.x - a.x : a.x - b.x),
  )
  const per = Math.ceil(cells.length / SHOTS)
  const out = []
  for (let i = 0; i * per < cells.length; i++) out.push(cells.slice(i * per, (i + 1) * per))
  return out
}

function build(s: Stage): number {
  const u = s.u
  const rand = seeded(13)
  const { lines, built } = hologram(s)
  const { base, barrel } = cannonParts(s)
  const aims: { t: number; deg: number }[] = []
  let end = 0
  shots().forEach((group, i) => {
    const fire = START + i * GAP
    const tx = group.reduce((n, c) => n + c.x + CELL / 2, 0) / group.length
    const ty = group.reduce((n, c) => n + c.y + CELL / 2, 0) / group.length
    const deg = 28 + (1 - tx / LW) * 30 + (ty / LH) * 6
    aims.push({ t: fire, deg })
    const m = muzzle(deg)
    const ball = part(
      s.box,
      [
        Math.round((m.x - 6) * u),
        Math.round((m.y - 6) * u),
        Math.round(16 * u),
        Math.round(16 * u),
      ],
      { bg: P.shot, z: 2, opacity: 0 },
    )
    ball.style.boxShadow = `inset 0 -2px 0 ${P.shotShade}`
    const DX = (tx - m.x) * u
    const DY = (ty - m.y) * u
    const peak = Math.min(0, DY) - (60 + rand() * 20) * u
    track(
      s,
      ball,
      FLY,
      (t) => {
        const f = t / FLY
        const y = f < 0.5 ? peak * ez.out(f * 2) : peak + (DY - peak) * ez.inn((f - 0.5) * 2)
        return { transform: `translate(${DX * f}px, ${y}px) rotate(${f * 360}deg)`, opacity: 1 }
      },
      { delay: fire, fill: 'none' },
    )
    for (const c of group) {
      built(c.x, c.y, fire + FLY - 30)
      s.play(
        slice(s, [c.x, c.y, CELL, CELL]),
        [
          { opacity: 0, transform: 'translateY(-35%) scale(.5)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 160, delay: fire + FLY - 30, easing: s.motion.ease.out },
      )
    }
    if (i % 3 === 0) spawnPuff(s, m.x, m.y + 20, fire)
    end = fire + FLY + 130
  })
  track(s, barrel, end, (t) => {
    let deg = 40
    let kick = 0
    for (const a of aims) {
      if (t < a.t - 20) continue
      deg = a.deg
      kick = Math.max(0, 1 - (t - a.t) / 60)
    }
    return { transform: `rotate(${deg}deg) translateY(${kick * 4 * u}px)` }
  })
  for (const e of [base, barrel]) {
    s.play(e, [{ opacity: 1 }, { opacity: 0 }], {
      duration: 220,
      delay: end - 100,
      fill: 'forwards',
    })
  }
  s.play(lines, [{ opacity: 1 }, { opacity: 0 }], {
    duration: 240,
    delay: end - 120,
    easing: s.motion.ease.standard,
    fill: 'forwards',
  })
  settle(s, end + 30)
  // The wordmark holds a moment after the cannon has gone.
  return end + 420
}

export const opening: Opening = { pictures: [cannon, barrelPic, LOGO], build }
