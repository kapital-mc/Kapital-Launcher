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

/**
 * The wordmark forged in light from `at`: its outline draws in `rim` with a
 * halo, the letters fill with `face` as it closes, and the lit shape then
 * fades down into the picture. Its light only ever rises, then falls.
 */
export function forge(s: Stage, [rim, face]: [string, string], at: number, z?: number) {
  const root = markSvg(s, z)
  const shapes = [...WORDMARK.outline, ...WORDMARK.faces]
  const draw = { duration: 260, delay: at, easing: s.motion.ease.out, fill: 'both' } as const
  for (const [width, opacity] of [
    [10, 0.25],
    [5, 0.5],
    [1.5, 1],
  ] as const) {
    const lines = svg('g', { fill: 'none', stroke: rim, 'stroke-linejoin': 'round' }, root)
    for (const { d } of width > 2 ? WORDMARK.outline : shapes) {
      const p = svg(
        'path',
        {
          d,
          pathLength: 1,
          'stroke-dasharray': 1,
          'stroke-width': width,
          'stroke-opacity': opacity,
        },
        lines,
      )
      s.play(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], draw)
    }
  }
  // The rim is the outline less the faces, even-odd over all of them; the faces sit inside it.
  const lit = svg('g', { opacity: 0 }, root)
  const rimFill = svg('path', { d: shapes.map((p) => p.d).join(' '), fill: rim }, lit)
  rimFill.setAttribute('fill-rule', 'evenodd')
  for (const { d } of WORDMARK.faces) svg('path', { d, fill: face, 'fill-rule': 'evenodd' }, lit)
  s.play(lit, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 240,
    delay: at + 120,
    easing: s.motion.ease.standard,
    fill: 'both',
  })
  const fade = { duration: 800, delay: at + 360, easing: s.motion.ease.standard }
  const mark = fill(s.box, { z, opacity: 0, pic: { src: LOGO } })
  s.play(mark, [{ opacity: 0 }, { opacity: 1 }], { ...fade, fill: 'both' })
  s.play(root, [{ opacity: 1 }, { opacity: 0 }], { ...fade, fill: 'forwards' })
}
