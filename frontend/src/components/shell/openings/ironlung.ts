import palette from '../../../assets/openings/palette.json'
import { scenery, type Scenery } from './scenery'
import {
  LOGO,
  LH,
  LW,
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
 * on the bottom between them, barely there, and the Obelisk far behind. The submarine comes in from the
 * left above it, its searchlight sweeping slowly from the left cliff across
 * the wordmark, letter by letter, to the far cliff.
 * Whatever the light leaves goes dark again behind it.
 */
const P = palette.ironlung
/** A block, in units: the scenery's snap grid. */
const G = 24
/** The seabed, in units from the wordmark's top. */
const F = LH + 180
/** How far the light reaches, in units, and half its spread, in degrees. */
const REACH = 1100
const SPREAD = 12
/** The submarine's sprite in pixels, each 9 units, its lamp's row, and how high it runs above the wordmark. */
const SW = 64
const SH = 16
const PX = 9
const LAMP = 10
const SUB_Y = -SH * PX - 120
/** When the light comes on as the lamp clears the left cliff, when it has swept to the far side, and when the scene ends. */
const ON = 800
const SWEPT = 2550
const END = 3000

/** Where the light is aimed, in units: one slow, even sweep across the wordmark, easing in, ending on the far side as the scene fades. */
function aim(t: number): [number, number] {
  const k = seg(t, ON, SWEPT)
  const e = k < 0.2 ? (k * k) / 0.4 : k - 0.1
  const x = 20 + (LW - 40) * (e / 0.9)
  return [x, LH * 0.55 + 60 * (2 * k - 1) ** 2]
}

/** The submarine's lamp, in units: out from behind the left cliff, then creeping forward at one depth. */
const nose = (t: number): [number, number] => {
  const k = seg(t, 0, END)
  return [-820 + 970 * (1 - (1 - k) ** 2.6), SUB_Y + (LAMP + 0.5) * PX]
}

/** Brings `el` in gently from the transform `from`, starting at `at` ms, over `dur` ms: slower and softer than `enter`. */
function arrive(s: Stage, el: Element, at: number, dur: number, from: string) {
  s.play(el, [{ transform: from }, { transform: 'none' }], {
    duration: dur,
    delay: s.motion.page / 2 + at,
    easing: s.motion.ease.standard,
    fill: 'backwards',
  })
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
  arrive(s, left, 0, 1100, `translateX(${-s.W * 0.4}px)`)
  const right = group(l)
  rock(sc, right, cliff(sc, rand, 1), c)
  arrive(s, right, 0, 1100, `translateX(${s.W * 0.4}px)`)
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
  arrive(s, floor, 100, 1000, `translateY(${s.H * 0.3}px)`)
  // The kelp grows up out of the seabed once it is there.
  const weed = group(l, { origin: `0 ${Math.round(s.top + F * s.u)}px` })
  sc.rects(weed, c.kelp, kelp)
  arrive(s, weed, 800, 900, 'scaleY(0)')
}

interface Tower {
  body: string
  edge: string
  window: string
}

/**
 * The Obelisk far behind, rising out of the seabed past the top of the cover:
 * a wide column, darker at its sides, with its rows of small windows. Drawn
 * in the dark and in the light, like the seabed.
 */
function obelisk(s: Stage, sc: Scenery, l: Element, c: Tower) {
  const g = group(l)
  const x0 = Math.round((LW / 2 - 330) / G) * G
  const w = 28 * G
  const top = Math.floor((sc.T0 - 2 * G) / G) * G
  sc.rects(g, c.body, [[x0, top, w, F - top]])
  sc.rects(g, c.edge, [
    [x0, top, 2 * G, F - top],
    [x0 + w - 2 * G, top, 2 * G, F - top],
  ])
  const lights: Rect[] = []
  for (let y = F - 2 * G, row = 0; y > top; y -= 3 * G, row++)
    for (let k = (row * 3) % 7; k < 28; k += 7) lights.push([x0 + k * G, y, G, G])
  sc.rects(g, c.window, lights, sc.strip)
  arrive(s, g, 0, 1800, `translateY(${Math.round(s.H * 0.6)}px)`)
}

/** Iron Lung II from the side, nose to the right: a near black plated hull, small tower and periscope, red lights, the lamp. */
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
  // The hull, tapering to the nose, with the tower a little behind the middle and its periscope.
  px(S.hull, [
    [2, 7, 58, 1],
    [1, 8, 61, 4],
    [2, 12, 58, 1],
    [23, 3, 9, 3],
  ])
  px(S.top, [
    [5, 6, 52, 1],
    [22, 2, 10, 1],
  ])
  px(S.dark, [
    [4, 13, 54, 1],
    [8, 14, 46, 1],
    [0, 6, 2, 7],
    [27, 0, 1, 2],
    [28, 0, 2, 1],
    [31, 3, 1, 3],
  ])
  // Plates a shade apart, every other block along two rows, and a few rusted brown ones.
  const plates: Rect[] = []
  for (let x = 4; x < 58; x += 4) plates.push([x + ((x / 4) % 2) * 2, 9, 2, 1], [x, 10, 2, 1])
  px(S.plate, plates)
  px(S.rust, [
    [14, 10, 2, 1],
    [38, 9, 2, 1],
    [50, 10, 2, 1],
    [25, 5, 2, 1],
  ])
  px(S.port, [
    [12, 8, 1, 1],
    [20, 8, 1, 1],
    [36, 8, 1, 1],
    [44, 8, 1, 1],
    [29, 4, 2, 1],
  ])
  px(S.light, [
    [10, 12, 3, 1],
    [46, 12, 3, 1],
  ])
  px(S.dark, [[59, LAMP - 2, 2, 1]])
  px(S.dark, [[61, LAMP - 1, 2, 2]])
  for (const [fill, d] of Object.entries(paths)) svg('path', { d, fill }, root)
  // The lamp's glass, over its dark housing, lit with the light.
  const lamp = svg('path', { d: `M61 ${LAMP - 1}h2v2h-2z`, fill: S.lamp }, root)
  return { el, lamp }
}

