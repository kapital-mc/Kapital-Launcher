import palette from '../../../assets/openings/palette.json'
import { box, landing, type Isle } from './airport'
import { LOGO, type Opening } from './stage'

/**
 * FUN GUS Islands: the Citadel Airport's landing on the FUN GUS Islands
 * instead. The park's mushrooms stand far off in one flat colour, as on The
 * Loop, red and tan ones grow before the runway wall, and the airport the
 * plane taxis past is the giant mushroom: a wide flat spotted cap over a
 * glowing ring, on a glass dome.
 */
const P = palette.fungus

const fungus: Isle = {
  P,
  far: (_g, col, reach, horizon, { mh }, rand) => {
    for (let x = -mh * 2; x < reach + mh; x += mh * (1.1 + rand() * 0.9)) {
      const z = mh * (0.5 + rand() * 0.5)
      const top = horizon - z * (0.9 + rand() * 0.8)
      const m = col(x)
      box(m, [x - z * 0.08, top, z * 0.16, horizon - top + 1], P.hillFar, 0, false)
      box(m, [x - z / 2, top - z * 0.28, z, z * 0.3], P.hillFar, 0, false)
      box(m, [x - z * 0.32, top - z * 0.46, z * 0.64, z * 0.2], P.hillFar, 0, false)
    }
  },
  hall: (rise, tx, base, mh) => {
    const x = tx + mh * 1.1
    const g = rise(x, 200)
    // The glass dome, stepped in towards its top.
    const D = mh * 2.6
    const dh = mh * 1.1
    const steps = [1, 0.94, 0.84, 0.7, 0.5]
    steps.forEach((k, i) => {
      const y = base - (dh * (i + 1)) / steps.length
      box(g, [x - (D * k) / 2, y, D * k, base - y], P.dome, 0, false)
    })
    for (const k of [-0.3, 0, 0.3])
      box(g, [x + D * k - mh * 0.04, base - dh * 0.8, mh * 0.08, dh * 0.8], P.domeShade, 0, false)
    // The ring of light on the dome's crown, under the cap.
    const crown = base - dh
    box(g, [x - mh * 0.55, crown - mh * 0.12, mh * 1.1, mh * 0.14], P.ring, 0, false)
    box(g, [x - mh * 0.2, crown - mh * 0.3, mh * 0.4, mh * 0.2], P.stem, 0)
    // The cap: wide and flat, a little domed, with white spots.
    const C = mh * 3
    const under = crown - mh * 0.3
    box(g, [x - C / 2, under - mh * 0.12, C, mh * 0.12], P.capDark, 0, false)
    box(g, [x - C / 2, under - mh * 0.3, C, mh * 0.2], P.cap, 0)
    box(g, [x - C * 0.42, under - mh * 0.46, C * 0.84, mh * 0.18], P.cap, 0)
    box(g, [x - C * 0.26, under - mh * 0.58, C * 0.52, mh * 0.14], P.cap, 0)
    for (const [sx, sy, sw] of [
      [-0.4, 0.22, 0.1],
      [-0.2, 0.4, 0.12],
      [0.02, 0.3, 0.1],
      [0.22, 0.42, 0.1],
      [0.36, 0.2, 0.08],
      [-0.06, 0.52, 0.08],
    ] as const)
      box(g, [x + C * sx, under - mh * sy, C * sw, mh * 0.08], P.spot, 0, false)
  },
  plant: (g, x, ground, mh, rand) => {
    const z = mh * (0.32 + rand() * 0.3)
    const stem = mh * (0.25 + rand() * 0.45)
    const cap = ground - stem
    box(g, [x - z * 0.1, cap, z * 0.2, stem], P.shroomStem, 0)
    if (rand() < 0.55) {
      box(g, [x - z / 2, cap - z * 0.42, z, z * 0.44], P.red, 0)
      box(g, [x - z * 0.32, cap - z * 0.62, z * 0.64, z * 0.22], P.red, 0)
      for (const [fx, fy] of [
        [-0.3, -0.3],
        [0.12, -0.2],
        [-0.05, -0.55],
      ] as const)
        box(g, [x + fx * z, cap + fy * z, z * 0.12, z * 0.12], P.shroomSpot, 0, false)
    } else {
      box(g, [x - z * 0.62, cap - z * 0.2, z * 1.24, z * 0.2], P.tan, 0)
    }
  },
}

export const opening: Opening = { pictures: [LOGO], build: landing(fungus) }
