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
 * on the bottom between them, barely there. The submarine comes in from the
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
const SPREAD = 13
/** How many degrees each edge of the light feathers over, and the wider haze's half spread. */
const SOFT = 5
const HAZE = 22
/** The submarine's sprite in pixels, each 9 units, its lamp's row, and how high it runs above the wordmark. */
const SW = 64
const SH = 16
const PX = 9
const LAMP = 10
const SUB_Y = -SH * PX - 120
/** The antenna prototype's sprite in pixels, each 7 units, and how far it sinks over the scene. */
const AW = 54
const AH = 28
const APX = 7
const SINK = 40
/** When the light comes on as the lamp clears the left cliff, when it has swept to the far side, and when the scene ends. */
const ON = 800
const SWEPT = 2850
const END = 3000

/** Where the light is aimed, in units: one slow sweep across the wordmark, ending on its far side as the scene fades. */
function aim(t: number): [number, number] {
  const k = seg(t, ON, SWEPT)
  // Slow over the start and middle of the wordmark, quicker over its end as the scene fades.
  const x = 20 + (LW - 40) * k ** 1.6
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
  // Down to the cover's bottom edge, so no gap shows below a cliff before the floor arrives.
  const bottom = Math.ceil((sc.B0 + G) / G) * G
  for (let x = Math.floor(lo / G) * G; x < hi; x += G) {
    const d = Math.abs(x - inner) / Math.abs(outer - inner)
    const t = F - 80 - d * (F - sc.T0 + 40) - 40 * Math.sin(x / 41) - rand() * 30
    const top = Math.round(t / G) * G
    cols.push([x, top, G, bottom - top])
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

/**
 * Blue Ice Industries' flying antenna prototype, adrift high in the water on the right: the engine
 * block, the drum and the lattice mast, tilted nose up to the right, sinking a little over the scene.
 */
function antenna(
  s: Stage,
  sc: Scenery,
  parent: Element,
  c: { light: string; dark: string; deep: string },
) {
  const u = s.u
  const w = Math.round(AW * APX * u)
  const h = Math.round(AH * APX * u)
  const x = Math.round(s.left + (sc.R0 - 420) * u) - w
  const y = Math.round(s.top + (sc.T0 + 90) * u)
  const el = part(parent, [x, y, w, h])
  const root = svg(
    'svg',
    { viewBox: `0 0 ${AW} ${AH}`, width: w, height: h, 'shape-rendering': 'crispEdges' },
    el,
  )
  root.setAttribute('class', 'block')
  const paths: Record<string, string> = {}
  const px = (fill: string, list: Rect[]) => {
    for (const [bx, by, bw, bh] of list)
      paths[fill] = (paths[fill] ?? '') + `M${bx} ${by}h${bw}v${bh}h${-bw}z`
  }
  // The lattice mast, one step up for every two across: a lit chord, a dark chord and a web between them.
  const truss = (x0: number, y0: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const tx = x0 + i
      const ty = y0 - Math.floor(i / 2)
      px(c.light, [[tx, ty, 1, 1]])
      if (i % 2 === 0) px(c.light, [[tx, ty + 1, 1, 1]])
      px(c.dark, [[tx, ty + 2, 1, 1]])
    }
  }
  truss(12, 20, 6)
  truss(27, 13, 22)
  px(c.light, [[48, 1, 3, 2]])
  px(c.dark, [
    [48, 3, 3, 1],
    [51, 0, 3, 1],
  ])
  // The drum: an octagon of stacked discs, its dark band on the right and below.
  const drum: Rect[] = []
  const rows = [3, 1, 0, 0, 0, 0, 0, 0, 0, 1, 3]
  rows.forEach((d, r) => drum.push([16 + d, 9 + r, 11 - 2 * d, 1]))
  px(c.light, drum)
  px(c.dark, [
    [24, 10, 2, 9],
    [17, 17, 7, 2],
    [19, 10, 1, 7],
    [22, 10, 1, 7],
  ])
  // The engine block, its row of nozzles along the top, and the fins below.
  px(c.light, [
    [5, 18, 9, 4],
    [2, 17, 3, 2],
  ])
  px(c.dark, [
    [5, 22, 9, 2],
    [12, 18, 2, 4],
    [2, 19, 3, 1],
  ])
  for (let k = 0; k < 4; k++) px(c.light, [[5 + 2 * k, 16, 1, 2]])
  px(c.deep, [
    [2, 21, 3, 4],
    [12, 24, 2, 3],
  ])
  px(c.light, [[7, 24, 3, 3]])
  px(c.dark, [[9, 24, 1, 3]])
  for (const [fill, d] of Object.entries(paths)) svg('path', { d, fill }, root)
  // Drifting already as the scene opens, sinking only a few blocks by the end.
  s.play(el, [{ transform: 'none' }, { transform: `translateY(${Math.round(SINK * u)}px)` }], {
    duration: END,
    delay: s.motion.page / 2,
    easing: 'cubic-bezier(0.3, 0, 0.7, 1)',
    fill: 'both',
  })
  return el
}

/**
 * Masks a cone window lying along +x from the middle of its left edge: full light within
 * `SPREAD - SOFT` degrees of its axis, feathering out to `SPREAD + SOFT`, fading with distance
 * to nothing at its far end.
 */
function soften(el: HTMLElement, len: number) {
  const a = SPREAD + SOFT
  const angle = `conic-gradient(from ${90 - a}deg at 0 50%, transparent, ${palette.mask.black} ${2 * SOFT}deg, ${palette.mask.black} ${2 * (a - SOFT)}deg, transparent ${2 * a}deg)`
  const far = `radial-gradient(circle at 0 50%, ${palette.mask.black} ${Math.round(len * 0.3)}px, ${palette.mask.black85} ${Math.round(len * 0.6)}px, transparent ${len}px)`
  el.style.setProperty('mask-image', `${angle}, ${far}`)
  el.style.setProperty('mask-composite', 'intersect')
  el.style.setProperty('-webkit-mask-image', `${angle}, ${far}`)
  el.style.setProperty('-webkit-mask-composite', 'source-in')
}

/**
 * The light: a cone from the lamp, cut out of a lit copy of the same scene held still inside it.
 * Its edges feather and it fades with distance through a static mask, and a wider haze of lit
 * water hangs around it: no filter, so it stays on the compositor.
 */
function searchlight(s: Stage, sc: Scenery) {
  const u = s.u
  const len = Math.round(REACH * u)
  const reach = (spread: number) => Math.round(len * Math.tan(((spread + SOFT) * Math.PI) / 180))
  const half = reach(SPREAD)
  const beam = sc.layer(1)
  const wide = reach(HAZE)
  const haze = part(beam, [0, 0, len, 2 * wide], { origin: `0 ${wide}px` })
  haze.style.clipPath = 'polygon(0 50%, 100% 0, 100% 100%)'
  part(haze, [0, 0, len, 2 * wide], {
    bg: `radial-gradient(ellipse ${Math.round(len * 0.55)}px ${Math.round(wide * 0.3)}px at ${Math.round(len * 0.4)}px 50%, ${P.haze}, transparent)`,
  })
  const win = part(beam, [0, 0, len, 2 * half], { origin: `0 ${half}px` })
  win.style.clipPath = 'polygon(0 50%, 100% 0, 100% 100%)'
  soften(win, len)
  const lit = part(win, [0, 0, s.W, s.H], { origin: '0 0' })
  part(lit, [0, 0, s.W, s.H], { bg: P.water })
  seabed(s, sc, lit, P.lit)
  const rand = seeded(9)
  for (let i = 0; i < 70; i++) {
    const z = Math.max(1, Math.round((2 + rand() * 3) * u))
    part(lit, [Math.round(rand() * s.W), Math.round(rand() * s.H), z, z], { bg: P.snow })
  }
  antenna(s, sc, lit, P.litAntenna)
  const litMark = part(lit, [s.left, s.top, Math.round(s.mw), Math.round(s.mh)], {
    pic: { src: LOGO },
  })
  arrive(s, litMark, 300, 1000, `translateY(${Math.round(s.mh * 0.4)}px)`)
  part(win, [0, 0, len, 2 * half], {
    bg: `radial-gradient(circle at 0 50%, ${P.glow}, transparent ${Math.round(len * 0.6)}px)`,
  })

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
  track(s, haze, END, (t) => {
    const { X, Y, a } = at(t)
    return { transform: `translate(${X}px, ${Y - wide}px) rotate(${a}deg)` }
  })
  track(s, lit, END, (t) => {
    const { X, Y, a } = at(t)
    return { transform: `translate(0px, ${half}px) rotate(${-a}deg) translate(${-X}px, ${-Y}px)` }
  })
  return { win, haze }
}

function build(s: Stage): number {
  const u = s.u
  const sc = scenery(s, { size: G, y0: F })
  // The submarine runs behind the dark seabed, so it comes out from behind the left cliff.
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

  const drifting = antenna(s, sc, dark, P.antenna)
  s.play(drifting.firstElementChild!, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 1400,
    delay: s.motion.page / 2,
    easing: 'linear',
    fill: 'backwards',
  })

  const { win, haze } = searchlight(s, sc)
  // The lamp comes on with a flicker once it is clear of the cliff, and stays on.
  const boat = sub(s, boatLayer)
  const lamp = Math.round((SW - 2) * PX * u)
  const r = Math.round(60 * u)
  const bloom = part(boat.el, [lamp - r, Math.round((LAMP + 0.5) * PX * u) - r, 2 * r, 2 * r], {
    bg: `radial-gradient(circle, ${P.bloom}, transparent 70%)`,
  })
  for (const el of [win, haze, bloom, boat.lamp])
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