function build(s: Stage): number {
  const u = s.u
  const sc = scenery(s, { size: G, y0: F })
  // The Obelisk furthest back, then the submarine behind the dark seabed, so it comes out from behind the left cliff.
  obelisk(s, sc, sc.layer(0), P.obelisk.dark)
  const boatLayer = sc.layer(0)
  // The dark: the seabed and the wordmark barely there.
  const dark = sc.layer(0)
  seabed(s, sc, dark, P.dark)
  const mark = part(dark, [s.left, s.top, Math.round(s.mw), Math.round(s.mh)], {
    pic: { src: LOGO },
    opacity: P.dim,
  })
  arrive(s, mark, 300, 1000, `translateY(${Math.round(s.mh * 0.4)}px)`)
  s.play(mark, [{ opacity: 0 }, { opacity: P.dim }], {
    duration: 1000,
    delay: s.motion.page / 2 + 300,
    easing: 'linear',
    fill: 'backwards',
  })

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
  obelisk(s, sc, lit, P.obelisk.lit)
  seabed(s, sc, lit, P.lit)
  const rand = seeded(9)
  for (let i = 0; i < 70; i++) {
    const z = Math.max(1, Math.round((2 + rand() * 3) * u))
    part(lit, [Math.round(rand() * s.W), Math.round(rand() * s.H), z, z], { bg: P.snow })
  }
  const litMark = part(lit, [s.left, s.top, Math.round(s.mw), Math.round(s.mh)], {
    pic: { src: LOGO },
  })
  arrive(s, litMark, 300, 1000, `translateY(${Math.round(s.mh * 0.4)}px)`)
  part(win, [0, 0, len, 2 * half], { bg: `linear-gradient(90deg, ${P.glow}, transparent)` })

  const at = (t: number) => {
    const [nx, ny] = nose(t)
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
  // The lamp comes on with a flicker once it is clear of the cliff, and stays on.
  const boat = sub(s, boatLayer)
  for (const el of [win, boat.lamp])
    s.play(
      el,
      [{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0.3, offset: 0.6 }, { opacity: 1 }],
      { duration: 260, delay: ON, easing: 'linear', fill: 'backwards' },
    )

  s.play(boat.el, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 900,
    delay: s.motion.page / 2,
    easing: 'linear',
    fill: 'backwards',
  })
  const lamp = Math.round((SW - 2) * PX * u)
  track(s, boat.el, END, (t) => {
    const [nx, ny] = nose(t)
    const X = s.left + nx * u - lamp
    const Y = s.top + (ny - (LAMP + 0.5) * PX) * u
    return { transform: `translate(${Math.round(X)}px, ${Math.round(Y)}px)` }
  })
  sc.done(END)
  return END
}

export const opening: Opening = { pictures: [LOGO], build }
