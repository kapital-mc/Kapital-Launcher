import palette from '../../../assets/openings/palette.json'
import type { Paint } from './debris'
import type { Rect } from './stage'

/**
 * Neutron NRG's buildings as paint lists, seen from the front: the grey
 * theater on its hill with the glass sign, the escalator from its right side
 * down to the hut, the windmill tower behind the hut and the incinerator
 * beside it, and the bamboo, wood and trees round them.
 */
const P = palette.nrg
/** A block, in units: the scenery's snap grid. */
export const G = 12
/** The floor, in units from the wordmark's top. */
export const F = 430

/** A column in blocks as units from the wordmark's left. */
export const X = (x: number) => x * G
/** A rect in blocks: x from the wordmark's left, y up from the floor to its bottom. */
export const B = (x: number, y: number, w: number, h: number): Rect => [
  X(x),
  F - (y + h) * G,
  w * G,
  h * G,
]

/** The hill under the theater: its top, and how far it slopes away each side. */
export const HILL = { x0: -16, x1: 34, h: 5 }
export const THEATER = { x: -10, y: HILL.h, w: 40, h: 28 }
export const TOWER = { x: 40, w: 18 }
/** The windmill's hub, in blocks. */
export const HUB = { x: 48, y: 50 }
export const INCINERATOR = { x: 63 }

/** The sign's small letters, five high, the left stroke two blocks thick. */
const SMALL: Record<string, string[]> = {
  N: ['XX..X', 'XXX.X', 'XX.XX', 'XX..X', 'XX..X'],
  E: ['XXXX', 'XX..', 'XXX.', 'XX..', 'XXXX'],
  U: ['XX.X', 'XX.X', 'XX.X', 'XX.X', 'XXXX'],
  T: ['XXXX', '.XX.', '.XX.', '.XX.', '.XX.'],
  R: ['XXX.', 'XX.X', 'XXX.', 'XX.X', 'XX.X'],
  O: ['XXXX', 'XX.X', 'XX.X', 'XX.X', 'XXXX'],
}
/** NRG, seven blocks wide and high, every stroke two blocks thick. */
const BIG = [
  ['XX...XX', 'XXX..XX', 'XXXX.XX', 'XX.XXXX', 'XX..XXX', 'XX...XX', 'XX...XX'],
  ['XXXXXX.', 'XX...XX', 'XX...XX', 'XXXXXX.', 'XX.XX..', 'XX..XX.', 'XX...XX'],
  ['.XXXXX.', 'XX...XX', 'XX.....', 'XX..XXX', 'XX...XX', 'XX...XX', '.XXXXX.'],
]

/** A glyph's blocks with their top row at `top`, as block positions. */
const glyph = (rows: string[], x: number, top: number) =>
  rows.flatMap((row, r) => [...row].flatMap((c, k) => (c === 'X' ? [[x + k, top - r]] : [])))

/** The blocks beside a set of lit blocks, none of them lit, inside the panel. */
function halo(lit: number[][], all: Set<string>, inside: (x: number, y: number) => boolean) {
  const out = new Map<string, number[]>()
  for (const [x = 0, y = 0] of lit)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const k = `${x + dx},${y + dy}`
      if (!all.has(k) && inside(x + dx, y + dy)) out.set(k, [x + dx, y + dy])
    }
  return [...out.values()]
}

const blocks = (list: number[][]) => list.map(([x = 0, y = 0]) => B(x, y, 1, 1))

/**
 * The sign: a glass wall with NEUTRON lit in ochre froglight and NRG under
 * it in ochre, verdant and pearlescent, its G ending under NEUTRON's last N,
 * each letter lighting the glass beside it. Returns the lit blocks and their
 * glow, to paint, and the same blocks in plain glass, to put the sign out.
 */
