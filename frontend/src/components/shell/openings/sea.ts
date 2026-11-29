import hullPic from '../../../assets/openings/barco-azul.png'
import underPic from '../../../assets/openings/barco-azul-hull.png'
import palette from '../../../assets/openings/palette.json'
import {
  LOGO,
  clamp01,
  enter,
  fill,
  part,
  seeded,
  share,
  track,
  uncover,
  type Opening,
  type Rand,
  type Stage,
} from './stage'

/**
 * Sea: the Barco Azul crosses right to left on a swell of stepped block
 * waves, white water along its hull and a V of wake behind it, and the
 * wordmark is there once it has passed.
 */
const P = palette.sea
const F = P.foam
const START = 160
const RUN = 1750
const END = START + RUN + 380
/** The time between one band of swell rising and the next behind it, in ms. */
const SWELL_STEP = 140

interface Strip {
  y: number
  h: number
  blk: number
  amp: number
  period: number
  tone: { body: string; crest: string }
}

/** A strip of stepped block waves, tiled as one picture and scrolled sideways. */
function waveStrip(s: Stage, parent: Element, w: Strip) {
  const n = Math.round(w.period / w.blk)
  const H = Math.round(w.amp * 2 + w.blk)
  const lip = Math.max(1, Math.round(w.blk / 4))
  let rects = ''
  for (let i = 0; i < n; i++) {
    const hh =
      Math.round(((Math.sin((i / n) * Math.PI * 2) * 0.5 + 0.5) * w.amp) / w.blk) * w.blk + w.blk
    rects += `<rect x="${i * w.blk}" y="${H - hh}" width="${w.blk}" height="${hh}" fill="${w.tone.body}"/>`
    rects += `<rect x="${i * w.blk}" y="${H - hh}" width="${w.blk}" height="${lip}" fill="${w.tone.crest}"/>`
  }
  const tile = `<svg xmlns='http://www.w3.org/2000/svg' width='${n * w.blk}' height='${H}' shape-rendering='crispEdges'>${rects}</svg>`
  const period = n * w.blk
  const wrap = part(parent, [0, w.y - H, s.W, H + w.h])
  wrap.style.overflow = 'hidden'
  const band = part(wrap, [-period, 0, s.W + 2 * period, H], {
    pic: {
      src: `data:image/svg+xml,${encodeURIComponent(tile)}`,
      size: [period, H],
      repeat: 'repeat-x',
    },
  })
  part(wrap, [0, H, s.W, w.h], { bg: w.tone.body })
  return { wrap, band, period }
}

/** Three bands of swell, the far one slow and dark, the near one quicker, lighter and over the hull. */
function swell(s: Stage, water: number, blk: number) {
  const layers = [
    { dy: 0, amp: 1, per: 22, v: 0.05 },
    { dy: 4, amp: 1.5, per: 30, v: -0.08 },
    { dy: 9, amp: 2, per: 40, v: 0.12 },
  ]
  const box = fill(s.cover, { z: 1 })
  layers.forEach((L, i) => {
    const y = water + blk * L.dy
    const tone = P.waves[i] ?? P.waves[0]
    if (!tone) return
    const w = waveStrip(s, box, { y, h: s.H - y, blk, amp: blk * L.amp, period: blk * L.per, tone })
    w.wrap.style.zIndex = String(i === 2 ? 4 : i + 1)
    if (i === 2) w.wrap.style.opacity = '0.55'
    const wrapAt = (t: number) => ((((t * L.v * blk) % w.period) + w.period) % w.period) - w.period
    track(s, w.band, END, (t) => ({ transform: `translateX(${wrapAt(t)}px)` }), { fill: 'both' })
    // The lowest band rises first; each band behind it then comes up from behind the one in front.
    const next = layers[i + 1]
    if (!next) enter(s, w.wrap, 'below', 0)
    else
      s.play(
        w.wrap,
        [
          { opacity: 0, transform: `translateY(${blk * (next.dy - L.dy)}px)` },
          { transform: 'none' },
        ],
        {
          duration: s.motion.slow,
          delay: s.motion.page / 2 + (layers.length - 1 - i) * SWELL_STEP,
          easing: s.motion.ease.out,
          fill: 'backwards',
        },
      )
  })
  return box
}

