import palette from '../../../assets/openings/palette.json'
import {
  LOGO,
  group,
  part,
  seeded,
  seg,
  svg,
  track,
  uncover,
  type Opening,
  type Stage,
} from './stage'

/**
 * Car Ball: the Car Ball Stadium's ball, three blocks across with copycat
 * slopes on its corners, flies across the cover right to left in a shallow
 * arc, spinning, and the wordmark is there behind it, uncovered from the
 * right as the ball's middle passes.
 */
const P = palette.carball
const START = 160
const RUN = 1400

/** The ball, drawn in blocks of 16: pale, its slope corners a shade darker, a dark middle block, and the seams between the blocks. */
function ball(parent: Element, d: number) {
  const el = part(parent, [-d / 2, -d / 2, d, d], { origin: '50% 50%' })
  const root = svg(
    'svg',
    { viewBox: '0 0 48 48', width: '100%', height: '100%', 'shape-rendering': 'crispEdges' },
    el,
  )
  root.setAttribute('class', 'block')
  svg('polygon', { points: '16,0 32,0 48,16 48,32 32,48 16,48 0,32 0,16', fill: P.ball }, root)
  for (const points of [
    '0,16 16,0 16,16',
    '32,0 48,16 32,16',
    '48,32 32,48 32,32',
    '16,48 0,32 16,32',
  ])
    svg('polygon', { points, fill: P.slope }, root)
  svg('rect', { x: 16, y: 16, width: 16, height: 16, fill: P.patch }, root)
  const seams = 'M 16 0 V 48 M 32 0 V 48 M 0 16 H 48 M 0 32 H 48'
  svg('path', { d: seams, stroke: P.seam, 'stroke-width': 0.6, fill: 'none' }, root)
  return el
}

function build(s: Stage): number {
  const { W, mh } = s
  const D = Math.round(mh * 1.35)
  const from = W + D
  // Far enough left that the air behind the ball has left the cover too.
  const to = -D - W * 0.32
  const cy = s.top + mh / 2
  const x = (t: number) => from + (to - from) * seg(t, START, START + RUN)
  // A shallow arc, highest over the middle, low enough that the ball always covers the wordmark's edge.
  const y = (t: number) => {
    const k = (x(t) - W / 2) / (W / 2)
    return cy - mh * 0.12 * (1 - Math.min(1, k * k))
  }
  const flight = group(s.cover, { z: 2 })
  // Air behind the ball.
  const rand = seeded(7)
  for (let i = 0; i < 3; i++) {
    const h = Math.max(1, Math.round(mh * 0.03))
    const dy = (i - 1) * D * 0.3 + (rand() - 0.5) * D * 0.08
    part(flight, [D * 0.3, dy, W * (0.16 + rand() * 0.14), h], { bg: P.streak })
  }
  const b = ball(flight, D)
  track(s, flight, START + RUN, (t) => ({ transform: `translate(${x(t)}px, ${y(t)}px)` }))
  // About one and a half turns, against the direction of flight, as a kicked ball spins.
  track(s, b, START + RUN, (t) => ({
    transform: `rotate(${(-540 * (from - x(t))) / (from - to)}deg)`,
  }))
  uncover(s, x, START + RUN)
  const passed = START + (RUN * (from - s.left)) / (from - to)
  return Math.max(START + RUN, passed + 600)
}

export const opening: Opening = { pictures: [LOGO], build }
