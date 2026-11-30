import castlePic from '../../../assets/openings/castle.png'
import meta from '../../../assets/openings/castle.json'
import palette from '../../../assets/openings/palette.json'
import { scenery } from './scenery'
import {
  LH,
  LOGO,
  LW,
  enter,
  part,
  pick,
  seeded,
  wholeMark,
  type Opening,
  type Rand,
  type Stage,
} from './stage'
import { FLOOR_AT, valley } from './valley'

/**
 * Bellum Castle: Castle de Castillon rises out of the ground while the
 * mountains on either side erupt from it, then rips into three pieces, each collapses
 * where it stands from its foot upwards, and the wordmark comes up in the
 * dust.
 */
const M = {
  w: meta.width,
  h: meta.height,
  c: meta.chunk,
  chunks: meta.chunks as [number, number][],
}
/** A pixel of the castle picture, in units. */
const B = 15
const WD = M.w * B
const HD = M.h * B
const OX = LW / 2 - WD / 2
const OY = LH / 2 - HD / 2
const BASE = OY + HD
const CS = M.c * B
const ROWS = M.h / M.c
/** How long the castle takes to rise out of the ground, in ms, once the cover's veil is half lifted. */
const RISE = 380
const SHAKE = 420
const CRACK = 820
const DROP = 1160
/** When each piece gives way: the middle first. */
const START = [DROP + 110, DROP, DROP + 170]

interface Puff {
  x: number
  y: number
  size: number
  born: number
  life: number
  dx: number
  dy: number
  peak: number
  z: number
}

/** Dust, rising and spreading; returns when it is gone. */
function dust(s: Stage, rand: Rand) {
  const u = s.u
  let gone = 0
  const puff = (p: Puff) => {
    const e = part(
      s.box,
      [
        Math.round((p.x - p.size / 2) * u),
        Math.round((p.y - p.size / 2) * u),
        Math.round(p.size * u),
        Math.round(p.size * u),
      ],
      { bg: pick(rand, palette.castle.dust), z: p.z, opacity: 0 },
    )
    s.play(
      e,
      [
        { opacity: 0, transform: 'scale(.35)' },
        {
          opacity: p.peak,
          transform: `translate(${p.dx * 0.35 * u}px, ${p.dy * 0.35 * u}px) scale(1)`,
          offset: 0.25,
        },
        {
          opacity: p.peak * 0.8,
          transform: `translate(${p.dx * 0.7 * u}px, ${p.dy * 0.7 * u}px) scale(1.3)`,
          offset: 0.6,
        },
        { opacity: 0, transform: `translate(${p.dx * u}px, ${p.dy * u}px) scale(1.55)` },
      ],
      { duration: p.life, delay: p.born, easing: s.motion.ease.out, fill: 'both' },
    )
    gone = Math.max(gone, p.born + p.life)
  }
  return { puff, gone: () => gone }
}

/** Two jagged cracks: between the spire and the dome, and between the arch and the right tower, per row. */
function cracks(rand: Rand) {
  const out: [number[], number[]] = [[], []]
  for (let r = 0; r < ROWS; r++) {
    out[0].push(27 + 3 * Math.floor(rand() * 2))
    out[1].push(54 + 3 * Math.floor(rand() * 2))
  }
  return out
}

/**
 * The castle as one picture until it cracks, then each piece as one picture
 * until it gives way, so no seams show between blocks while it stands; then
 * each piece as its blocks.
 */
