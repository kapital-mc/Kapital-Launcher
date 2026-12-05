import cellData from '../../../assets/openings/cells.json'
import palette from '../../../assets/openings/palette.json'
import { WORDMARK } from '../../../lib/wordmark'
import { LH, LOGO, LW, fill, part, svg, track, type Look, type Rect, type Stage } from './stage'

/** The wordmark on the stage: its picture whole or in slices and cells, and its traced outline. */

/** An SVG drawn in wordmark units over the whole box. */
export function markSvg(s: Stage, z?: number): SVGElement {
  const root = svg('svg', { viewBox: `0 0 ${LW} ${LH}`, width: '100%', height: '100%' }, s.box)
  root.setAttribute('class', 'absolute inset-0 block overflow-visible')
  if (z !== undefined) root.style.zIndex = String(z)
  return root
}

/**
 * A piece of the wordmark picture, x, y, w, h in wordmark units, its edges on
 * whole pixels and one pixel over its right and bottom neighbours, so no seam
 * shows between pieces side by side (issue 431).
 */
export function slice(s: Stage, [x, y, w, h]: Rect, parent: Element = s.box): HTMLDivElement {
  const L = Math.round(x * s.u)
  const T = Math.round(y * s.u)
  const R = Math.round(Math.min(LW, x + w) * s.u)
  const B = Math.round(Math.min(LH, y + h) * s.u)
  return part(parent, [L, T, R - L + 1, B - T + 1], {
    pic: { src: LOGO, size: [s.mw, s.mh], pos: [-L, -T] },
  })
}

/** The whole wordmark as one picture. */
export const wholeMark = (s: Stage, look: Look = {}) => fill(s.box, { ...look, pic: { src: LOGO } })

/**
 * The whole wordmark put over its pieces at `at`, once they are all in place.
 * Pieces side by side leave a faint seam between them at a display scale that
 * is not a whole number (issue 431); one picture has none.
 */
export function settle(s: Stage, at: number, z?: number) {
  const mark = wholeMark(s, { z, opacity: 0 })
  s.play(mark, [{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: at, fill: 'forwards' })
}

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
    easing: s.motion.ease.out,
    fill: 'both',
  })
}

/**
 * The whole wordmark fading in from `at`, flat `colour` at first: the tint
 * fades over the same time, so the fade ends on the plain wordmark.
 */
export function tintedMark(s: Stage, colour: string, at: number, z?: number) {
  const mark = wholeMark(s, { z, opacity: 0 })
  const root = markSvg(s)
  mark.append(root)
  const d = WORDMARK.outline.map((o) => o.d).join(' ')
  const tint = svg('path', { d, fill: colour, 'fill-rule': 'evenodd' }, root)
  const timing = { duration: 600, delay: at, easing: s.motion.ease.standard, fill: 'both' } as const
  s.play(
    mark,
    [
      { opacity: 0, transform: 'scale(1.06)' },
      { opacity: 1, transform: 'none' },
    ],
    timing,
  )
  s.play(tint, [{ opacity: 1 }, { opacity: 0 }], timing)
  return at + 600
}
