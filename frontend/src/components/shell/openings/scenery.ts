import { enter, part, svg, type Rect, type Stage } from './stage'

/**
 * Scenery behind an opening, over the whole cover, in wordmark units: layers
 * inside one group, so the whole picture fades in as one and nothing shows
 * through while it does.
 *
 * With a snap, every block lands on one pixel grid of square blocks, `size`
 * units each, rows counted from `y0`: a block is the same whole number of
 * pixels wide and high wherever it is on the cover.
 */
export interface Snap {
  size: number
  y0: number
}

export type Scenery = ReturnType<typeof scenery>

export function scenery(s: Stage, snap?: Snap) {
  const u = s.u
  const layers: [HTMLElement, number][] = []
  /** The cover's edges in units from the wordmark's top left. */
  const edges = { L0: -s.left / u, R0: (s.W - s.left) / u, T0: -s.top / u, B0: (s.H - s.top) / u }
  s.box.style.zIndex = '4'
  const root = part(s.cover, [0, 0, s.W, s.H], { z: 1 })
  /** A layer that drifts by `drift` units each way over the opening, the camera moving past. */
  const layer = (z: number, drift = 0) => {
    const l = part(root, [0, 0, s.W, s.H], { z })
    layers.push([l, drift])
    return l
  }
  const grid = snap ? Math.max(2, Math.round(snap.size * u)) : 0
  const SX = Math.round(s.left)
  const SY = snap ? Math.round(s.top + snap.y0 * u) : 0
  /** A rect in units as px on the cover, on the snap grid when there is one. */
  const place = ([x, y, w, h]: Rect): Rect =>
    snap
      ? [
          SX + Math.round(x / snap.size) * grid,
          SY + Math.round((y - snap.y0) / snap.size) * grid,
          Math.max(1, Math.round(w / snap.size)) * grid,
          Math.max(1, Math.round(h / snap.size)) * grid,
        ]
      : [
          Math.round(s.left + x * u),
          Math.round(s.top + y * u),
          Math.round(w * u) + 1,
          Math.round(h * u) + 1,
        ]
  /** One block, x and y from the wordmark's top left, flat shaded unless told not to be. */
  const blk = (l: Element, r: Rect, bg: string, shade = true) =>
    part(l, place(r), { bg, shade: shade ? [r[2] * u, r[3] * u] : undefined })
  /** The height of a thin strip on the snap grid, such as grass on a block. */
  const strip = Math.max(2, Math.round(grid * 0.25))
  /** Each host's painted box in cover px, which its SVG is sized to. */
  const painted = new WeakMap<SVGSVGElement, [l: number, t: number, r: number, b: number]>()
  /**
   * Snapped blocks of one colour as one crisp SVG path, so neighbours share
   * edges and never show a seam. The SVG covers only what its paths paint:
   * WebKit gives every animated element a backing store the size of its box,
   * and a cover-sized one per flying piece filled a 4 GB Mac GPU (Fumble).
   */
  const rects = (l: Element, colour: string, list: Rect[], hpx = 0) => {
    let host = l.querySelector('svg')
    if (!host) {
      host = svg('svg', { 'shape-rendering': 'crispEdges' }, l) as SVGSVGElement
      host.setAttribute('class', 'absolute block overflow-visible')
    }
    let [L, T, R, B] = painted.get(host) ?? [Infinity, Infinity, -Infinity, -Infinity]
    const d = list
      .map((r) => {
        const [X, Y, Wp, Hp] = place(r)
        const h = hpx || Hp
        L = Math.min(L, X)
        T = Math.min(T, Y)
        R = Math.max(R, X + Wp)
        B = Math.max(B, Y + h)
        return `M${X} ${Y}h${Wp}v${h}h${-Wp}z`
      })
      .join('')
    if (R > L && B > T) {
      painted.set(host, [L, T, R, B])
      Object.assign(host.style, { left: `${L}px`, top: `${T}px` })
      host.setAttribute('width', String(R - L))
      host.setAttribute('height', String(B - T))
      host.setAttribute('viewBox', `${L} ${T} ${R - L} ${B - T}`)
    }
    return svg('path', { d, fill: colour }, host)
  }
  /**
   * Called once the opening knows its end: the fade in and the drift. The scenery
   * stays to the last frame and leaves with the cover's own fade, all at once.
   */
  const done = (end: number) => {
    s.play(root, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 260,
      easing: 'linear',
      fill: 'backwards',
    })
    // A smooth sub-pixel glide: whole-pixel steps are seams-free but read as stutter
    // at this speed. Blocks overlap their neighbours by a pixel, so no seam opens.
    for (const [l, d] of layers) {
      if (!d) continue
      const px = d * u
      s.play(l, [{ transform: `translateX(${px}px)` }, { transform: `translateX(${-px}px)` }], {
        duration: end,
        easing: 'linear',
        fill: 'both',
      })
    }
  }
  return { layer, blk, rects, strip, done, size: snap?.size ?? 1, ...edges }
}

/**
 * A far range of mountains in one flat colour, behind every other layer, so
 * the sky is never bare: peaks between `low` and `high` units above `base`,
 * coming up first and drifting least. Call it before any other layer of `sc`.
 * Returns its group, the height of its top at x and its columns, for drawing on it.
 */
export function range(
  s: Stage,
  sc: Scenery,
  colour: string,
  base: number,
  low: number,
  high: number,
) {
  const g = part(sc.layer(0, 3), [0, 0, 0, 0])
  const size = sc.size
  const top = (x: number) =>
    base - low - (high - low) * (0.5 + 0.3 * Math.sin(x / 233) + 0.2 * Math.sin(x / 89 + 1.7))
  const cols: Rect[] = []
  for (let x = Math.floor((sc.L0 - 2 * size) / size) * size; x < sc.R0 + 2 * size; x += size)
    cols.push([x, top(x), size, base + size - top(x)])
  sc.rects(g, colour, cols)
  // Its peaks can stand above the cover, so it starts as far below as it is tall.
  enter(s, g, 'below', 40, Math.max(s.H, (sc.B0 - base + high) * s.u))
  return { g, top, cols }
}
