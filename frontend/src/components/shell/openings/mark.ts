import cellData from '../../../assets/openings/cells.json'
import palette from '../../../assets/openings/palette.json'
import { WORDMARK } from '../../../lib/wordmark'
import {
  LH,
  LOGO,
  LW,
  fill,
  part,
  svg,
  track,
  type Look,
  type Rand,
  type Rect,
  type Stage,
} from './stage'

/** The wordmark on the stage: its picture whole or in slices and cells, and its traced outline. */

/** An SVG drawn in wordmark units over the whole box. */
export function markSvg(s: Stage, z?: number): SVGElement {
  const root = svg('svg', { viewBox: `0 0 ${LW} ${LH}`, width: '100%', height: '100%' }, s.box)
  root.setAttribute('class', 'absolute inset-0 block overflow-visible')
  if (z !== undefined) root.style.zIndex = String(z)
  return root
}

/** A piece of the wordmark picture, x, y, w, h in wordmark units, its edges on whole pixels. */
export function slice(s: Stage, [x, y, w, h]: Rect, parent: Element = s.box): HTMLDivElement {
  const L = Math.round(x * s.u)
  const T = Math.round(y * s.u)
  const R = Math.round(Math.min(LW, x + w) * s.u)
  const B = Math.round(Math.min(LH, y + h) * s.u)
  return part(parent, [L, T, R - L, B - T], {
    pic: { src: LOGO, size: [s.mw, s.mh], pos: [-L, -T] },
  })
}

/** The whole wordmark as one picture. */
export const wholeMark = (s: Stage, look: Look = {}) => fill(s.box, { ...look, pic: { src: LOGO } })

/** How wide the soft edge of an uncovering window is, in wordmark widths. */
const SOFT = 0.1

/**
 * The wordmark uncovered from the right as something passes over it right to
 * left: a window whose left edge is at `edge(t)` px of the cover, fading in
 * over its first SOFT of the wordmark's width, and the picture held still
 * inside it. Two transforms, where a reveal per cell would be hundreds of
 * fading layers inside a moving one. `edge` must end at least that soft edge
 * left of the wordmark, or its left end stays faded.
 */
export function uncover(s: Stage, edge: (t: number) => number, total: number) {
  const soft = Math.round(s.mw * SOFT)
  const win = part(s.box, [-soft, 0, s.mw + soft, s.mh])
  win.style.overflow = 'hidden'
  const fade = `linear-gradient(90deg, transparent, ${palette.mask.black} ${soft}px)`
  win.style.setProperty('mask-image', fade)
  win.style.setProperty('-webkit-mask-image', fade)
  const pic = part(win, [soft, 0, s.mw, s.mh], { pic: { src: LOGO } })
  const px = (t: number) => Math.max(0, Math.min(s.mw + soft, edge(t) - s.left + soft))
  track(s, win, total, (t) => ({ transform: `translateX(${px(t)}px)` }))
  track(s, pic, total, (t) => ({ transform: `translateX(${-px(t)}px)` }))
}

/** The closed rings of a traced shape's path data (`M x y x y ... Z`), as points in units. */
export function rings(d: string): [number, number][][] {
  return d
    .split('M')
    .filter((t) => t.trim())
    .map((t) => {
      const n = t
        .replace(/Z/g, '')
        .trim()
        .split(/[\s,]+/)
        .map(Number)
      const q: [number, number][] = []
      for (let j = 0; j + 1 < n.length; j += 2) q.push([n[j] ?? 0, n[j + 1] ?? 0])
      return q
    })
}

/** The 16-unit cells of the wordmark picture that hold any of it, and of each word's own render. */
export type Cell = [cx: number, cy: number]
export const CELL = 16
export const CELLS = cellData.logo as Cell[]
export const WORD_CELLS = {
  kapital: cellData.kapital as Cell[],
  launcher: cellData.launcher as Cell[],
}

/** Every cell of the wordmark as its own slice, hidden until something shows it, with its centre in units. */
export function cellSlices(s: Stage, z?: number) {
  return CELLS.map(([cx, cy]) => {
    const x = cx * CELL
    const y = cy * CELL
    const el = slice(s, [x, y, CELL, CELL])
    el.style.opacity = '0'
    if (z !== undefined) el.style.zIndex = String(z)
    return { x: x + CELL / 2, y: y + CELL / 2, el }
  })
}

export const showAt = (s: Stage, el: Element, at: number, duration = 140) =>
  s.play(el, [{ opacity: 0 }, { opacity: 1 }], {
    duration,
    delay: at,
    easing: s.motion.ease.standard,
    fill: 'forwards',
  })

/** A point of the wordmark's outline, and which closed part of it (`si`) the point is on. */
export interface Edge {
  si: number
  x: number
  y: number
}

/** The wordmark's outline sampled every 2 units, one closed run per part. */
export function borderPoints(): Edge[] {
  const pts: Edge[] = []
  rings(WORDMARK.outline[0]?.d ?? '').forEach((q, si) =>
    q.forEach(([ax, ay], j) => {
      const [bx, by] = q[(j + 1) % q.length] ?? [ax, ay]
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 2))
      for (let m = 0; m < n; m++)
        pts.push({ si, x: ax + ((bx - ax) * m) / n, y: ay + ((by - ay) * m) / n })
    }),
  )
  return pts
}

