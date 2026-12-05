import palette from '../../../assets/openings/palette.json'
import { LOGO, group, part, seeded, seg, svg, track, type Opening, type Stage } from './stage'
import { uncover } from './mark'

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

/**
 * The Car Ball ball, as built in the stadium: 16 blocks across, its front
 * four faces chequered black and white, the white ones edged in pale green,
 * and the side faces standing out round them like a cross, each in its
 * face's colour, darker.
 */
function ball(parent: Element, d: number) {
  const el = part(parent, [-d / 2, -d / 2, d, d], { origin: '50% 50%' })
  const root = svg(
    'svg',
    { viewBox: '0 0 16 16', width: '100%', height: '100%', 'shape-rendering': 'crispEdges' },
    el,
  )
  root.setAttribute('class', 'block')
  const paths: Record<string, string> = {}
  const add = (fill: string, x: number, y: number) => {
    paths[fill] = (paths[fill] ?? '') + `M${x} ${y}h1v1h-1z`
  }
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      // The side faces stand out from the front four like a cross: nothing where two rims would meet.
      const cx = Math.min(x, 15 - x)
      const cy = Math.min(y, 15 - y)
      if (cx < 2 && cy < 2) continue
      const white = x < 8 !== y < 8
      const rim = cx < 2 || cy < 2
      const edge = !rim && (cx === 2 || cy === 2 || x === 7 || x === 8 || y === 7 || y === 8)
      const fill = white
        ? rim
          ? P.whiteSide
          : edge
            ? P.edge
            : P.white
        : rim
          ? P.blackSide
          : P.black
      add(fill, x, y)
    }
  }
  for (const [fill, d] of Object.entries(paths)) svg('path', { d, fill }, root)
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
  // Air behind the ball, bending back down the arc it came along: turned to the ball's heading, the path behind it is u px back and bend / mh * u² lower.
  const air = group(flight)
  const rand = seeded(7)
  const reach = W * 0.3
  const sag = (ARC.bend / mh) * reach * reach
  const trail = svg(
    'svg',
    {
      width: Math.round(reach),
      height: Math.round(D + sag),
      viewBox: `0 0 ${Math.round(reach)} ${Math.round(D + sag)}`,
    },
    part(air, [D * 0.3, -D / 2, Math.round(reach), Math.round(D + sag)]),
  )
  // Each streak fades out along its own length.
  const fade = svg('linearGradient', { id: 'carball-air' }, svg('defs', {}, trail))
  svg('stop', { offset: 0, 'stop-color': P.streak, 'stop-opacity': 0.3 }, fade)
  svg('stop', { offset: 1, 'stop-color': P.streak, 'stop-opacity': 0 }, fade)
  for (let i = 0; i < 3; i++) {
    const h = Math.max(1, Math.round(mh * 0.03))
    const dy = D / 2 + (i - 1) * D * 0.3 + (rand() - 0.5) * D * 0.08
    const len = reach * (0.55 + rand() * 0.45)
    let d = `M0 ${dy.toFixed(1)}`
    for (let u = 8; u <= len; u += 8)
      d += `L${u} ${(dy + (ARC.bend / mh) * (u + D * 0.3) ** 2 - (ARC.bend / mh) * (D * 0.3) ** 2).toFixed(1)}`
    svg('path', { d, fill: 'none', stroke: 'url(#carball-air)', 'stroke-width': h }, trail)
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
