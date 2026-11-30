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
 * slopes on its corners, flies across the cover in an arc from the lower
 * right towards the upper left, spinning, and the wordmark is there behind it, uncovered from the
 * right as the ball's middle passes.
 */
const P = palette.carball
const START = 160
const RUN = 1400
/** The flight's slope over the wordmark's middle, and how much it bends, per wordmark height. */
const ARC = { slope: 0.22, bend: 0.025 }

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
  const D = Math.round(mh * 1.9)
  const from = W + D
  // Far enough left that the air behind the ball has left the cover too.
  const to = -D - W * 0.32
  const cy = s.top + mh / 2
  /** The ball's x at t ms: kicked, so a touch slower as it goes. */
  const x = (t: number) => from + (to - from) * (1 - Math.pow(1 - seg(t, START, START + RUN), 1.3))
  // An arc up from the lower right, levelling out to the upper left. Across
  // the wordmark it stays within (D - mh) / 2 of the wordmark's middle row,
  // so the ball always covers the edge of what it uncovers.
  const rise = (dx: number) => ARC.slope * dx + (ARC.bend / mh) * dx * dx
  const y = (t: number) => cy + rise(x(t) - W / 2)
  const lean = (t: number) => {
    const dx = x(t) - W / 2
    return (Math.atan(ARC.slope + (2 * ARC.bend * dx) / mh) * 180) / Math.PI
  }
  const flight = group(s.cover, { z: 2 })
  // Air behind the ball, along its path.
  const air = group(flight)
  const rand = seeded(7)
  for (let i = 0; i < 3; i++) {
    const h = Math.max(1, Math.round(mh * 0.03))
    const dy = (i - 1) * D * 0.3 + (rand() - 0.5) * D * 0.08
    part(air, [D * 0.3, dy, W * (0.16 + rand() * 0.14), h], { bg: P.streak })
  }
  const b = ball(flight, D)
  const total = START + RUN
  track(s, flight, total, (t) => ({ transform: `translate(${x(t)}px, ${y(t)}px)` }))
  track(s, air, total, (t) => ({ transform: `rotate(${lean(t)}deg)` }))
  // About one and a half turns, against the direction of flight, as a kicked ball spins.
  track(s, b, total, (t) => ({
    transform: `rotate(${(-540 * (from - x(t))) / (from - to)}deg)`,
  }))
  uncover(s, x, total)
  let passed = total
  for (let t = START; t <= total; t += 10)
    if (x(t) <= s.left) {
      passed = t
      break
    }
  return Math.max(total, passed + 600)
}

export const opening: Opening = { pictures: [LOGO], build }
