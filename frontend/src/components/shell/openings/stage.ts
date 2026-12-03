import logo from '../../../assets/brand/kapital-launcher-logo-compact.png'
import cellData from '../../../assets/openings/cells.json'
import palette from '../../../assets/openings/palette.json'
import { ms, token } from '../../../lib/smoothResize'
import { WORDMARK } from '../../../lib/wordmark'
import { LAYOUT } from '../../../styles/tokens'

/**
 * What every opening draws on: the launch cover, the wordmark's box in the
 * middle of it, and the clock the opening's animations run on. An opening is
 * built once, imperatively, with plain elements under the cover, because one
 * holds a few hundred to a few thousand blocks that live for three seconds and
 * move only by transform and opacity (docs/adr/0016-opening-animations.md).
 *
 * Positions are in two units: pixels of the cover, and wordmark units, where
 * the wordmark is `LW` by `LH` and `u` pixels make one unit. A block's edges
 * are rounded to whole pixels, so neighbouring slices of a picture meet
 * without a seam.
 */

/** The wordmark's size in its own units: the traced picture's view box. */
export const LW = WORDMARK.width
export const LH = WORDMARK.height
export const LOGO = logo

/** The motion tokens an opening reads, in ms and as CSS easings. */
export interface Motion {
  fast: number
  reveal: number
  page: number
  grace: number
  slow: number
  /** The longest an opening may run, its fade included. */
  cap: number
  ease: Record<'standard' | 'out' | 'glide' | 'travel' | 'leave' | 'fall', string>
}

/** The motion tokens an opening reads, from the root's custom properties. */
export function readMotion(): Motion {
  return {
    fast: ms('--duration-fast'),
    reveal: ms('--duration-reveal'),
    page: ms('--duration-page'),
    grace: ms('--duration-grace'),
    slow: ms('--duration-slow'),
    cap: ms('--duration-opening'),
    ease: {
      standard: token('--ease-standard'),
      out: token('--ease-out'),
      glide: token('--ease-glide'),
      travel: token('--ease-travel'),
      leave: token('--ease-leave'),
      fall: token('--ease-fall'),
    },
  }
}

/** The longest the cover waits for the launcher under it to settle before an opening starts (the author, 2026-11-29). */
const SETTLE_MS = 500

/** Frames in a row that must come this close together, in ms, for the page to count as settled. */
const STEADY_RUN = 4
const STEADY_FRAME = 25

/**
 * Resolves, on a frame, once the browser draws frames on time again: after
 * the launcher under the cover has mounted and the opening has been laid out
 * and painted, or after SETTLE_MS. An opening started before then loses its
 * first frames to that work and jumps.
 */
export function steady(frame: (cb: FrameRequestCallback) => number = requestAnimationFrame) {
  return new Promise<void>((resolve) => {
    let first = -1
    let last = -1
    let run = 0
    const tick = (t: number) => {
      if (first < 0) first = t
      run = last >= 0 && t - last < STEADY_FRAME ? run + 1 : 0
      last = t
      if (run >= STEADY_RUN || t - first >= SETTLE_MS) resolve()
      else frame(tick)
    }
    frame(tick)
  })
}

/** Adds one animation; every animation an opening makes goes through it, so the cover can start them together and end them all. */
export type Play = (el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions) => void

export interface Stage {
  /** The cover's size, in px. */
  W: number
  H: number
  /** The wordmark box: its size and its top left on the cover, in px. */
  mw: number
  mh: number
  left: number
  top: number
  /** Pixels per wordmark unit. */
  u: number
  cover: HTMLElement
  box: HTMLElement
  play: Play
  motion: Motion
}

/** An opening: the pictures it shows, decoded before it starts, and how it is built. It returns when it is done, in ms. */
export interface Opening {
  pictures: string[]
  build: (s: Stage) => number
}

/** The stage on a cover of W by H px, with the wordmark `width` px wide in the middle. */
export function makeStage(cover: HTMLElement, width: number, play: Play, motion: Motion): Stage {
  const W = cover.clientWidth
  const H = cover.clientHeight
  const mw = width
  const mh = (mw * LH) / LW
  const left = Math.round((W - mw) / 2)
  const top = Math.round((H - mh) / 2)
  const box = part(cover, [left, top, mw, mh])
  return { W, H, mw, mh, left, top, u: mw / LW, cover, box, play, motion }
}

