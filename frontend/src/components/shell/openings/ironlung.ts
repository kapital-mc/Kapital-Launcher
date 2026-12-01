import palette from '../../../assets/openings/palette.json'
import { scenery, type Scenery } from './scenery'
import {
  LOGO,
  LH,
  LW,
  enter,
  group,
  part,
  seeded,
  seg,
  svg,
  track,
  type Opening,
  type Rand,
  type Rect,
  type Stage,
} from './stage'

/**
 * Iron Lung II: the seabed in the dark, cliffs on both sides and the wordmark
 * on the bottom between them, barely there. The submarine comes in from the
 * left above it, its searchlight sweeping the cliffs and the seabed, then
 * reading the wordmark letter by letter before it turns to the far cliff.
 * Whatever the light leaves goes dark again behind it.
 */
const P = palette.ironlung
/** A block, in units: the scenery's snap grid. */
const G = 24
/** The seabed, in units from the wordmark's top. */
const F = LH + 180
/** How far the light reaches, in units, and half its spread, in degrees. */
const REACH = 1100
const SPREAD = 11
/** The submarine's sprite in pixels, each a third of a block, and its height above the wordmark. */
const SW = 48
const SH = 12
const PX = G / 3
const SUB_Y = -SH * PX - 70
/** When the light comes on, and when the scene starts to fade. */
const ON = 350
const END = 2900

/** Where the light is aimed, in units from the wordmark's top left, through the opening. */
const AIM: [t: number, x: number, y: number][] = [
  [ON, -260, F - 60],
  [800, -200, F - 260],
  [1150, 120, F - 10],
  [1400, 40, LH * 0.5],
  [2300, LW - 40, LH * 0.5],
  [2650, LW + 260, F - 220],
  [END, LW + 330, F - 120],
]

const smooth = (k: number) => k * k * (3 - 2 * k)

function aim(t: number): [number, number] {
  const first = AIM[0]!
  if (t <= first[0]) return [first[1], first[2]]
  for (let i = 1; i < AIM.length; i++) {
    const [t1, x1, y1] = AIM[i]!
    const [t0, x0, y0] = AIM[i - 1]!
    if (t > t1) continue
    // The scan across the wordmark goes at an even pace; every other move eases.
    const k = i === 4 ? seg(t, t0, t1) : smooth(seg(t, t0, t1))
    return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]
  }
  const last = AIM[AIM.length - 1]!
  return [last[1], last[2]]
}

/** The submarine's nose, in units: in from off the left edge, slowing as it crosses. */
const nose = (sc: Scenery, t: number): [number, number] => {
  const k = seg(t, 0, END)
  const from = sc.L0 - 20
  const to = LW * 0.62
  return [from + (to - from) * (1 - (1 - k) ** 2), SUB_Y + SH * PX * 0.7]
}

interface Colours {
  rock: string
  rockTop: string
  sand: string
  kelp: string
}

/** One cliff's columns: tops stepping down from the cover's edge towards the middle. */
function cliff(sc: Scenery, rand: Rand, dir: -1 | 1): Rect[] {
  const cols: Rect[] = []
  const inner = dir < 0 ? -140 : LW + 140
  const outer = dir < 0 ? sc.L0 - 2 * G : sc.R0 + 2 * G
  const lo = Math.min(inner, outer)
  const hi = Math.max(inner, outer)
  for (let x = Math.floor(lo / G) * G; x < hi; x += G) {
    const d = Math.abs(x - inner) / Math.abs(outer - inner)
    const t = F - 80 - d * (F - sc.T0 + 40) - 40 * Math.sin(x / 41) - rand() * 30
    const top = Math.round(t / G) * G
    cols.push([x, top, G, F + G - top])
  }
  return cols
}

/** Columns of rock, a lighter top on each, as one or two paths. */
const rock = (sc: Scenery, l: Element, cols: Rect[], c: Colours) => {
  sc.rects(l, c.rock, cols)
  sc.rects(
    l,
    c.rockTop,
    cols.map(([x, y]): Rect => [x, y, G, G]),
    sc.strip,
  )
}

/**
 * The seabed in one set of colours: cliffs coming in from the sides, the floor
 * and its kelp from below. Drawn twice, dark and in the light, so the light
 * shows the same rock it falls on.
 */
function seabed(s: Stage, sc: Scenery, l: Element, c: Colours) {
  const rand = seeded(57)
  const left = group(l)
  rock(sc, left, cliff(sc, rand, -1), c)
  enter(s, left, 'left', 60)
  const right = group(l)
  rock(sc, right, cliff(sc, rand, 1), c)
  enter(s, right, 'right', 160)
  const floor = group(l)
  const x0 = Math.floor((sc.L0 - 160) / G) * G
  const w = Math.ceil((sc.R0 - sc.L0 + 320) / G) * G
  const mounds: Rect[] = []
  for (let x = -120; x < LW + 120; x += G)
    if (Math.sin(x / 53) + rand() * 0.6 > 0.9)
      mounds.push([x, F - G, G * (1 + Math.round(rand())), G])
  rock(sc, floor, mounds, c)
  sc.rects(floor, c.sand, [[x0, F, w, Math.ceil((sc.B0 - F + 64) / G) * G]])
  const kelp: Rect[] = []
  for (const x of [-90, 10, 170, 330, 470, 610, 760, 860]) {
    const h = 3 + Math.floor(rand() * 4)
    kelp.push([x, F - h * G, G / 2, h * G])
  }
  sc.rects(floor, c.kelp, kelp)
  enter(s, floor, 'below', 0)
}

