import nose from '../../../assets/openings/maglev-nose.png'
import car from '../../../assets/openings/maglev-car.png'
import tail from '../../../assets/openings/maglev-tail.png'
import palette from '../../../assets/openings/palette.json'
import { LOGO, part, seeded, type Opening, type Stage } from './stage'
import { uncover } from './mark'

/**
 * Maglev: an eight-car train runs across the screen at speed on its guideway,
 * nose leading left, and the wordmark is there in its wake, uncovered from
 * the right as the last car passes, and the guideway runs out left behind it.
 */
const P = palette.maglev
const CARS = 8
const START = 220

function build(s: Stage): number {
  const W = s.W
  const Ht = Math.round(s.mh * 1.12)
  const top = s.top + Math.round((s.mh - Ht) / 2)
  const CAR = Math.round(W * 0.34)
  const len = CAR * CARS
  const RUN = Math.round((1.45 * W + len) / (0.007 * W))
  const way = Math.round(top + Ht + Math.max(3, Ht * 0.12))
  // The guideway runs out first, with the levitation glow on its top edge.
  const beam = part(s.cover, [0, way, W, Math.max(3, Math.round(Ht * 0.07))], {
    bg: P.beam,
    origin: '100% 0',
  })
  beam.style.borderTop = `1px solid ${P.glow}`
  s.play(beam, [{ transform: 'scaleX(0)' }, { transform: 'none' }], {
    duration: 260,
    easing: s.motion.ease.glide,
  })
  const train = part(s.cover, [0, top, len, Ht], { z: 2 })
  for (let i = 0; i < CARS; i++) {
    const src = i === 0 ? nose : i === CARS - 1 ? tail : car
    part(train, [i * CAR, -Ht / 10, CAR + 1, Ht * 1.2], { pic: { src, pixels: true } })
  }
  const lift = Math.max(2, Ht * 0.12)
  const skirt = part(
    train,
    [Ht * 0.5, Ht + lift - Math.max(2, Ht * 0.04), len - Ht * 0.6, Math.max(2, Ht * 0.04)],
    {
      bg: P.glow,
    },
  )
  skirt.style.boxShadow = `0 0 10px 2px ${P.glowHalo}`
  // Wind behind the last car.
  const rand = seeded(31)
  for (let i = 0; i < 5; i++) {
    const y = (Ht * (12 + i * 18 + rand() * 6)) / 100
    part(train, [len, y, W * (0.18 + rand() * 0.22), 1], { bg: P.wind })
  }
  const from = W
  const to = -len - W * 0.45
  s.play(train, [{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], {
    duration: RUN,
    delay: START,
    easing: 'linear',
  })
  // The wordmark is uncovered behind the tail: a window that opens from the right as the tail passes.
  const tailAt = (x: number) => START + (RUN * (from + len - x)) / (from - to)
  const t0 = tailAt(s.left + s.mw)
  const gone = START + RUN
  uncover(s, (t) => from + len + ((to - from) * Math.max(0, t - START)) / RUN, gone)
  // The wordmark settles a touch after the draught of the train.
  s.play(s.box, [{ transform: `translateX(${-6 * s.u}px)` }, { transform: 'none' }], {
    duration: 420,
    delay: t0,
    easing: s.motion.ease.out,
  })
  // The guideway leaves the way it came: its right end runs out left with the tail.
  s.play(beam, [{ transform: 'none' }, { transform: `translateX(${-W}px)` }], {
    duration: tailAt(0) - tailAt(W),
    delay: tailAt(W),
    easing: 'linear',
    fill: 'forwards',
  })
  // The wordmark holds a moment after the train has gone.
  return gone + 420
}

export const opening: Opening = { pictures: [nose, car, tail, LOGO], build }