/**
 * Builds `opening` on the launch cover and plays it. Every animation is made
 * paused at its first frame, and the opening is built in its own layer under a
 * veil of the cover's colour. Once frames come on time (`steady`), every
 * animation, the veil's lift and the cover's fade start on one frame, so
 * nothing has moved before the first frame is painted. `anims` collects them
 * for the caller to cancel; emptied before the start, it starts nothing.
 */
export async function present(
  cover: HTMLElement,
  opening: Opening,
  anims: Animation[],
  done: () => void,
) {
  const motion = readMotion()
  const play = (el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
    const a = el.animate(frames, { fill: 'both', ...opts })
    a.pause()
    anims.push(a)
    return a
  }
  const scene = cover.appendChild(document.createElement('div'))
  scene.className = 'absolute inset-0 isolate'
  const veil = cover.appendChild(document.createElement('div'))
  veil.className = 'bg-canvas absolute inset-0'
  const end = opening.build(makeStage(scene, LAYOUT.wordmark, play, motion))
  play(veil, [{ opacity: 1 }, { opacity: 0 }], {
    duration: motion.page,
    easing: motion.ease.standard,
  })
  const fade = play(
    cover,
    [
      { opacity: 1, transform: 'scale(1)' },
      { opacity: 0, transform: 'scale(1.04)' },
    ],
    {
      duration: motion.grace,
      delay: Math.min(end, motion.cap - motion.grace),
      easing: motion.ease.standard,
      fill: 'forwards',
    },
  )
  fade.onfinish = done
  await steady()
  const now = document.timeline.currentTime
  for (const a of anims) a.startTime = now
}

export type Rect = [x: number, y: number, w: number, h: number]

/** How a block is painted. A colour or a background shorthand comes from the opening's palette. */
export interface Look {
  bg?: string
  z?: number
  opacity?: number
  /** The flat shading: a darker band along the bottom and right, sized from w and h. */
  shade?: [w: number, h: number]
  origin?: string
  pic?: Picture
}

/** A picture on a block: drawn to fill it, unless size and pos place it. */
export interface Picture {
  src: string
  size?: [number, number]
  /** In px from the block's top left, or a CSS position such as 'right top'. */
  pos?: [number, number] | string
  repeat?: 'repeat-x' | 'repeat-y'
  /** Hard-edged pixels for a sprite drawn small and scaled up. */
  pixels?: boolean
}