/** Iron Lung II from the side, nose to the right: brown and grey plated hull, small tower, red lights, the lamp. */
function sub(s: Stage, parent: Element) {
  const u = s.u
  const w = Math.round(SW * PX * u)
  const h = Math.round(SH * PX * u)
  const el = part(parent, [0, 0, w, h])
  const root = svg(
    'svg',
    { viewBox: `0 0 ${SW} ${SH}`, width: w, height: h, 'shape-rendering': 'crispEdges' },
    el,
  )
  root.setAttribute('class', 'block')
  const S = P.sub
  const paths: Record<string, string> = {}
  const px = (fill: string, list: Rect[]) => {
    for (const [x, y, bw, bh] of list)
      paths[fill] = (paths[fill] ?? '') + `M${x} ${y}h${bw}v${bh}h${-bw}z`
  }
  px(S.hull, [
    [3, 6, 41, 1],
    [1, 7, 45, 3],
    [3, 10, 41, 1],
    [15, 3, 8, 3],
  ])
  // Grey plates among the brown, every other block along two rows, as on the real hull.
  const plates: Rect[] = []
  for (let x = 4; x < 44; x += 4) plates.push([x + ((x / 4) % 2) * 2, 7, 2, 1], [x, 8, 2, 1])
  px(S.plate, plates)
  px(S.plate, [[16, 4, 2, 1]])
  px(S.dark, [
    [3, 10, 41, 1],
    [0, 7, 1, 3],
    [15, 2, 8, 1],
    [19, 0, 1, 2],
  ])
  px(S.light, [
    [9, 9, 3, 1],
    [33, 9, 3, 1],
  ])
  px(S.lamp, [[46, 7, 2, 2]])
  for (const [fill, d] of Object.entries(paths)) svg('path', { d, fill }, root)
  return el
}

function build(s: Stage): number {
  const u = s.u
  const sc = scenery(s, { size: G, y0: F })
  // The dark: the seabed and the wordmark barely there.
  const dark = sc.layer(0)
  seabed(s, sc, dark, P.dark)
  const mark = part(dark, [s.left, s.top, Math.round(s.mw), Math.round(s.mh)], {
    pic: { src: LOGO },
    opacity: P.dim,
  })
  enter(s, mark, 'below', 120)

  // The light: a cone from the lamp, cut out of a lit copy of the same scene held still inside it.
  const len = Math.round(REACH * u)
  const half = Math.round(len * Math.tan((SPREAD * Math.PI) / 180))
  const beam = sc.layer(1)
  const win = part(beam, [0, 0, len, 2 * half], { origin: `0 ${half}px` })
  win.style.clipPath = 'polygon(0 50%, 100% 0, 100% 100%)'
  const fade = 'linear-gradient(90deg, #000 45%, transparent)'
  win.style.setProperty('mask-image', fade)
  win.style.setProperty('-webkit-mask-image', fade)
  const lit = part(win, [0, 0, s.W, s.H], { origin: '0 0' })
  part(lit, [0, 0, s.W, s.H], { bg: P.water })
  seabed(s, sc, lit, P.lit)
  const rand = seeded(9)
  for (let i = 0; i < 70; i++) {
    const z = Math.max(1, Math.round((2 + rand() * 3) * u))
    part(lit, [Math.round(rand() * s.W), Math.round(rand() * s.H), z, z], { bg: P.snow })
  }
  const litMark = part(lit, [s.left, s.top, Math.round(s.mw), Math.round(s.mh)], {
    pic: { src: LOGO },
  })
  enter(s, litMark, 'below', 120)
  part(win, [0, 0, len, 2 * half], { bg: `linear-gradient(90deg, ${P.glow}, transparent)` })

  const at = (t: number) => {
    const [nx, ny] = nose(sc, t)
    const [ax, ay] = aim(t)
    const X = s.left + nx * u
    const Y = s.top + ny * u
    return { X, Y, a: (Math.atan2(ay - ny, ax - nx) * 180) / Math.PI }
  }
  track(s, win, END, (t) => {
    const { X, Y, a } = at(t)
    return { transform: `translate(${X}px, ${Y - half}px) rotate(${a}deg)` }
  })
  track(s, lit, END, (t) => {
    const { X, Y, a } = at(t)
    return { transform: `translate(0px, ${half}px) rotate(${-a}deg) translate(${-X}px, ${-Y}px)` }
  })
  // The lamp comes on with a flicker and stays on.
  s.play(
    win,
    [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0.3, offset: 0.6 }, { opacity: 1 }],
    { duration: 260, delay: ON, easing: 'linear', fill: 'backwards' },
  )

  const boat = sub(s, sc.layer(2))
  const lamp = Math.round(SW * PX * u)
  track(s, boat, END, (t) => {
    const [nx, ny] = nose(sc, t)
    const X = s.left + nx * u - lamp
    const Y = s.top + (ny - SH * PX * 0.7) * u
    return { transform: `translate(${Math.round(X)}px, ${Math.round(Y)}px)` }
  })
  sc.done(END)
  return END
}

export const opening: Opening = { pictures: [LOGO], build }
