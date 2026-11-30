import palette from '../../../assets/openings/palette.json'
import { box, landing, type Isle } from './airport'
import { LOGO, type Opening } from './stage'

/**
 * FUN GUS Islands: the Citadel Airport's landing on the FUN GUS Islands'
 * airfield instead, with the giant red mushroom on its glass dome far off
 * and red and tan mushrooms before the runway wall.
 */
const P = palette.fungus

const fungus: Isle = {
  P,
  far: (col, reach, horizon, { mh, W }, rand) => {
    // Small far mushrooms in the hills' colour, then the giant one left of the wordmark, where the far layer comes to rest.
    for (const k of [0.1, 0.35, 0.95]) {
      const x = reach * k + (rand() - 0.5) * mh
      const g = col(x)
      const h = mh * (0.5 + rand() * 0.4)
      const w = mh * (0.7 + rand() * 0.4)
      box(g, [x - w * 0.12, horizon - h, w * 0.24, h], P.hillFar, 0, false)
      box(g, [x - w / 2, horizon - h - w * 0.2, w, w * 0.25], P.hillFar, 0, false)
      box(g, [x - w * 0.32, horizon - h - w * 0.34, w * 0.64, w * 0.16], P.hillFar, 0, false)
    }
    const x = W * 0.18
    const g = col(x)
    const dome = mh * 0.9
    const D = mh * 2.8
    for (const [f, k] of [
      [0, 1],
      [0.4, 0.82],
      [0.75, 0.56],
    ] as const)
      box(
        g,
        [x - (D * k) / 2, horizon - dome * (1 - f) - dome * f, D * k, dome * (1 - f)],
        P.dome,
        0,
      )
    box(g, [x - D * 0.4, horizon - dome * 0.55, D * 0.1, dome * 0.12], P.domeShade, 0, false)
    const stemTop = horizon - dome - mh * 1.1
    box(g, [x - mh * 0.35, stemTop, mh * 0.7, mh * 1.1 + 1], P.stem, 0)
    box(g, [x - mh * 0.62, stemTop, mh * 1.24, mh * 0.1], P.ring, 0, false)
    const C = mh * 3.2
    const ch = mh * 1.3
    for (const [f, k] of [
      [0, 1],
      [0.35, 0.86],
      [0.62, 0.66],
      [0.84, 0.4],
    ] as const)
      box(
        g,
        [
          x - (C * k) / 2,
          stemTop - ch * (f + 0.16),
          C * k,
          ch * 0.16 + 1 + (f === 0 ? 0 : ch * 0.27),
        ],
        P.cap,
        0,
      )
    box(g, [x - C / 2, stemTop - mh * 0.1, C, mh * 0.12], P.capDark, 0, false)
    for (const [sx, sy, sz] of [
      [-0.32, 0.25, 0.16],
      [0.05, 0.5, 0.2],
      [0.3, 0.3, 0.13],
      [-0.12, 0.78, 0.12],
      [0.18, 0.12, 0.1],
    ] as const)
      box(
        g,
        [x + C * sx, stemTop - ch * sy - ch * 0.2, mh * sz * 2, mh * sz * 1.5],
        P.spot,
        0,
        false,
      )
  },
  plant: (g, x, ground, mh, rand) => {
    const red = rand() < 0.6
    const z = mh * (0.35 + rand() * 0.35)
    const stem = mh * (0.18 + rand() * 0.22)
    box(g, [x - z * 0.12, ground - stem, z * 0.24, stem], P.shroomStem, 0)
    box(g, [x - z / 2, ground - stem - z * 0.28, z, z * 0.3], red ? P.red : P.tan, 0)
    box(g, [x - z * 0.3, ground - stem - z * 0.46, z * 0.6, z * 0.2], red ? P.red : P.tan, 0)
    if (red)
      box(g, [x - z * 0.12, ground - stem - z * 0.36, z * 0.16, z * 0.12], P.shroomSpot, 0, false)
  },
}

export const opening: Opening = { pictures: [LOGO], build: landing(fungus) }
