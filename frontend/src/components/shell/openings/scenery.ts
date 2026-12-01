import { enter, part, svg, type Rect, type Stage } from './stage'

/**
 * Scenery behind an opening, over the whole cover, in wordmark units: layers
 * inside one group, so the whole picture fades in and out as one and nothing
 * shows through while it does.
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
  /** Snapped blocks of one colour as one crisp SVG path, so neighbours share edges and never show a seam. */
  const rects = (l: Element, colour: string, list: Rect[], hpx = 0) => {
    let host = l.querySelector('svg')
    if (!host) {
      host = svg(
        'svg',
        { width: s.W, height: s.H, 'shape-rendering': 'crispEdges' },
        l,
      ) as SVGSVGElement
      host.setAttribute('class', 'absolute top-0 left-0 block overflow-visible')
    }
    const d = list
      .map((r) => {
        const [X, Y, Wp, Hp] = place(r)
        return `M${X} ${Y}h${Wp}v${hpx || Hp}h${-Wp}z`
      })
      .join('')
    return svg('path', { d, fill: colour }, host)
  }
  /**
   * A far range of mountains in one flat colour, behind every other layer, so
   * the sky is never bare: peaks between `low` and `high` units above `base`,
   * coming up first and drifting least. Call it before any other layer. With
   * `cut`, it is drawn in pieces about that many units wide, returned with
   * their middles, for the opening to break apart.
   */
  const range = (colour: string, base: number, low: number, high: number, cut = Infinity) => {
    const g = part(layer(0, 3), [0, 0, 0, 0])
    const size = snap?.size ?? 1
    const pieces: [piece: HTMLElement, mid: number][] = []
    let cols: Rect[] = []
    let x0 = Math.floor((edges.L0 - 2 * size) / size) * size
    const flush = (x: number) => {
      const p = part(g, [0, 0, 0, 0])
      rects(p, colour, cols)
      pieces.push([p, (x0 + x) / 2])
      cols = []
      x0 = x
    }
    for (let x = x0; x < edges.R0 + 2 * size; x += size) {
      if (x - x0 >= cut) flush(x)
      const k = 0.5 + 0.3 * Math.sin(x / 233) + 0.2 * Math.sin(x / 89 + 1.7)
      const top = base - low - (high - low) * k
      cols.push([x, top, size, base + size - top])
    }
    flush(edges.R0 + 2 * size)
    enter(s, g, 'below', 40)
    return pieces
  }
  /** Called once the opening knows its end: the fade in and out, and the drift. */
  const done = (end: number) => {
    s.play(
      root,
      [
        { opacity: 0 },
        { opacity: 1, offset: 260 / end },
        { opacity: 1, offset: Math.max(0.5, (end - 420) / end) },
        { opacity: 0 },
      ],
      { duration: end, easing: 'linear', fill: 'both' },
    )
    for (const [l, d] of layers) {
      if (!d) continue
      s.play(
        l,
        [{ transform: `translateX(${d * u}px)` }, { transform: `translateX(${-d * u}px)` }],
        {
          duration: end,
          easing: 'linear',
          fill: 'both',
        },
      )
    }
  }
  return { layer, blk, rects, strip, range, done, ...edges }
}
