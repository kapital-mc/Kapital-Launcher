import palette from '../../../assets/openings/palette.json'
import { dust } from './smoke'
import { LOGO, group, part, seeded, seg, svg, track, type Opening, type Stage } from './stage'
import { uncover } from './mark'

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

/** The car's length and width in its sprite's units. */
const CW = 29
const CH = 14

/**
 * A Car Ball car from above, nose to the left, drawn from the author's
 * outline (2026-12-01): the chequered rear wing apart from the body on two
 * stepped struts, the square cockpit with its slots and the gold octagon
 * steering wheel, the seat in front of it, then the long hood with its ridge
 * and the dark bumper at the nose.
 */
function car(
  parent: Element,
  L: number,
  look: { body: string; dark: string; wing: [string, string] },
) {
  const el = part(parent, [-L / 2, (-L * CH) / CW / 2, L, (L * CH) / CW], { origin: '50% 50%' })
  const root = svg(
    'svg',
    { viewBox: `0 0 ${CW} ${CH}`, width: '100%', height: '100%', 'shape-rendering': 'crispEdges' },
    el,
  )
  root.setAttribute('class', 'block')
  const paths: Record<string, string> = {}
  // Drawn nose to the right as in the outline, mirrored here; each one is drawn on both sides of the middle line too when `both`.
  const box = (fill: string, x: number, y: number, w: number, h: number, both = false) => {
    for (const yy of both ? [y, CH - y - h] : [y])
      paths[fill] = (paths[fill] ?? '') + `M${CW - x - w} ${yy}h${w}v${h}h${-w}z`
  }
  // The struts from the wing's outer edge, stepping in to the cockpit.
  box(look.body, 1.5, 0.3, 5, 1.9, true)
  box(look.dark, 6.5, 0.8, 2.5, 1.7, true)
  box(look.dark, 9, 1.3, 2.5, 1.7, true)
  box(look.dark, 11.5, 1.8, 1.5, 1.7, true)
  // The rear wing, chequered.
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) box(look.wing[(i + j) % 2] ?? '', i * 2, 2.5 + j * 2.25, 2, 2.25)
  // The cockpit: a dark frame round a light floor, a slot either side of the wheel.
  box(look.dark, 9.5, 3.3, 7.5, 7.4)
  box(look.body, 10.2, 4, 6.1, 6)
  box(look.dark, 11, 4.6, 5, 0.7, true)
  // The hood: a dark neck with two light bars, the light front, its ridge and the bumper.
  box(look.dark, 17, 3.2, 4, 7.6)
  box(look.body, 18.5, 4.4, 2.5, 1, true)
  box(look.body, 21, 3.2, 6.5, 7.6)
  box(look.dark, 21, 5.6, 5.5, 0.4, true)
  box(look.body, 20, 6, 6, 2)
  box(P.seat, 17.2, 6, 1.3, 2)
  box(P.spoke, 18.7, 6.2, 1.2, 1.6)
  box(P.seat, 26, 6.3, 2.8, 1.4)
  // The steering wheel: a gold octagon, dark inside, spokes to the hub.
  box(P.gold, 12.4, 4.6, 3.2, 4.8)
  box(P.gold, 11.6, 5.4, 4.8, 3.2)
  box(look.dark, 12.9, 5.4, 2.2, 3.2)
  box(look.dark, 12.4, 5.9, 3.2, 2.2)
  box(P.spoke, 13.7, 5.4, 0.6, 3.2)
  box(P.spoke, 12.4, 6.7, 3.2, 0.6)
  box(P.hub, 13.5, 6.5, 1, 1)
  for (const [fill, d] of Object.entries(paths)) svg('path', { d, fill }, root)
  return el
}

function build(s: Stage): number {
  const { W, mh } = s
  const L = Math.round(mh * 2.8)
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
    // The wordmark is uncovered from under the car's middle, so its soft edge never shows beside it.
    last = (t: number) => at(k(t))[0] + L * 0.2
  })
  uncover(s, last, total)
  return Math.max(total + 300, smoke.gone() - 300)
}

export const opening: Opening = { pictures: [LOGO], build }
