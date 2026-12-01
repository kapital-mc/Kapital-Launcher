import palette from '../../../assets/openings/palette.json'
import { dust } from './smoke'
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
 * Drift: two Car Ball cars seen from above come in from the lower right and
 * drift through a long bend across the cover, tails out and smoking, one
 * chasing the other. The wordmark is uncovered behind them as they pass.
 */
const P = palette.drift
const START = 160
const RUN = 1300
/** How far behind the first car the second one runs, in ms. */
const CHASE = 230
/** How far the tail swings out, in degrees. */
const SLIP = 40

/**
 * A car from above, nose to the left, 24 by 12 blocks: the stepped body with
 * its skirts, the gold steering wheel in the middle, the seat in front of it
 * and the chequered rear wing.
 */
function car(
  parent: Element,
  L: number,
  look: { body: string; dark: string; wing: [string, string] },
) {
  const el = part(parent, [-L / 2, -L / 4, L, L / 2], { origin: '50% 50%' })
  const root = svg(
    'svg',
    { viewBox: '0 0 24 12', width: '100%', height: '100%', 'shape-rendering': 'crispEdges' },
    el,
  )
  root.setAttribute('class', 'block')
  const paths: Record<string, string> = {}
  const box = (fill: string, x: number, y: number, w: number, h: number) => {
    paths[fill] = (paths[fill] ?? '') + `M${x} ${y}h${w}v${h}h${-w}z`
  }
  box(look.dark, 5, 1, 12, 10)
  box(look.body, 2, 3, 16, 6)
  box(look.body, 6, 2, 10, 8)
  box(look.dark, 0, 5, 2, 2)
  box(look.dark, 17, 0, 2, 12)
  for (let y = 0; y < 12; y += 2)
    for (let x = 19; x < 24; x += 2) box((x + y) % 4 ? look.wing[0] : look.wing[1], x, y, 2, 2)
  box(P.seat, 4, 4, 2, 4)
  box(P.gold, 8, 3, 6, 6)
  box(look.dark, 9, 4, 4, 4)
  box(P.spoke, 10, 4, 2, 4)
  box(P.spoke, 9, 5, 4, 2)
  box(P.hub, 10, 5, 2, 2)
  for (const [fill, d] of Object.entries(paths)) svg('path', { d, fill }, root)
  return el
}

function build(s: Stage): number {
  const { W, mh } = s
  const L = Math.round(mh * 2)
  // A quadratic bend from below the cover's right edge, up through the wordmark's row and out past the left edge.
  const p0 = [W + L, s.top + mh * 2.2]
  const p1 = [W * 0.45, s.top - mh * 1.1]
  const p2 = [-L * 1.6, s.top + mh * 1.4]
  const at = (k: number) => {
    const a = (1 - k) * (1 - k)
    const b = 2 * k * (1 - k)
    const c = k * k
    return [
      a * (p0[0] ?? 0) + b * (p1[0] ?? 0) + c * (p2[0] ?? 0),
      a * (p0[1] ?? 0) + b * (p1[1] ?? 0) + c * (p2[1] ?? 0),
    ] as const
  }
  const heading = (k: number) => {
    const dx = 2 * (1 - k) * ((p1[0] ?? 0) - (p0[0] ?? 0)) + 2 * k * ((p2[0] ?? 0) - (p1[0] ?? 0))
    const dy = 2 * (1 - k) * ((p1[1] ?? 0) - (p0[1] ?? 0)) + 2 * k * ((p2[1] ?? 0) - (p1[1] ?? 0))
    // In 0 to 360: the car runs leftward, near 180, where atan2 would wrap from -180 to 180 and the samples between would spin it round.
    return ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360
  }
  const rand = seeded(13)
  const smoke = dust(s, rand, P.smoke)
  const total = START + RUN + CHASE
  let last = (t: number) => at(0)[0] + t * 0
  P.cars.forEach((look, i) => {
    const lag = i * CHASE
    const k = (t: number) => seg(t, START + lag, START + lag + RUN)
    const g = group(s.cover, { z: 3 + i })
    const c = car(g, L, { ...look, wing: [look.wing[0] ?? '', look.wing[1] ?? ''] })
    const off = i * mh * 0.35
    // The nose points into the bend, more than the car is going: the tail is out.
    const slip = (t: number) => SLIP * Math.sin(Math.PI * Math.min(1, k(t) * 1.15))
    track(s, g, total, (t) => {
      const [x, y] = at(k(t))
      return { transform: `translate(${x}px, ${y + off}px)` }
    })
    track(s, c, total, (t) => ({ transform: `rotate(${heading(k(t)) - 180 - slip(t)}deg)` }))
    // Tyre smoke from the rear wheels, while it slides.
    for (let t = START + lag + 120; t < START + lag + RUN; t += 45) {
      const kk = k(t)
      const [x, y] = at(kk)
      const rad = ((heading(kk) - slip(t)) * Math.PI) / 180
      const back = L * 0.38
      for (const side of [-1, 1]) {
        const sx = x - Math.cos(rad) * back - Math.sin(rad) * side * L * 0.2
        const sy = y + off - Math.sin(rad) * back + Math.cos(rad) * side * L * 0.2
        smoke.puff({
          x: (sx - s.left) / s.u,
          y: (sy - s.top) / s.u,
          size: 30 + rand() * 24,
          born: t,
          life: 700 + rand() * 300,
          dx: (rand() - 0.5) * 40,
          dy: -10 - rand() * 20,
          peak: 0.5,
          z: 2,
        })
      }
    }
    last = (t: number) => at(k(t))[0] + L / 2
  })
  uncover(s, last, total)
  return Math.max(total + 300, smoke.gone() - 300)
}

export const opening: Opening = { pictures: [LOGO], build }
