import palette from '../../../assets/openings/palette.json'
import { box, landing, type Isle } from './airport'
import { LOGO, type Opening } from './stage'

/**
 * FUN GUS Islands: the Citadel Airport's landing on the FUN GUS Islands
 * instead. The park's mushrooms stand far off in one flat colour, as on The
 * Loop, red and tan ones grow before the runway wall, and the airport the
 * plane taxis past is the giant mushroom: a wide oval cap with glass spots
 * over a glowing frill, on a white bell dome with glass windows.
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
    /** Rows of a rounded shape, w wide at its widest and h high from y down, as a share of w at each row's middle. */
    const rows = (
      top: number,
      h: number,
      w: number,
      n: number,
      k: (f: number) => number,
      bg: string,
    ) => {
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n
        const rw = w * k(f)
        box(g, [x - rw / 2, top + (h * i) / n, rw, h / n + 1], bg, 0, false)
      }
    }
    // The white bell dome with its glass windows.
    const D = mh * 2.2
    const dh = mh * 1.6
    const crown = base - dh
    rows(crown, dh, D, 8, (f) => 0.5 + 0.5 * Math.sqrt(1 - (1 - f) ** 2), P.dome)
    for (const [wx, wy, ww] of [
      [-0.38, 0.72, 0.14],
      [-0.16, 0.6, 0.16],
      [0.08, 0.7, 0.16],
      [0.3, 0.58, 0.13],
      [-0.02, 0.32, 0.12],
      [0.4, 0.75, 0.08],
    ] as const)
      box(g, [x + D * wx - (D * ww) / 2, crown + dh * wy, D * ww, mh * 0.22], P.glass, 0, false)
    // The glowing frill hanging from under the cap onto the dome.
    box(g, [x - D * 0.42, crown - mh * 0.1, D * 0.84, mh * 0.16], P.ring, 0, false)
    for (const [fx, fl] of [
      [-0.36, 0.22],
      [-0.18, 0.34],
      [0.0, 0.18],
      [0.16, 0.3],
      [0.32, 0.2],
    ] as const)
      box(g, [x + D * fx - mh * 0.07, crown, mh * 0.14, mh * fl], P.ring, 0, false)
    // The cap: a wide flat oval, red with glass spots.
    const C = mh * 3.2
    const ch = mh * 0.9
    const capTop = crown - mh * 0.05 - ch
    rows(capTop, ch, C, 7, (f) => Math.sqrt(1 - (1 - f * 1.15) ** 2) * 0.98 + 0.02, P.cap)
    box(g, [x - C * 0.44, capTop + ch * 0.86, C * 0.88, ch * 0.14], P.capDark, 0, false)
    for (const [sx, sy, sw] of [
      [-0.42, 0.45, 0.07],
      [-0.2, 0.18, 0.13],
      [-0.28, 0.55, 0.05],
      [-0.05, 0.6, 0.06],
      [0.15, 0.35, 0.1],
      [0.33, 0.45, 0.06],
      [0.45, 0.4, 0.04],
      [0.2, 0.68, 0.05],
    ] as const)
      box(g, [x + C * sx - (C * sw) / 2, capTop + ch * sy, C * sw, ch * 0.2], P.spot, 0, false)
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