/** The boat, drawn down to its waterline with the hull below seen faintly, and two players aboard. */
function boat(s: Stage, water: number, len: number) {
  const h = Math.round((len * 60) / 174)
  const el = part(s.cover, [0, water - Math.round((h * 59.4) / 60), len, h], {
    z: 3,
    origin: '50% 90%',
    pic: { src: hullPic, pixels: true },
  })
  part(el, [0, Math.round((h * 59.75) / 60), len, Math.round((h * 16) / 60)], {
    opacity: 0.6,
    pic: { src: underPic, pixels: true },
  })
  // Drawn in the picture's own coordinates, 8 to a pixel: 1392 by 480 from (232, 148).
  const at = (x0: number, y0: number, x1: number, y1: number, bg: string) =>
    share(
      el,
      [(x0 - 232) / 8 / 1.74, (y0 - 148) / 8 / 0.6, (x1 - x0) / 8 / 1.74, (y1 - y0) / 8 / 0.6],
      bg,
    )
  // A player two blocks tall, facing left, feet at (fx, fy), in steps of 5.
  const player = (fx: number, fy: number, sil?: string) => {
    const r = (x0: number, y0: number, x1: number, y1: number, bg: string) =>
      at(fx + x0 * 5, fy - y1 * 5, fx + x1 * 5, fy - y0 * 5, sil ?? bg)
    const c = P.sailor
    r(-1, 0, 1, 3, c.pants)
    r(-1, 3, 1, 6, c.shirt)
    r(-1, 6, 1, 8, c.skin)
    r(-1, 7.4, 1, 8, c.hair)
    r(0.4, 6.4, 1, 8, c.hair)
    r(-1, 6.8, -0.6, 7.2, c.eye)
    return r
  }
  // At the bow, an arm hanging at the side; at the helm, a dark shape behind the upper cabin's glass.
  player(276, 500)(-0.4, 3.4, 0.4, 5.8, P.sailor.shirt)
  player(1090, 392, P.pilot)
  return el
}

interface Fleck {
  x: number
  y: number
  at: number
  vx: number
  vy: number
  life: number
  c: string
  size: number
  z: number
}

/** A fleck of foam left on the water: it drifts by vx, vy and fades. */
function foam(s: Stage, blk: number, f: Fleck) {
  const e = part(s.cover, [Math.round(f.x), Math.round(f.y), f.size, f.size], {
    bg: f.c,
    z: f.z,
    opacity: 0,
  })
  s.play(
    e,
    [
      { opacity: 0.95, transform: 'none' },
      { opacity: 0.8, transform: `translate(${f.vx * 0.6}px, ${f.vy * 0.7}px)`, offset: 0.5 },
      { opacity: 0, transform: `translate(${f.vx}px, ${f.vy + blk}px)` },
    ],
    { duration: f.life, delay: f.at, easing: s.motion.ease.out, fill: 'forwards' },
  )
}

/** A column of white water that heaves to its own beat. */
function heave(s: Stage, col: Element, rand: Rand, beat: number) {
  s.play(
    col,
    [
      { transform: 'scaleY(1)' },
      { transform: `scaleY(${0.6 + rand() * 0.3})` },
      { transform: `scaleY(${0.9 + rand() * 0.2})` },
      { transform: 'scaleY(1)' },
    ],
    {
      duration: beat + rand() * beat * 0.8,
      iterations: Math.ceil(END / beat),
      easing: s.motion.ease.glide,
      delay: rand() * beat,
    },
  )
}

/** The water the boat carries: a crest at the stem, broken water along the side, a churn at the stern. */
function wash(s: Stage, water: number, len: number, WB: number, rand: Rand) {
  const el = part(s.cover, [0, water, len, 0], { z: 5 })
  const cell = (parent: Element, x: number, y: number, w: number, h: number, c: string) =>
    part(parent, [Math.round(x), Math.round(y), Math.round(w), Math.round(h)], { bg: c })
  const column = (x: number, top: number, height: number) =>
    part(el, [Math.round(x), Math.round(-top), WB, Math.round(height)], { origin: '50% 100%' })
  const stem = len * 0.1
  for (const [k, hgt] of [
    [-1, 1],
    [0, 2],
    [1, 1],
    [2, 1],
  ] as const) {
    const col = column(stem + k * WB, hgt * WB * 0.6, (hgt + 1) * WB * 0.6)
    cell(col, 0, 0, WB, WB * 0.6, F.white)
    if (hgt > 1) cell(col, 0, WB * 0.6, WB, WB * 0.6, F.crest)
    heave(s, col, rand, 160)
  }
  // Thin behind the bow, building up the length of the hull to a thick churn at the stern.
  for (let x = stem + WB * 2; x < len * 0.99; x += WB) {
    const f = clamp01((x - stem) / (len * 0.99 - stem))
    const hgt = Math.max(1, Math.round((0.4 + 3.4 * f * f) * 2)) / 2
    const col = column(x, hgt * WB, hgt * WB + WB)
    cell(col, 0, 0, WB, hgt * WB, rand() < 0.7 ? F.white : F.mist)
    cell(col, 0, hgt * WB, WB, WB, rand() < 0.5 ? F.light : F.deep)
    heave(s, col, rand, 200)
  }
  const churn = [F.white, F.pale, F.light]
  for (let j = 0; j < 12; j++) {
    const size = WB * (1 + Math.floor(rand() * 2))
    const c = cell(
      el,
      len * (0.97 + rand() * 0.06),
      -WB * (1 + rand() * 1.5),
      size,
      size,
      churn[j % 3] ?? F.white,
    )
    const to = `translate(${WB * (0.5 + rand())}px, ${-WB * rand()}px) scale(1.1)`
    s.play(
      c,
      [
        { transform: 'scale(.5)', opacity: 0.5 },
        { transform: to, opacity: 1 },
        { transform: 'scale(.5)', opacity: 0.5 },
      ],
      {
        duration: 220 + rand() * 180,
        iterations: Math.ceil(END / 220),
        delay: rand() * 200,
        easing: s.motion.ease.glide,
      },
    )
  }
  return el
}