function sign(x: number, top: number): { lit: Paint; out: Paint } {
  const inside = (bx: number, by: number) =>
    bx > x && bx < x + THEATER.w - 1 && by >= top - 16 && by < top
  const yellow: number[][] = []
  let cx = x + 2
  for (const c of 'NEUTRON') {
    const rows = SMALL[c] ?? []
    yellow.push(...glyph(rows, cx, top - 2))
    cx += (rows[0]?.length ?? 0) + 1
  }
  // NEUTRON ends at cx - 1, after its gap: NRG's G ends there too.
  const big = BIG.map((rows, i) => glyph(rows, cx - 24 + i * 8, top - 8))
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

/** The hill the theater stands on, stepped down at both ends, grass on every step. */
export function hill(): Paint {
  const { x0, x1, h } = HILL
  const rows = Array.from({ length: h }, (_, k) => [x0 + 2 * k, x1 - k] as const)
  const grass: Rect[] = []
  rows.forEach(([L, R], k) => {
    const [l, r] = rows[k + 1] ?? [R, R]
    grass.push(B(L, k, l - L, 1), B(r, k, R - r, 1))
  })
  return [
    [P.mound, rows.map(([L, R], k) => B(L, k, R - L, 1))],
    [P.moundGrass, grass],
  ]
}

/** The theater: a grey hall under a dark roof, its whole front above the doors the glass sign, ending at the sign's right edge. */
export function theater(): { look: Paint; out: Paint } {
  const { x, y, w, h } = THEATER
  const top = y + h - 5
  const checker: Rect[] = []
  for (let i = 0; i < (w - 2) / 2; i++)
    for (let j = 0; j < 8; j++)
      if ((i + j) % 2) checker.push(B(x + 1 + 2 * i, top - 16 + 2 * j, 2, 2))
  const lamps: Rect[] = []
  for (let i = 0; i < 13; i++) lamps.push(B(x + 2 + 3 * i, y + h - 3, 1, 1))
  for (let i = 0; i < 9; i++) lamps.push(B(x + 3 + 4 * i, y + 3, 2, 2))
  const { lit, out } = sign(x, top)
  return {
    look: [
      [P.stone, [B(x, y, w, h)]],
      [P.stoneDark, [B(x, y, w, 1), B(x + w - 1, y, 1, h), B(x, top - 17, w, 1)]],
      [P.roof, [B(x, y + h - 4, w, 4), B(x + 12, y + h + 1, 3, 5)]],
      [
        P.roofDark,
        [
          B(x - 1, y + h, w + 2, 1),
          B(x + w + 1, y + h + 1, 2, 1),
          B(x + w + 2, y + h + 2, 2, 1),
          B(x + w + 3, y + h + 3, 2, 1),
          B(x + 11, y + h + 6, 5, 1),
        ],
      ],
      [P.glass, [B(x + 1, top - 16, w - 2, 16)]],
      [P.glass2, checker],
      ...lit,
      [P.lamp, lamps],
      [
        P.leaves,
        [B(x, y + 4, 1, 4), B(x, y + 11, 1, 3), B(x + 1, y + 6, 1, 2), B(x - 1, y + 8, 1, 5)],
      ],
      [P.leavesDark, [B(x, y + 3, 1, 1), B(x - 1, y + 7, 1, 1), B(x + w - 1, y + 2, 1, 6)]],
    ],
    out,
  }
}

/** The escalator: down from the theater's right side to the hut's left, on two pillars. */
export function escalator(): Paint {
  const band: Rect[] = []
  const rail: Rect[] = []
  const lamps: Rect[] = []
  const x0 = THEATER.x + THEATER.w
  for (let i = 0; i < 13; i++) {
    const top = 15 - i
    band.push(B(x0 + i, top - 2, 1, 2))
    rail.push(B(x0 + i, top, 1, 1))
    if (i === 4 || i === 9) band.push(B(x0 + i, 0, 1, top - 2))
    if (i % 4 === 1) lamps.push(B(x0 + i, top - 1, 1, 1))
  }
  return [
    [P.esc, band],
    [P.escTop, rail],
    [P.lamp, lamps],
  ]
}

/** The hut in front of the tower: a roof on two stilts, a lamp under it. */
export function hut(): Paint {
  const x = TOWER.x + 2
  return [
    [P.hutDark, [B(x, 0, 1, 9), B(x + 13, 0, 1, 9)]],
    [P.roofDark, [B(x - 1, 9, 16, 1)]],
    [P.roof, [B(x, 10, 14, 1), B(x + 2, 11, 10, 1)]],
    [P.lamp, [B(x + 6, 8, 2, 1)]],
  ]
}

/** Leaves up the tower's sides. */
const VINES: Rect[] = [
  B(39, 6, 1, 8),
  B(40, 11, 1, 9),
  B(39, 17, 1, 6),
  B(41, 20, 1, 5),
  B(58, 12, 1, 10),
  B(57, 19, 1, 6),
  B(59, 22, 1, 4),
  B(41, 30, 1, 8),
  B(42, 35, 1, 5),
  B(56, 33, 1, 6),
]

/**
 * A line of black waves across the tower at y, from x0 to x1: one block up,
 * one down, two blocks to each crest.
 */
const waves = (x0: number, x1: number, y: number) => {
  const out: Rect[] = []
  for (let x = x0; x < x1; x++) out.push(B(x, y + (Math.floor((x - x0) / 2) % 2), 1, 1))
  return out
}

/**
 * The windmill tower, grey: a wide base with a glass shaft, a belt, a
 * narrower top with a gate at its foot, black waves round both, and a
 * low stepped black roof.
 */
export function tower(): Paint {
  const { x, w } = TOWER
  const ux = x + 2
  const uw = w - 4
  const frames: Rect[] = [B(x + 7, 2, 1, 22), B(x + 11, 2, 1, 22)]
  for (let k = 0; k < 5; k++) frames.push(B(x + 7, 2 + 5 * k, 5, 1))
  const roof: Rect[] = []
  for (let k = 0; uw - 2 * k > 0; k++) roof.push(B(ux + k, 53 + k, uw - 2 * k, 1))
  return [
    [P.towerStone, [B(x, 0, w, 26), B(ux, 28, uw, 25)]],
    [P.towerDark, [B(x + w - 1, 0, 1, 26), B(ux + uw - 1, 28, 1, 25), B(x - 1, 26, w + 2, 2)]],
    [P.glass, [B(x + 8, 2, 3, 22)]],
    [
      P.accent,
      [
        ...frames,
        ...waves(x, x + w, 23),
        ...waves(ux, ux + uw, 37),
        ...waves(ux, ux + uw, 44),
        B(x + 7, 28, 4, 3),
        B(x + 8, 31, 2, 1),
      ],
    ],
    [P.roofDark, [B(ux - 1, 53, uw + 2, 1)]],
    [P.towerRoof, roof],
    [P.leaves, VINES],
  ]
}

/** The windmill's sails round the hub, as a pinwheel of spars with a board on one side of each. */
export function sails(): Paint {
  const { x, y } = HUB
  return [
    [
      P.sailSpar,
      [B(x + 1, y, 18, 1), B(x - 18, y, 18, 1), B(x, y + 1, 1, 18), B(x, y - 18, 1, 18)],
    ],
    [
      P.sail,
      [
        B(x + 4, y + 1, 15, 2),
        B(x - 18, y - 2, 15, 2),
        B(x - 2, y + 4, 2, 15),
        B(x + 1, y - 18, 2, 15),
      ],
    ],
    [P.accent, [B(x, y, 1, 1)]],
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

/** The wood piled in front of the theater's left end, in stepped columns. */
export function wood(): Paint {
  const tops = [4, 6, 9, 7, 10, 6, 5, 8, 4, 3]
  const x0 = -22
  return [
    [P.wood, tops.map((h, i) => B(x0 + i, 0, 1, h))],
    [P.woodDark, tops.map((h, i) => B(x0 + i, 0, 1, Math.max(1, h - 3)))],
  ]
}

/** Trees as the other openings draw them, a tree block two blocks: a trunk under a crown three tree blocks wide and two high, lit along its top. */
export interface Trees {
  trunk: Rect[]
  crown: Rect[]
  leaf: Rect[]
}
/** A tree block, in blocks. */
const T = 2

/** A tree standing at x, y blocks up, its trunk `tall` tree blocks high. */
export function tree(t: Trees, x: number, y: number, tall: number) {
  t.trunk.push(B(x, y, T, tall * T))
  t.crown.push(B(x - T, y + tall * T, 3 * T, 2 * T))
  t.leaf.push(B(x - T, y + (tall + 2) * T - 1, 3 * T, 1))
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
