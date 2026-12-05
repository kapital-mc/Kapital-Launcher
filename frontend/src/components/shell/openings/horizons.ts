import levels from '../../../assets/openings/horizons.json'
import { LOGO, LW, flatShade, part, type Opening, type Rect, type Stage } from './stage'
import { slice } from './mark'

/**
 * Distant Horizons: each letter starts as one block and splits into smaller
 * blocks, level by level, until it is sharp, loading from the middle outward
 * as chunks do around the player.
 */
interface Letter {
  box: Rect
  /** Each level's blocks: x, y, w, h in units and the block's colour. */
  lv: [number, number, number, number, string][][]
}
const LETTERS = levels as Letter[]
const STEPS = [0, 330, 560, 760]
const FULL = 960
const LAG = 40

/** Each letter's place in the loading order, the middle first and the lower row a step later. */
function ranks() {
  const order = LETTERS.map((L, i) => ({
    i,
    d: Math.abs(L.box[0] + L.box[2] / 2 - LW / 2) + (L.box[1] > 100 ? 30 : 0),
  })).sort((a, b) => a.d - b.d)
  const rank: number[] = []
  order.forEach((o, k) => (rank[o.i] = k))
  return rank
}

/** One letter's levels, each a layer of blocks, and the sharp slice over them. */
function letter(s: Stage, L: Letter) {
  const u = s.u
  const host = part(s.box, [0, 0, s.mw, s.mh])
  const layers = L.lv.map((blocks, k) => {
    const layer = part(host, [0, 0, s.mw, s.mh], { z: k + 1, opacity: 0 })
    for (const [x, y, w, h, c] of blocks) {
      const X = Math.round(x * u)
      const Y = Math.round(y * u)
      // The last level is unshaded: one pixel over its right and bottom neighbours, so no seam shows (issue 431).
      const over = k < 3 ? 0 : 1
      const e = part(
        layer,
        [X, Y, Math.round((x + w) * u) - X + over, Math.round((y + h) * u) - Y + over],
        { bg: c },
      )
      if (k < 3) e.style.boxShadow = flatShade(w * u, h * u)
    }
    return layer
  })
  const sharp = slice(s, L.box, host)
  sharp.style.opacity = '0'
  sharp.style.zIndex = '9'
  return {
    layers: [...layers, sharp],
    origin: `${(L.box[0] + L.box[2] / 2) * u}px ${(L.box[1] + L.box[3] / 2) * u}px`,
  }
}

function build(s: Stage): number {
  const rank = ranks()
  let last = 0
  LETTERS.forEach((L, i) => {
    const off = (rank[i] ?? 0) * LAG
    const { layers, origin } = letter(s, L)
    const at = (k: number) => (STEPS[k] ?? FULL) + off
    const first = layers[0]
    if (!first) return
    // The first block pops in from the haze; every later level replaces the one before in a single frame.
    first.style.transformOrigin = origin
    s.play(
      first,
      [
        { opacity: 0, transform: 'scale(.6)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        duration: 220,
        delay: off,
        easing: s.motion.ease.out,
        fill: 'both',
      },
    )
    for (let k = 1; k < layers.length; k++) {
      const next = layers[k]
      const prev = layers[k - 1]
      if (!next || !prev) continue
      s.play(next, [{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: at(k), fill: 'both' })
      s.play(prev, [{ opacity: 1 }, { opacity: 0 }], {
        duration: 1,
        delay: at(k) + 1,
        fill: 'forwards',
      })
    }
    last = Math.max(last, at(layers.length - 1))
  })
  return last + 560
}

export const opening: Opening = { pictures: [LOGO], build }
