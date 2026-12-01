import type { Scenery } from './scenery'
import { group, type Rand, type Rect, type Stage } from './stage'

/** Coloured runs of blocks, in units, to paint whole or in pieces. */
export type Paint = [colour: string, rects: Rect[]][]

export const paint = (sc: Scenery, g: Element, list: Paint) => {
  for (const [colour, rects] of list) if (rects.length) sc.rects(g, colour, rects)
}

/**
 * Where and when a building is blown apart: the centre the pieces fly out
 * from, the ms they leave at, the floor they stand on, the block size, and
 * how far into its flight a piece already is when it is first seen (0 to 1).
 */
export type Blast = { x: number; y: number; at: number; floor: number; block: number; head: number }

/** The part of each rect inside the square of side `size` at cx, cy. */
const cut = (list: Paint, cx: number, cy: number, size: number): Paint =>
  list.map(([colour, rects]) => [
    colour,
    rects.flatMap(([x, y, w, h]) => {
      const L = Math.max(x, cx)
      const T = Math.max(y, cy)
      const R = Math.min(x + w, cx + size)
      const B = Math.min(y + h, cy + size)
      return R > L && B > T ? [[L, T, R - L, B - T] as Rect] : []
    }),
  ])

/**
 * A building that a blast breaks apart like Bellum Castle: drawn as chunks of
 * 2 by 2 blocks, each thrown out from the blast on a low arc, tumbling as it
 * falls.
 */
export function shatter(s: Stage, sc: Scenery, g: Element, list: Paint, rand: Rand, b: Blast) {
  const u = s.u
  const C = 2 * b.block
  const all = list.flatMap(([, r]) => r)
  const x0 = Math.floor(Math.min(...all.map((r) => r[0])) / C) * C
  const x1 = Math.max(...all.map((r) => r[0] + r[2]))
  const y0 = Math.floor(Math.min(...all.map((r) => r[1])) / C) * C
  for (let cy = y0; cy < b.floor; cy += C)
    for (let cx = x0; cx < x1; cx += C) {
      const bit = cut(list, cx, cy, C)
      if (!bit.some(([, r]) => r.length)) continue
      const piece = group(g)
      paint(sc, piece, bit)
      const dx = cx + C / 2 - b.x
      const dy = cy + C / 2 - b.y
      const d = Math.hypot(dx, dy) || 1
      const push = 180 + rand() * 260
      const vx = (dx / d) * push + (rand() - 0.5) * 60
      // A thrown block: up to a low peak a quarter of the way in, then gravity takes it down off the floor.
      const peak = 25 + rand() * 45 + Math.max(0, -dy) * 0.15
      const top = 0.22 + rand() * 0.08
      const rise = (2 * peak) / top
      const fall = peak / (top * top)
      const rot = (rand() - 0.5) * 540
      piece.style.transformOrigin = `${Math.round(s.left + (cx + C / 2) * u)}px ${Math.round(s.top + (cy + C / 2) * u)}px`
      const step = (k: number) => ({
        transform: `translate(${vx * k * u}px, ${(fall * k * k - rise * k) * u}px) rotate(${rot * k}deg)`,
        opacity: k < 0.7 ? 1 : (1 - k) / 0.3,
        offset: k,
      })
      s.play(
        piece,
        Array.from({ length: 11 }, (_, i) => step(i / 10)),
        {
          duration: 620 + rand() * 180,
          // The nearest piece leaves a moment first.
          delay: b.at + d * 0.03,
          easing: 'linear',
          fill: 'forwards',
          iterationStart: b.head,
          iterations: 1 - b.head,
        },
      )
    }
}
