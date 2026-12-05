import palette from '../../../assets/openings/palette.json'
import type { Paint } from './debris'
import type { Rect } from './stage'

/**
 * Neutron NRG's buildings as paint lists, seen from the front: the grey
 * theater with its glass sign, the hut and the escalator at its foot, the
 * windmill tower behind them and the incinerator beside it, and the bamboo
 * and jungle trees round them.
 */
const P = palette.nrg
/** A block, in units: the scenery's snap grid. */
export const G = 14
/** The floor, in units from the wordmark's top. */
export const F = 430

/** How far the scene sits left of the wordmark's left edge, in blocks, to centre it on the cover. */
const SHIFT = 9
/** A column in blocks as units from the wordmark's left. */
export const X = (x: number) => (x - SHIFT) * G
/** A rect in blocks: x from the scene's left, y up from the floor to its bottom. */
export const B = (x: number, y: number, w: number, h: number): Rect => [
  X(x),
  F - (y + h) * G,
  w * G,
  h * G,
]

export const THEATER = { x: -5, w: 40, h: 30 }
export const HUT = { x: 31, w: 12 }
export const TOWER = { x: 47, w: 9, h: 60 }
/** The windmill's hub, in blocks. */
export const HUB = { x: 51, y: 47 }
export const INCINERATOR = { x: 60 }

/** The sign's small letters, three blocks wide except N, five high. */
const SMALL: Record<string, string[]> = {
  N: ['X..X', 'XX.X', 'X.XX', 'X..X', 'X..X'],
  E: ['XXX', 'X..', 'XXX', 'X..', 'XXX'],
  U: ['X.X', 'X.X', 'X.X', 'X.X', 'XXX'],
  T: ['XXX', '.X.', '.X.', '.X.', '.X.'],
  R: ['XX.', 'X.X', 'XX.', 'X.X', 'X.X'],
  O: ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'],
}
/** NRG, five blocks wide and seven high. */
const BIG = [
  ['X...X', 'XX..X', 'X.X.X', 'X.X.X', 'X..XX', 'X...X', 'X...X'],
  ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X.X..', 'X..X.', 'X...X'],
  ['.XXX.', 'X...X', 'X....', 'X.XXX', 'X...X', 'X...X', '.XXX.'],
]

/** A glyph's blocks with their top row at `top`, as block positions. */
const glyph = (rows: string[], x: number, top: number) =>
  rows.flatMap((row, r) => [...row].flatMap((c, k) => (c === 'X' ? [[x + k, top - r]] : [])))

/** The blocks round a set of lit blocks, none of them lit, inside the panel. */
function halo(lit: number[][], all: Set<string>, inside: (x: number, y: number) => boolean) {
  const out = new Map<string, number[]>()
  for (const [x = 0, y = 0] of lit)
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        if (dx && dy) continue
        const k = `${x + dx},${y + dy}`
        if (!all.has(k) && inside(x + dx, y + dy)) out.set(k, [x + dx, y + dy])
      }
  return [...out.values()]
}

const blocks = (list: number[][]) => list.map(([x = 0, y = 0]) => B(x, y, 1, 1))

/**
 * The sign: a glass wall with NEUTRON lit in ochre froglight and NRG under
 * it in ochre, verdant and pearlescent, each letter lighting the glass round
 * it. Returns the lit blocks and their glow, to paint, and the same blocks
 * in plain glass, to put the sign out.
 */
function sign(x: number, h: number): { lit: Paint; out: Paint } {
  const px = x + 1
  const py = h - 21
  const inside = (bx: number, by: number) => bx >= px && bx < px + 32 && by >= py && by < py + 16
  const yellow: number[][] = []
  let cx = x + 2
  for (const c of 'NEUTRON') {
    const rows = SMALL[c] ?? []
    yellow.push(...glyph(rows, cx, h - 7))
    cx += (rows[0]?.length ?? 0) + 1
  }
  const big = BIG.map((rows, i) => glyph(rows, x + 9 + i * 7, h - 13))
  yellow.push(...(big[0] ?? []))
  const groups: [number[][], string, string][] = [
    [yellow, P.signY, P.haloY],
    [big[1] ?? [], P.signG, P.haloG],
    [big[2] ?? [], P.signP, P.haloP],
  ]
  const all = new Set(groups.flatMap(([l]) => l.map(([a, b]) => `${a},${b}`)))
  const glows = groups.map(([l, , c]) => [c, blocks(halo(l, all, inside))] as [string, Rect[]])
  const lights = groups.map(([l, c]) => [c, blocks(l)] as [string, Rect[]])
  const every = [...glows, ...lights].flatMap(([, r]) => r)
  return { lit: [...glows, ...lights], out: [[P.glass, every]] }
}