/**
 * The wake stays on the water where the stern passed: each stretch starts as
 * one white churn and parts into two arms, the far one along the surface and
 * the near one towards the viewer, so behind the boat they open into a V.
 */
function wake(s: Stage, stern: (t: number) => number, water: number, WB: number, rand: Rand) {
  const blk = WB / 2
  for (let t = START; t < START + RUN + 160; t += 11) {
    const x = () => stern(t) + rand() * WB
    const fleck = (y: number, vy: number, life: number, c: string, size: number, z: number) =>
      foam(s, blk, { x: x(), y, at: t, vx: WB * rand(), vy, life, c, size, z })
    fleck(
      water - WB * (2.6 + rand() * 0.8),
      WB * (5.5 + rand() * 2),
      1500 + rand() * 300,
      rand() < 0.6 ? F.white : F.pale,
      WB * 2,
      5,
    )
    fleck(
      water - WB * (0.6 + rand() * 0.8),
      WB * (5 + rand() * 2),
      1500 + rand() * 300,
      rand() < 0.5 ? F.ice : F.light,
      WB * 2,
      5,
    )
    fleck(
      water - WB * (1.2 + rand() * 0.4),
      -WB * (0.2 + rand() * 0.4),
      1400 + rand() * 300,
      F.mist,
      Math.round(WB * 1.5),
      3,
    )
    fleck(water - WB, WB * 0.3, 380 + rand() * 160, F.white, WB, 5)
    if (rand() < 0.4) {
      foam(s, blk, {
        x: x(),
        y: water + WB * rand(),
        at: t + 60,
        vx: WB * rand(),
        vy: WB * (2 + rand() * 2),
        life: 1200 + rand() * 400,
        c: F.mid,
        size: WB,
        z: 4,
      })
    }
  }
}

function build(s: Stage): number {
  const blk = Math.max(3, Math.round(8 * s.u))
  const len = Math.round(s.mw * 2.6)
  const water = s.top + Math.round(s.mh * 1.55)
  const rand = seeded(11)
  const sea = swell(s, water, blk)
  const from = s.W + 10
  const to = -len - s.W * 0.12
  const bx = (t: number) => from + (to - from) * clamp01((t - START) / RUN)
  const bob = (t: number) => Math.sin(t / 210) * blk * 0.35
  const hull = boat(s, water, len)
  track(
    s,
    hull,
    END,
    (t) => ({
      transform: `translate(${bx(t)}px, ${bob(t)}px) rotate(${Math.sin(t / 340) * 0.5}deg)`,
    }),
    {
      fill: 'both',
    },
  )
  const water2 = wash(s, water, len, blk * 2, rand)
  track(s, water2, END, (t) => ({ transform: `translate(${bx(t)}px, ${bob(t)}px)` }), {
    fill: 'both',
  })
  // Uncovered under the tall after part, a third of the boat ahead of the stern, so it is never seen being cut.
  const sternAt = (x: number) => START + (RUN * (from + len - x)) / (from - to)
  const lead = len * 0.33
  uncover(s, sternAt(s.left + s.mw + lead), sternAt(s.left + lead))
  wake(s, (t) => bx(t) + len * 0.99, water, blk * 2, rand)
  const gone = START + RUN
  s.play(sea, [{ opacity: 1 }, { opacity: 0 }], {
    duration: 320,
    delay: gone - 160,
    easing: s.motion.ease.standard,
    fill: 'forwards',
  })
  return gone + 380
}

export const opening: Opening = { pictures: [hullPic, underPic, LOGO], build }