/** A disc that grows from nothing at its centre. */
export function blot(
  s: Stage,
  parent: Element,
  [x, y, r]: [number, number, number],
  colour: string,
  at: number,
  duration: number,
  easing = s.motion.ease.out,
) {
  const c = svg(
    'circle',
    { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1), fill: colour },
    parent,
  )
  c.style.transformBox = 'fill-box'
  c.style.transformOrigin = 'center'
  s.play(c, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], {
    duration,
    delay: at,
    easing,
    fill: 'both',
  })
}

let kindled = 0
/** Ease-out on 0..1: a wave that starts fast and slows as it ends. */
const quick = (x: number) => 1 - (1 - x) * (1 - x)
/** Points of the outline per stroke of it that draws on its own. */
const RUN = 20

/**
 * The wordmark lit from `at`: its outline draws in `line` stroke by stroke in
 * a random order, the letters fill with `glow` from their edges inwards, and
 * the picture shows through behind that as the glow goes. Ravana's curse,
 * quick and without the dust.
 */
export function kindle(
  s: Stage,
  rand: Rand,
  [line, glow]: [string, string],
  at: number,
  z?: number,
) {
  const pts = borderPoints()
  const root = markSvg(s, z)
  const defs = svg('defs', {}, root)
  const id = `opening-kindle-${++kindled}`
  const clip = svg('clipPath', { id: `${id}-c` }, defs)
  svg('path', { d: WORDMARK.outline.map((o) => o.d).join(' '), 'clip-rule': 'evenodd' }, clip)
  const mask = svg(
    'mask',
    { id: `${id}-m`, maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: LW + 40, height: LH + 40 },
    defs,
  )
  mask.setAttribute('class', 'mask-type-alpha')
  const lit = svg('g', { 'clip-path': `url(#${id}-c)` }, root)
  svg('image', { href: LOGO, width: LW, height: LH, mask: `url(#${id}-m)` }, root)
  const edge = svg(
    'g',
    {
      fill: 'none',
      stroke: line,
      'stroke-width': 2,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    },
    root,
  )
  // Each part's outline in runs, the last closing back onto the first point.
  const runs: { e: SVGElement; x: number; y: number }[] = []
  for (let i = 0; i < pts.length;) {
    const si = pts[i]?.si
    let j = i
    while (j < pts.length && pts[j]?.si === si) j++
    const ring = [...pts.slice(i, j), pts[i] as Edge]
    for (let k = 0; k < ring.length - 1; k += RUN) {
      let run = ring.slice(k, k + RUN + 1)
      if (rand() < 0.5) run = run.reverse()
      const d = `M${run.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' L')}`
      const e = svg(
        'path',
        { d, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 },
        edge,
      )
      const mid = run[run.length >> 1] as Edge
      runs.push({ e, x: mid.x, y: mid.y })
      s.play(e, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
        duration: 220,
        delay: at + quick(rand()) * 160,
        easing: s.motion.ease.out,
        fill: 'both',
      })
    }
    i = j
  }
  // A cell fills later the deeper inside its letter it lies, and the picture shows a little after.
  const depth = CELLS.map(([cx, cy]) => {
    const x = cx * CELL + CELL / 2
    const y = cy * CELL + CELL / 2
    let d = Infinity
    for (let i = 0; i < pts.length; i += 2) {
      const q = pts[i] as Edge
      d = Math.min(d, Math.hypot(q.x - x, q.y - y))
    }
    return { x, y, cx, cy, d }
  })
  const deepest = Math.max(...depth.map((c) => c.d))
  const reveal = new Map<string, number>()
  const ease = s.motion.ease.out
  let last = 0
  for (const { x, y, cx, cy, d } of depth) {
    const t = at + 80 + quick(d / deepest) * 200 + rand() * 30
    blot(s, lit, [x, y, 12], glow, t, 260, ease)
    const turn = t + 120
    const k = `${cx >> 1},${cy >> 1}`
    reveal.set(k, Math.min(reveal.get(k) ?? Infinity, turn))
    last = Math.max(last, turn + 280)
  }
  for (const [k, turn] of reveal) {
    const [gx = 0, gy = 0] = k.split(',').map(Number)
    blot(
      s,
      mask,
      [gx * 2 * CELL + CELL, gy * 2 * CELL + CELL, 24],
      palette.mask.black,
      turn,
      280,
      ease,
    )
  }
  // Each stroke of the outline goes as the wordmark comes through beside it.
  const shown = depth.map(({ x, y, cx, cy }) => ({
    x,
    y,
    at: reveal.get(`${cx >> 1},${cy >> 1}`) ?? last,
  }))
  for (const { e, x, y } of runs) {
    let near = last
    for (const c of shown)
      if (Math.hypot(c.x - x, c.y - y) < 1.5 * CELL) near = Math.min(near, c.at)
    s.play(e, [{ opacity: 1 }, { opacity: 0 }], {
      duration: 220,
      delay: near + 140,
      easing: ease,
      fill: 'forwards',
    })
  }
  // What is left of the light goes as the last of the wordmark comes through.
  s.play(lit, [{ opacity: 1 }, { opacity: 0 }], {
    duration: 360,
    delay: last - 240,
    easing: ease,
    fill: 'forwards',
  })
  return last + 120
}