/** One absolutely placed block, in px of its parent, with the given look. */
export function part(parent: Element, [x, y, w, h]: Rect, look: Look = {}): HTMLDivElement {
  const e = document.createElement('div')
  e.className = look.pic?.pixels ? 'absolute pixelated' : 'absolute'
  Object.assign(e.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` })
  paint(e, look)
  parent.appendChild(e)
  return e
}

/** A block sized in percent of its parent, for a figure drawn in its own grid. */
export function share(parent: Element, [x, y, w, h]: Rect, bg: string): HTMLDivElement {
  const e = document.createElement('div')
  e.className = 'absolute'
  Object.assign(e.style, {
    left: `${x}%`,
    top: `${y}%`,
    width: `${w}%`,
    height: `${h}%`,
    background: bg,
  })
  parent.appendChild(e)
  return e
}

/** A block that fills its parent. */
export function fill(parent: Element, look: Look = {}): HTMLDivElement {
  const e = part(parent, [0, 0, 0, 0], look)
  Object.assign(e.style, { width: '100%', height: '100%' })
  return e
}

function paint(e: HTMLElement, look: Look) {
  const s = e.style
  if (look.bg) s.background = look.bg
  if (look.z !== undefined) s.zIndex = String(look.z)
  if (look.opacity !== undefined) s.opacity = String(look.opacity)
  if (look.shade) s.boxShadow = flatShade(...look.shade)
  if (look.origin) s.transformOrigin = look.origin
  const pic = look.pic
  if (!pic) return
  s.backgroundImage = `url("${pic.src}")`
  s.backgroundRepeat = pic.repeat ?? 'no-repeat'
  s.backgroundSize = pic.size ? `${pic.size[0]}px ${pic.size[1]}px` : '100% 100%'
  if (typeof pic.pos === 'string') s.backgroundPosition = pic.pos
  else if (pic.pos) s.backgroundPosition = `${pic.pos[0]}px ${pic.pos[1]}px`
}

/** Flat shading, as in the sprites: one darker band along the bottom and right, no outline. */
export function flatShade(w: number, h: number): string {
  const m = Math.min(w, h)
  if (m < 6) return 'none'
  const k = Math.max(1, Math.round(m * 0.18))
  return `inset -${k}px -${k}px 0 ${palette.shade}`
}

const NS = 'http://www.w3.org/2000/svg'
export function svg(
  tag: string,
  attrs: Record<string, string | number>,
  parent?: Element,
): SVGElement {
  const e = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v))
  parent?.appendChild(e)
  return e
}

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

/** A part of the scene that comes in on its own: an empty box at the cover's top left, so its children keep cover coordinates. */
export const group = (parent: Element, look: Look = {}) => part(parent, [0, 0, 0, 0], look)

/**
 * Brings `el` in, starting at `at` ms: from off the cover below, left or
 * right, or growing up from `origin` (`grow`). It waits out of sight until
 * then, so a scene can arrive one part at a time. The clock starts once the
 * cover's veil is half lifted, so the first part is seen arriving.
 */
export function enter(
  s: Stage,
  el: Element,
  from: 'below' | 'left' | 'right' | 'grow',
  at: number,
) {
  const start = {
    below: `translateY(${s.H}px)`,
    left: `translateX(${-s.W}px)`,
    right: `translateX(${s.W}px)`,
    grow: 'scaleY(0)',
  }[from]
  s.play(el, [{ transform: start }, { transform: 'none' }], {
    duration: s.motion.slow,
    delay: s.motion.page / 2 + at,
    easing: s.motion.ease.out,
    fill: 'backwards',
  })
}

/**
 * Sampled motion: a plain function of time written out as linear keyframes
 * every 24 ms, so parts that share a function move exactly together.
 */
export function track(
  s: Stage,
  el: Element,
  total: number,
  at: (t: number) => Keyframe,
  opts: KeyframeAnimationOptions = {},
) {
  const frames: Keyframe[] = []
  for (let t = 0; t < total; t += 24) frames.push({ ...at(t), offset: t / total })
  // The last frame is the state at `total` itself, so a fade that ends there ends at nothing.
  frames.push({ ...at(total), offset: 1 })
  s.play(el, frames, { duration: total, easing: 'linear', ...opts })
}

/** How much later a part in a scene's first view comes in per px from the middle, in ms. */
const ARRIVE_SPREAD = 0.35

/**
 * When a part at x on a layer moving at k of a camera comes in, in ms: in the
 * first view at `first`, later the further it is from the middle; otherwise as
 * the camera (its x offset at t ms) comes to it, up to `until`. Infinity if it
 * never does.
 */
export function arrival(s: Stage, camX: (t: number) => number, until: number) {
  const seen = (X: number) => X > -s.mh && X < s.W + s.mh
  return (x: number, k: number, first: number) => {
    const x0 = x + k * camX(0)
    if (seen(x0)) return first + Math.abs(x0 - s.W / 2) * ARRIVE_SPREAD
    for (let t = 0; t <= until; t += 20) if (seen(x + k * camX(t))) return t
    return Infinity
  }
}

export const ez = {
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  inn: (t: number) => t * t * t,
  io: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
}
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
/** How far t is from a to b, clamped to 0 to 1. */
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))

/** A seeded random number generator, so an opening looks the same every time it plays. */
export function seeded(seed: number) {
  let r = seed
  return () => (r = (r * 16807) % 2147483647) / 2147483647
}
export type Rand = () => number
export const pick = <T>(rand: Rand, list: readonly T[]): T =>
  list[Math.floor(rand() * list.length)] as T

/** The little cloud a player spawns in, or a cannon's shot leaves: six specks flying out from x, y in units. */
export function spawnPuff(s: Stage, x: number, y: number, at: number) {
  const size = Math.max(2, Math.round(4 * s.u))
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const e = part(s.box, [Math.round(x * s.u), Math.round((y - 20) * s.u), size, size], {
      bg: palette.puff,
      z: 3,
      opacity: 0,
    })
    const to = `translate(${Math.cos(a) * 16 * s.u}px, ${Math.sin(a) * 20 * s.u - 8 * s.u}px) scale(.5)`
    s.play(
      e,
      [
        { opacity: 0.9, transform: 'none' },
        { opacity: 0, transform: to },
      ],
      {
        duration: 360,
        delay: at,
        easing: s.motion.ease.out,
        fill: 'none',
      },
    )
  }
}
