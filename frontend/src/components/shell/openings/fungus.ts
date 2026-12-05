import palette from '../../../assets/openings/palette.json'
import { box, landing, painter, spin, type Isle } from './airport'
import { LOGO, type Opening, type Stage } from './stage'

/**
 * FUN GUS Islands: the Citadel Airport's landing on the FUN GUS Islands
 * instead. The park's mushrooms stand far off in one flat colour, as on The
 * Loop, red and tan ones grow before the runway wall, and the airport the
 * plane taxis past is the giant mushroom: a wide oval cap with glass spots
 * over a glowing frill, on a white bell dome with glass windows.
 */
const P = palette.fungus
const M = palette.moebelbiel

/**
 * The Sergeant Möbelbiel 1 from its left side, nose to the left as it lands,
 * after the author's traced side shot: a long plank fuselage with the wing
 * edge along its roof, a stepped glass nose with the front wing under it, two
 * jet pods each with its propeller in front, three wheels with lit end rods
 * between them, exhausts at the back, the rear propeller and the tall rudder
 * in the Swedish flag.
 */
function moebelbiel(s: Stage, g: Element) {
  const at = painter(g, (s.mh * 2) / 34, 16, 8.3)
  // The rudder: a stepped fin rising off the roof at the back, blue with the yellow cross.
  at(25, -1.4, 7.2, 1.4, M.blue)
  at(25.8, -2.8, 6.2, 1.4, M.blue)
  at(26.6, -4.2, 5.2, 1.4, M.blue)
  at(27.4, -5.6, 3.8, 1.4, M.blue)
  at(28.4, -6.6, 2.2, 1, M.blue)
  at(25.8, -3.2, 6.2, 0.6, M.yellow, false)
  at(28.4, -6.6, 0.7, 6.6, M.yellow, false)
  // The fuselage and the wing's edge along its roof.
  at(3.5, 0, 29, 6.6, M.body)
  at(3, 0, 30, 1, M.edge)
  at(3, 0.8, 30, 0.3, M.bodyDark, false)
  at(3.5, 6, 29, 0.6, M.bodyDark, false)
  // The stepped glass nose and the front wing under it.
  at(2.4, 0.4, 1.6, 1.4, M.glass, false)
  at(1.4, 1.6, 2.6, 1.4, M.glass, false)
  at(0.4, 2.8, 3.6, 2.8, M.glass, false)
  at(0.4, 2.8, 0.3, 2.8, M.frame, false)
  at(1.4, 1.6, 0.3, 1.2, M.frame, false)
  at(2.4, 0.4, 0.3, 1.2, M.frame, false)
  at(-1.6, 4.4, 8, 0.4, M.frame, false)
  at(0, 4.1, 4, 0.4, M.blue, false)
  // Windows, a grate, and the jet pods with a propeller turning before each.
  at(8.5, 1.5, 6, 1.6, M.glass, false)
  at(17, 1.5, 1.2, 1.1, M.frame, false)
  at(22.8, 2, 0.9, 1, M.glass, false)
  at(25.6, 2.2, 0.8, 0.7, M.glass, false)
  at(28, 1.5, 4, 1, M.glass, false)
  at(8, 2.8, 4.6, 4.3, M.pod)
  at(18, 2.8, 5.6, 5, M.pod)
  spin(s, at(7.4, 2.4, 0.4, 5, M.prop, false))
  spin(s, at(17.4, 2.4, 0.4, 5.8, M.prop, false))
  // Exhaust flames at the back, the rear propeller and the end rods under the floor.
  at(29.4, 3.6, 1.8, 0.4, M.flame, false)
  at(29.8, 4.4, 1.6, 0.4, M.flame, false)
  at(29.4, 5.2, 1.8, 0.4, M.flame, false)
  at(32.2, -0.4, 1.4, 8.4, M.body)
  spin(s, at(33.8, -1, 0.4, 9.6, M.prop, false))
  for (const x of [5.5, 13, 25.6]) at(x, 6.6, 2.6, 0.3, M.rod, false)
  // Three wheels: octagons of dark rubber round a hub.
  for (const x of [4.5, 16, 28.5]) {
    at(x - 1.1, 6, 2.2, 2.3, M.wheel)
    at(x - 1.3, 6.3, 2.6, 1.7, M.wheel)
    at(x - 0.35, 6.8, 0.7, 0.7, M.hub, false)
  }
}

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
    const x = tx + mh * 1.8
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
    // The white half sphere with its glass windows.
    const D = mh * 2.4
    const dh = D / 2
    const crown = base - dh
    rows(crown, dh, D, 10, (f) => Math.sqrt(1 - (1 - f) ** 2), P.dome)
    for (const [wx, wy, ww] of [
      [-0.38, 0.72, 0.14],
      [-0.16, 0.6, 0.16],
      [0.08, 0.7, 0.16],
      [0.3, 0.58, 0.13],
      [-0.02, 0.32, 0.12],
      [0.4, 0.75, 0.08],
    ] as const)
      box(g, [x + D * wx - (D * ww) / 2, crown + dh * wy, D * ww, mh * 0.22], P.glass, 0, false)
    // The glowing frill round the dome where the cap sits on it, dripping down its sides.
    const neck = crown + dh * 0.25
    const nw = D * Math.sqrt(1 - 0.75 ** 2)
    box(g, [x - nw / 2, neck - mh * 0.04, nw, mh * 0.16], P.ring, 0, false)
    for (const [fx, fl] of [
      [-0.28, 0.2],
      [-0.14, 0.32],
      [0.0, 0.18],
      [0.13, 0.28],
      [0.27, 0.18],
    ] as const)
      box(g, [x + D * fx - mh * 0.07, neck, mh * 0.14, mh * fl], P.ring, 0, false)
    // The cap: a wide oval, round above and below, red with glass spots and darker on its underside.
    const C = mh * 3.1
    const ch = mh * 0.85
    const capTop = neck + mh * 0.06 - ch
    rows(capTop, ch, C, 10, (f) => Math.sqrt(1 - (2 * f - 1) ** 2), P.cap)
    rows(capTop + ch * 0.8, ch * 0.2, C * 0.72, 2, (f) => Math.sqrt(1 - f ** 2), P.capDark)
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
  craft: moebelbiel,
  // From two thirds up the cover, on a flatter glide than the Citadel's, so it is seen to land (the author, 2026-12-01).
  approach: { from: [0.8, 0.5], slope: 0.05, dive: 5 },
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