function pieces(s: Stage, crack: [number[], number[]]) {
  const u = s.u
  // The castle rises out of the ground: through a window that ends at its foot and comes up with the floor.
  const foot = Math.round(BASE * u)
  const pit = part(s.box, [-s.left, -s.top, s.W, s.top + foot], { z: 5 })
  pit.style.overflow = 'hidden'
  enter(s, pit, 'below', FLOOR_AT)
  const riser = part(pit, [s.left, s.top, s.mw, s.mh])
  s.play(
    riser,
    [{ transform: `translateY(${foot - Math.round(OY * u) + 2}px)` }, { transform: 'none' }],
    {
      duration: RISE,
      delay: s.motion.page / 2 + 80,
      easing: s.motion.ease.out,
      fill: 'backwards',
    },
  )
  const wrap = part(riser, [0, 0, s.mw, s.mh])
  const pic = (parent: Element, clip?: string) => {
    const e = part(
      parent,
      [Math.round(OX * u), Math.round(OY * u), Math.round(WD * u), Math.round(HD * u)],
      {
        pic: { src: castlePic, pixels: true },
      },
    )
    if (clip) e.style.clipPath = clip
    return e
  }
  const swap = (el: Element, at: number, show: boolean) =>
    s.play(el, [{ opacity: show ? 0 : 1 }, { opacity: show ? 1 : 0 }], {
      duration: 1,
      delay: at,
      fill: 'both',
    })
  swap(pic(wrap), CRACK, false)
  const list = [0, 1, 2].map((k) => {
    const p = part(wrap, [0, 0, s.mw, s.mh])
    const right: [number, number][] = []
    const left: [number, number][] = []
    for (let r = 0; r < ROWS; r++) {
      const l = k ? (crack[k - 1]?.[r] ?? 0) : -2
      const rr = k < 2 ? (crack[k]?.[r] ?? M.w) : M.w + 2
      right.push([rr, r * M.c], [rr, (r + 1) * M.c])
      left.unshift([l, (r + 1) * M.c], [l, r * M.c])
    }
    const poly = [...right, ...left].map(
      ([x, y]) => `${((x / M.w) * 100).toFixed(3)}% ${((y / M.h) * 100).toFixed(3)}%`,
    )
    const whole = pic(p, `polygon(${poly.join(',')})`)
    const at = START[k] ?? DROP
    swap(whole, CRACK, true)
    swap(whole, at, false)
    const blocks = part(p, [0, 0, s.mw, s.mh])
    swap(blocks, at, true)
    return { p, blocks }
  })
  return { wrap, list }
}

/** Each piece gives way from its foot upwards: a block sags, tumbles a little and goes to dust where it stood. */
function crumble(
  s: Stage,
  rand: Rand,
  crack: [number[], number[]],
  dusts: ReturnType<typeof dust>,
) {
  const u = s.u
  const { wrap, list } = pieces(s, crack)
  const has = new Set(M.chunks.map(([cx, cy]) => `${cx},${cy}`))
  const pieceOf = (cx: number, cy: number) => {
    const r = cy / M.c
    return cx < (crack[0][r] ?? 0) ? 0 : cx < (crack[1][r] ?? 0) ? 1 : 2
  }
  let fallen = 0
  M.chunks.forEach(([cx, cy], i) => {
    const x = OX + cx * B
    const y = OY + cy * B
    const L = Math.round(x * u)
    const T = Math.round(y * u)
    const k = pieceOf(cx, cy)
    const el = part(
      list[k]?.blocks ?? wrap,
      [L, T, Math.round((x + CS) * u) - L, Math.round((y + CS) * u) - T],
      {
        pic: {
          src: castlePic,
          size: [Math.round(WD * u), Math.round(HD * u)],
          pos: [Math.round(OX * u) - L, Math.round(OY * u) - T],
          pixels: true,
        },
      },
    )
    const delay = (START[k] ?? DROP) + (ROWS - 1 - cy / M.c) * 18 + rand() * 80
    const drop = 18 + rand() * 36
    const dx = (k - 1) * (4 + rand() * 10) + (rand() - 0.5) * 14
    const rot = (rand() - 0.5) * 50
    const dur = 420 + rand() * 160
    s.play(
      el,
      [
        { transform: 'none', opacity: 1 },
        {
          transform: `translate(${dx * 0.6 * u}px, ${drop * 0.6 * u}px) rotate(${rot * 0.6}deg)`,
          opacity: 1,
          offset: 0.5,
        },
        {
          transform: `translate(${dx * u}px, ${drop * u}px) rotate(${rot}deg) scale(.6)`,
          opacity: 0,
        },
      ],
      { duration: dur, delay, easing: s.motion.ease.fall, fill: 'both' },
    )
    if (i % 4 === 0 || !has.has(`${cx},${cy - M.c}`)) {
      dusts.puff({
        x: x + CS / 2 + (rand() - 0.5) * 10,
        y: y + CS / 2 + drop * 0.4,
        size: 52 + rand() * 34,
        born: delay + 60,
        life: 700 + rand() * 300,
        dx: (rand() - 0.5) * 30,
        dy: -18 - rand() * 30,
        peak: 0.88,
        z: 6,
      })
    }
    fallen = Math.max(fallen, delay + dur)
  })
  // A rumble, then the cracks open: the three pieces part slowly and keep leaning until they give way.
  const shake = [
    [0, 0],
    [3, 0],
    [-3, 2],
    [2, 0],
    [-2, 1],
    [0, 0],
  ].map(([x = 0, y = 0]) => ({
    transform: `translate(${x * u}px, ${y * u}px)`,
  }))
  s.play(wrap, shake, { duration: 380, delay: SHAKE, easing: 'linear', fill: 'none' })
  const pivots = [OX + 12 * B, LW / 2, OX + 68 * B]
  list.forEach(({ p }, k) => {
    p.style.transformOrigin = `${Math.round((pivots[k] ?? 0) * u)}px ${Math.round(BASE * u)}px`
    const to = `translate(${(k - 1) * 12 * u}px, ${(k === 1 ? 10 : 3) * u}px) rotate(${(k - 1) * 3}deg)`
    s.play(p, [{ transform: 'none' }, { transform: to }], {
      duration: (START[k] ?? DROP) + 260 - CRACK,
      delay: CRACK,
      easing: s.motion.ease.glide,
      fill: 'both',
    })
  })
  return fallen
}

