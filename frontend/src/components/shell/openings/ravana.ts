import palette from '../../../assets/openings/palette.json'
import { curse } from './curse'
import { scenery, type Scenery } from './scenery'
import { LOGO, LW, enter, group, pick, seeded, type Opening, type Rand, type Stage } from './stage'

/**
 * Ravana Ruins: the Wet Lands from the wiki picture, tall stone columns with
 * jungle on their tops and ledges, and the ruins on their own column under
 * the wordmark. The curse pours out of the doorway and takes the wordmark,
 * which shows through where it has passed. The ruins stand from the start;
 * the canopy and the columns around them rise from below, nearest first.
 */
const P = palette.ravana
/** The ruins' column, under the wordmark's middle, and the top of its stone. */
const RX = LW / 2
const RT = 430
/** When the near and the far columns start to rise, in ms; those further out from the ruins a little later. */
const RISE_NEAR = 60
const RISE_FAR = 260

interface Pillar {
  cx: number
  w: number
  top: number
  body: string
  band?: string
  leaf: string[]
}

/** A stone column, stepped wider towards the foot, with banded ledges and jungle on its top. */
function pillar(sc: Scenery, l: Element, rand: Rand, p: Pillar) {
  const bottom = sc.B0 + 20
  const hgt = bottom - p.top
  const steps = [
    [0, 0.72],
    [0.22, 0.86],
    [0.5, 1],
  ] as const
  steps.forEach(([f, k], j) => {
    const nudge = j === 1 ? (rand() - 0.5) * p.w * 0.1 : 0
    sc.blk(
      l,
      [p.cx - (p.w * k) / 2 + nudge, p.top + f * hgt, p.w * k, hgt * (1 - f)],
      p.body,
      false,
    )
  })
  for (let y = p.top + 30; p.band && y < bottom; y += 26 + rand() * 40) {
    if (rand() < 0.55) {
      sc.blk(
        l,
        [p.cx - p.w / 2 + (Math.floor(rand() * 3) * p.w) / 6, y, p.w * (0.3 + rand() * 0.4), 12],
        p.band,
      )
    }
    if (rand() < 0.35) {
      const z = 18 + rand() * 22
      const side = rand() < 0.5 ? -1 : 1
      sc.blk(l, [p.cx + (side * p.w) / 2 - z / 2, y, z, z * 0.7], pick(rand, p.leaf))
    }
  }
  for (let j = 0; j < 7; j++) {
    const z = p.w * (0.45 + rand() * 0.45)
    const x = p.cx - p.w / 2 + rand() * (p.w - z * 0.6) - z * 0.2
    sc.blk(l, [x, p.top - z * 0.45 + rand() * 10, z, z * 0.6], pick(rand, p.leaf), !!p.band)
  }
}

/** The far columns, the near ones, the ruins on theirs, and the canopy below. */
function wetLands(s: Stage, sc: Scenery, rand: Rand) {
  const far = sc.layer(0, 5)
  const rising: [Element, number][] = []
  /** A column of its own, rising at `at` ms. */
  const column = (l: Element, at: number) => {
    const g = group(l)
    rising.push([g, at])
    return g
  }
  for (let x = sc.L0; x < sc.R0; x += 150 + rand() * 130) {
    pillar(sc, column(far, RISE_FAR + Math.abs(x - RX) * 0.25), rand, {
      cx: x,
      w: 60 + rand() * 70,
      top: -220 + rand() * 380,
      body: P.far,
      leaf: [P.far],
    })
  }
  const near = sc.layer(1, 16)
  const places = [
    [-520, 150, -380],
    [-300, 110, -150],
    [-90, 90, 120],
    [880, 100, 60],
    [1080, 160, -330],
    [1320, 120, -120],
  ]
  for (const [cx = 0, w = 0, top = 0] of places) {
    pillar(sc, column(near, RISE_NEAR + Math.abs(cx - RX) * 0.12), rand, { cx, w, top, ...P.near })
  }
  pillar(sc, near, rand, { cx: RX, w: 300, top: RT + 40, ...P.column })
  // Broken grey walls, two stumps of pillars and a dark doorway.
  sc.blk(near, [RX - 120, RT, 240, 46], P.wall)
  sc.blk(near, [RX - 100, RT - 40, 60, 40], P.wallDark)
  sc.blk(near, [RX + 30, RT - 56, 70, 56], P.wallDark)
  sc.blk(near, [RX - 26, RT - 24, 34, 64], P.door, false)
  sc.blk(near, [RX - 112, RT - 86, 18, 46], P.stump)
  sc.blk(near, [RX + 92, RT - 104, 18, 48], P.stump)
  sc.blk(near, [RX - 60, RT - 14, 30, 14], P.moss)
  sc.blk(near, [RX + 70, RT - 66, 26, 12], P.moss)
  const canopy = column(near, 0)
  for (let x = sc.L0 - 40; x < sc.R0 + 40; x += 50 + rand() * 40) {
    const z = 80 + rand() * 70
    const y = 600 + rand() * 90
    if (Math.abs(x - RX) < 150 && y < 680) continue
    sc.blk(canopy, [x - z / 2, y, z, z * 0.75], pick(rand, P.canopy))
  }
  for (const [g, at] of rising) enter(s, g, 'below', at)
  const glow = sc.blk(near, [RX - 220, RT - 220, 440, 360], P.glow, false)
  s.play(glow, [{ opacity: 0.6 }, { opacity: 1 }, { opacity: 0.7 }, { opacity: 1 }], {
    duration: 2600,
    easing: 'linear',
    fill: 'both',
  })
  return near
}

/** A dark cloud hanging over the doorway while the curse pours out. */
function cloud(s: Stage, sc: Scenery, near: Element, rand: Rand, [sx, sy]: [number, number]) {
  for (let j = 0; j < 10; j++) {
    const z = 30 + rand() * 34
    const x = sx + (rand() - 0.5) * 120
    const y = sy - 20 - rand() * 60
    const e = sc.blk(near, [x - z / 2, y - z / 2, z, z], pick(rand, P.curse.slice(0, 4)), false)
    e.style.opacity = '0'
    const to = `translate(${(rand() - 0.5) * 50 * s.u}px, ${-40 * s.u}px) scale(1.4)`
    s.play(
      e,
      [
        { opacity: 0, transform: 'scale(.5)' },
        { opacity: 0.85, offset: 0.3 },
        { opacity: 0, transform: to },
      ],
      {
        duration: 900 + rand() * 400,
        delay: 80 + rand() * 1300,
        easing: s.motion.ease.out,
        fill: 'both',
      },
    )
  }
}

function build(s: Stage): number {
  const sc = scenery(s)
  const near = wetLands(s, sc, seeded(5))
  const door: [number, number] = [RX - 9, RT + 6]
  cloud(s, sc, near, seeded(9), door)
  const end = curse(s, seeded(77), door)
  sc.done(Math.min(end, s.motion.cap))
  return end
}

export const opening: Opening = { pictures: [LOGO], build }