/** The theater: a grey hall under a dark roof, its sign across the front and a darker wing of lit windows on the right. */
export function theater(): { look: Paint; out: Paint } {
  const { x, w, h } = THEATER
  const checker: Rect[] = []
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 8; j++)
      if ((i + j) % 2) checker.push(B(x + 1 + 2 * i, h - 21 + 2 * j, 2, 2))
  const wing: Rect[] = []
  for (let r = 0; r < 7; r++) wing.push(B(x + 35 + (r % 2), 4 + r * 3, 2, 2))
  const lamps: Rect[] = []
  for (let i = 0; i < 11; i++) lamps.push(B(x + 2 + 3 * i, h - 3, 1, 1))
  for (let i = 0; i < 7; i++) lamps.push(B(x + 3 + 4 * i, 5, 2, 2))
  const { lit, out } = sign(x, h)
  return {
    look: [
      [P.stone, [B(x, 0, 33, h)]],
      [P.stoneDark, [B(x, 0, 33, 1), B(x, 4, 33, 1), B(x, 8, 33, 1)]],
      [P.stoneSide, [B(x + 33, 0, w - 33, h)]],
      [P.stoneDark, [B(x + w - 1, 0, 1, h)]],
      [P.roof, [B(x, h - 4, w, 4), B(x + 12, h + 1, 3, 5)]],
      [
        P.roofDark,
        [
          B(x - 1, h, w + 2, 1),
          B(x + w + 1, h + 1, 2, 1),
          B(x + w + 2, h + 2, 2, 1),
          B(x + w + 3, h + 3, 2, 1),
          B(x + 11, h + 6, 5, 1),
        ],
      ],
      [P.glass, [B(x + 1, h - 21, 32, 16)]],
      [P.glass2, checker],
      ...lit,
      [P.lamp, [...lamps, ...wing]],
      [P.leaves, [B(x, 10, 1, 3), B(x, 15, 1, 2), B(x + 1, 11, 1, 1), B(x - 1, 13, 1, 4)]],
      [P.leavesDark, [B(x, 9, 1, 1), B(x, 14, 1, 1), B(x - 1, 12, 1, 1)]],
    ],
    out,
  }
}

/** The hut between the theater and the tower, where the escalator comes down. */
export function hut(): Paint {
  const { x, w } = HUT
  return [
    [P.hut, [B(x, 0, w, 9)]],
    [P.hutDark, [B(x + w - 1, 0, 1, 9), B(x, 0, w, 1)]],
    [P.roof, [B(x - 1, 9, w + 2, 1), B(x, 10, w, 1), B(x + 2, 11, w - 4, 1)]],
    [P.lamp, [B(x + 2, 3, 1, 3), B(x + 5, 3, 1, 3), B(x + 8, 3, 1, 3)]],
  ]
}

/** The escalator: down from its hood on the hill left of the theater to the hut, on pillars. */
export function escalator(): Paint {
  const band: Rect[] = []
  const rail: Rect[] = []
  const lamps: Rect[] = []
  for (let i = 0; i < 38; i++) {
    const top = 12 - Math.floor((i * 12) / 38)
    band.push(B(-7 + i, Math.max(0, top - 3), 1, Math.min(3, top)))
    rail.push(B(-7 + i, top, 1, 1))
    if (i % 9 === 4) band.push(B(-7 + i, 0, 1, top))
    if (i % 6 === 2) lamps.push(B(-7 + i, top - 2, 1, 1))
  }
  return [
    [P.esc, [...band, B(-10, 12, 6, 4), B(-10, 0, 1, 12), B(-5, 0, 1, 12)]],
    [P.escTop, [...rail, B(-11, 16, 8, 1)]],
    [P.lamp, [...lamps, B(-8, 13, 2, 2)]],
  ]
}

/** Climbing leaves on the tower: down its left side and hanging off the belt. */
const VINES: Rect[] = [
  B(46, 8, 1, 6),
  B(47, 12, 1, 9),
  B(46, 18, 1, 5),
  B(48, 20, 1, 4),
  B(56, 14, 1, 10),
  B(55, 19, 1, 6),
  B(57, 22, 1, 4),
  B(47, 29, 1, 7),
  B(48, 34, 1, 4),
]