/** Plumes out of the cracks, the bank of dust at the foot, and the column that climbs over the wordmark. */
function cloud(rand: Rand, crack: [number[], number[]], { puff }: ReturnType<typeof dust>) {
  for (const cr of crack) {
    cr.forEach((c, r) => {
      if (rand() < 0.4) return
      puff({
        x: OX + c * B + (rand() - 0.5) * 24,
        y: OY + r * CS + CS / 2,
        size: 36 + rand() * 24,
        born: CRACK + rand() * 200,
        life: 600 + rand() * 200,
        dx: (rand() - 0.5) * 40,
        dy: -30 - rand() * 30,
        peak: 0.7,
        z: 6,
      })
    })
  }
  const x0 = OX + 7 * B
  const x1 = OX + 71 * B
  for (let x = x0; x <= x1; x += 34) {
    for (let j = 0; j < 3; j++) {
      const born = DROP + 120 + j * 90 + rand() * 260
      puff({
        x: x + (rand() - 0.5) * 20,
        y: BASE - 20 - j * 55 + (rand() - 0.5) * 20,
        size: 70 + rand() * 50,
        born,
        life: 1000 + rand() * 300,
        dx: (x - LW / 2) * 0.18 + (rand() - 0.5) * 40,
        dy: -40 - rand() * 60,
        peak: 0.92,
        z: 6,
      })
    }
  }
  // Born later the higher it is, narrower the higher it climbs, with a ragged edge so it reads as a cloud.
  for (let y = BASE - 180; y >= -80; y -= 48) {
    const half = ((x1 - x0) / 2) * (0.62 + (0.38 * (y + 80)) / (BASE - 100))
    const mid = LW / 2 + (rand() - 0.5) * 60
    for (let x = x0 + 20; x <= x1 - 20; x += 54) {
      if (Math.abs(x - mid) > half - rand() * 90 || rand() < 0.12) continue
      const born = DROP + 260 + (BASE - y) * 0.75 + rand() * 160
      const size = 80 + rand() * 46
      const dx = (x - LW / 2) * 0.08 + (rand() - 0.5) * 40
      const dy = -40 - rand() * 40
      puff({
        x: x + (rand() - 0.5) * 26,
        y,
        size: size * 1.15,
        born: born - 60,
        life: 1150 + rand() * 250,
        dx,
        dy,
        peak: 0.85,
        z: 4,
      })
      puff({
        x: x + (rand() - 0.5) * 26,
        y: y + (rand() - 0.5) * 20,
        size,
        born,
        life: 900 + rand() * 200,
        dx: dx * 1.3,
        dy,
        peak: 0.9,
        z: 4,
      })
    }
  }
}

function build(s: Stage): number {
  const rand = seeded(41)
  const sc = scenery(s, { size: 32, y0: BASE })
  valley(s, sc, [OX, WD, BASE])
  const crack = cracks(rand)
  const dusts = dust(s, rand)
  const fallen = crumble(s, rand, crack, dusts)
  cloud(rand, crack, dusts)
  // The wordmark sits behind all the dust and comes up as the dust in front of it thins.
  const mark = wholeMark(s, { z: 3, opacity: 0 })
  s.play(mark, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 500,
    delay: DROP + 550,
    easing: s.motion.ease.standard,
    fill: 'both',
  })
  const end = Math.max(fallen + 500, dusts.gone() - 250)
  sc.done(Math.min(end, s.motion.cap))
  return end
}

export const opening: Opening = { pictures: [castlePic, LOGO], build }