/** The windmill tower: a wide base with a glass shaft, a belt, a narrower top carved in chevrons, and a stepped roof. */
export function tower(): Paint {
  const { x } = TOWER
  const frames: Rect[] = [B(x + 2, 2, 1, 22), B(x + 6, 2, 1, 22)]
  for (let k = 0; k < 5; k++) frames.push(B(x + 2, 2 + 5 * k, 5, 1))
  const chevrons: Rect[] = []
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 4; i++)
      chevrons.push(B(x + 1 + i, 32 + 6 * k + 3 - i, 1, 1), B(x + 7 - i, 32 + 6 * k + 3 - i, 1, 1))
  return [
    [P.tower, [B(x, 0, 9, 26), B(x + 1, 28, 7, 24)]],
    [P.towerDark, [B(x + 8, 0, 1, 26), B(x + 7, 28, 1, 24), B(x - 1, 26, 11, 2), ...chevrons]],
    [P.glass, [B(x + 3, 2, 3, 22)]],
    [P.towerDark, frames],
    [P.roofDark, [B(x, 52, 9, 1)]],
    [P.towerRoof, [B(x + 1, 53, 7, 2), B(x + 2, 55, 5, 2), B(x + 3, 57, 3, 2), B(x + 4, 59, 1, 1)]],
    [P.leaves, VINES],
  ]
}

/** The windmill's sails round the hub, as a pinwheel of spars with a board on one side of each. */
export function sails(): Paint {
  const { x, y } = HUB
  return [
    [
      P.sailSpar,
      [B(x + 1, y, 15, 1), B(x - 15, y, 15, 1), B(x, y + 1, 1, 15), B(x, y - 15, 1, 15)],
    ],
    [
      P.sail,
      [
        B(x + 4, y + 1, 12, 2),
        B(x - 15, y - 2, 12, 2),
        B(x - 2, y + 4, 2, 12),
        B(x + 1, y - 15, 2, 12),
      ],
    ],
    [P.roofDark, [B(x, y, 1, 1)]],
  ]
}

/** The incinerator right of the tower: a gabled hall, an annex, and a stack glowing at its mouth. */
export function incinerator(): Paint {
  const { x } = INCINERATOR
  const gable: Rect[] = []
  for (let k = 0; k < 6; k++) gable.push(B(x - 1 + k, 13 + k, 14 - 2 * k, 1))
  return [
    [P.inc, [B(x, 0, 12, 13), B(x + 12, 0, 5, 8)]],
    [P.incDark, [B(x + 11, 0, 1, 13), B(x + 16, 0, 1, 8), B(x + 17, 0, 4, 24)]],
    [P.incRoof, [...gable, B(x + 11, 8, 7, 1), B(x + 16, 24, 6, 2), B(x + 16, 0, 6, 2)]],
    [P.lamp, [B(x + 2, 3, 2, 4), B(x + 6, 3, 2, 4), B(x + 9, 8, 1, 2), B(x + 13, 3, 2, 2)]],
    [P.ember, [B(x + 17, 26, 4, 1)]],
  ]
}

/** A jungle tree on the ground at x, y blocks up: a short trunk under a rounded crown of `r`, lit top left. */
export function crown(x: number, y: number, r: number): Paint {
  const rows = [2 * r - 1, 2 * r + 1, 2 * r + 1, 2 * r - 1, 2 * r - 3]
  const light: Rect[] = []
  const dark: Rect[] = []
  rows.forEach((w, k) => {
    const left = x - Math.floor(w / 2)
    const at = y + 2 + k
    if (k === 0) dark.push(B(left, at, w, 1))
    else {
      light.push(B(left, at, w - 1, 1))
      dark.push(B(left + w - 1, at, 1, 1))
    }
  })
  return [
    [P.trunk, [B(x, y, 1, 2)]],
    [P.leaves, light],
    [P.leavesDark, dark],
  ]
}

/** One bamboo stalk on the floor at x, h blocks tall, ringed at its joints, with leaves at the top. */
export function bamboo(x: number, h: number): Paint {
  const joints: Rect[] = []
  for (let k = 3; k < h - 1; k += 3) joints.push(B(x, k, 1, 1))
  return [
    [P.bamboo, [B(x, 0, 1, h)]],
    [P.bambooDark, joints],
    [
      P.bambooLeaf,
      [B(x + 1, h - 2, 2, 1), B(x - 2, h - 4, 2, 1), B(x - 1, h - 1, 1, 2), B(x + 1, h - 6, 2, 1)],
    ],
  ]
}
