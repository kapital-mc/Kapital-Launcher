import palette from '../../../assets/openings/palette.json'
import { scenery, type Scenery } from './scenery'
import { dust } from './smoke'
import {
  LOGO,
  enter,
  group,
  part,
  seeded,
  svg,
  wholeMark,
  type Opening,
  type Rand,
  type Rect,
  type Stage,
} from './stage'

/**
 * Fumble: the mining town in its ring of forested mountains comes up out of
 * the ground, the watchtower's beacon climbing into the night. The mountains
 * collapse in on themselves, dragging the outer houses down with them, a blue
 * light gathers in the portal room under the ridge, and its shockwave throws
 * the rest of the town apart. The wordmark is left in the blue light.
 */
const P = palette.fumble
/** A block, in units: the scenery's snap grid. */
const G = 24
/** The town's floor, in units from the wordmark's top. */
const F = 430
/** The portal room, under the ridge behind the town. */
const PX = 400
const PY = F - 70
const COLLAPSE = 950
const BLAST = 1550
/** How long the impact frame holds, in ms: the cover goes bright and the buildings stand in it as dark shapes. */
const IMPACT = 50
/** How flat the shockwave rings lie along the ground. */
const FLAT = 0.1

/** A group that comes in on its own, holding a group that does what happens to it later. */
function held(s: Stage, l: Element, from: 'below' | 'grow', at: number, origin?: string) {
  const outer = group(l, origin ? { origin } : {})
  enter(s, outer, from, at)
  return group(outer, origin ? { origin } : {})
}

/** Coloured runs of blocks, in units, to paint whole or in pieces. */
type Paint = [colour: string, rects: Rect[]][]

const paint = (sc: Scenery, g: Element, list: Paint) => {
  for (const [colour, rects] of list) if (rects.length) sc.rects(g, colour, rects)
}

/** A spruce on the ground at x: a log trunk under stepped tiers of needles, h blocks tall. */
function spruce(x: number, foot: number, h: number, needles: string, trunk: string): Paint {
  const tiers: Rect[] = []
  for (let k = 0; k < h - 1; k++) {
    const w = Math.max(1, Math.round(((h - 1 - k) / (h - 1)) * 2.4)) * 2 + 1
    tiers.push([x - Math.floor(w / 2) * G, foot - (k + 2) * G, w * G, G])
  }
  tiers.push([x, foot - (h + 1) * G, G, G])
  return [
    [trunk, [[x, foot - G, G, G]]],
    [needles, tiers],
  ]
}

/**
 * The ring of mountains behind the town, rising first in one flat colour
 * with spruces along its top, the portal room's door cut into its foot. It
 * sinks in slices after the blast, the middle first.
 */
function ridge(s: Stage, sc: Scenery, rand: Rand) {
  const far = sc.layer(0, 6)
  const top = (x: number) =>
    Math.max(sc.T0 + 2 * G, F - 150 - 0.0008 * (x - PX) ** 2 - 20 * Math.sin(x / 37))
  for (let x0 = Math.floor((sc.L0 - 2 * G) / G) * G; x0 < sc.R0 + 2 * G;) {
    const x1 = x0 + (3 + Math.floor(rand() * 2)) * G
    const mid = (x0 + x1) / 2
    const g = held(s, far, 'below', 120 + Math.abs(mid - PX) * 0.15)
    const cols: Paint = [[P.ridge, []]]
    for (let x = x0; x < x1; x += G) {
      const t = Math.round(top(x + G / 2) / G) * G
      cols[0]?.[1].push([x, t, G, F + G - t])
      if (rand() < 0.3) cols.push(...spruce(x, t, 3 + Math.floor(rand() * 3), P.ridge, P.ridge))
    }
    paint(sc, g, cols)
    // The shockwave reaches each slice and it drops at once, with only a slight ease in.
    const at = BLAST + Math.abs(mid - PX) * 0.1 + rand() * 30
    g.style.transformOrigin = `${Math.round(s.left + mid * s.u)}px ${Math.round(s.top + F * s.u)}px`
    s.play(
      g,
      [
        { transform: 'none' },
        {
          transform: `translateY(${(F - top(mid) + 60) * s.u}px) rotate(${Math.sign(mid - PX) * (6 + rand() * 8)}deg)`,
        },
      ],
      {
        duration: 480 + rand() * 120,
        delay: at,
        easing: 'cubic-bezier(.3, 0, 1, 1)',
        fill: 'forwards',
      },
    )
    x0 = x1
  }
  const room = held(s, far, 'below', 120)
  sc.rects(room, P.door, [[PX - 3 * G, PY - 2 * G, 6 * G, 5 * G]])
  const glow = sc.blk(room, [PX - 3 * G, PY - 2 * G, 6 * G, 5 * G], P.portal, false)
  glow.style.opacity = '0'
  s.play(
    glow,
    [
      { opacity: 0 },
      { opacity: 0.35, offset: 0.3 },
      { opacity: 0.2, offset: 0.4 },
      { opacity: 0.8, offset: 0.6 },
      { opacity: 1, offset: 0.7 },
      { opacity: 0 },
    ],
    { duration: BLAST - COLLAPSE + 100, delay: COLLAPSE + 200, easing: 'linear', fill: 'both' },
  )
  s.play(room, [{ opacity: 1 }, { opacity: 0 }], {
    duration: 200,
    delay: BLAST + 60,
    easing: 'linear',
    fill: 'forwards',
  })
}

/**
 * One mountain of the ring, `dir` -1 on the left and 1 on the right, its
 * inner foot at `edge`: slices two or three columns wide that rise one by one,
 * then sink into the ground leaning in on the town, the inner ones first and
 * furthest.
 */
function mountain(s: Stage, sc: Scenery, near: Element, rand: Rand, dir: -1 | 1, edge: number) {
  const dusts = dust(s, rand, P.dust)
  const from = dir < 0 ? sc.L0 - 6 * G : edge
  const to = dir < 0 ? edge : sc.R0 + 6 * G
  const out = (x: number) => Math.max(0, dir < 0 ? edge - x : x - edge)
  // A guard tower low on the slope looking down on the town, with no spruce in front of it.
  const tx = Math.round((dir < 0 ? edge - 9 * G : edge + 6 * G) / G) * G
  const clear = (x: number) => x < tx - 2 * G || x > tx + 5 * G
  const ground = (x: number) =>
    Math.max(-420, Math.round((F - 130 - out(x + G / 2) * 0.95 - 22 * Math.sin(x / 47)) / G) * G)
  for (let x0 = Math.floor(from / G) * G; x0 < to;) {
    const n = 2 + Math.floor(rand() * 2)
    // The tower gets a slice of its own, so no neighbour's rock covers it.
    const x1 =
      x0 === tx - 2 * G
        ? tx + 5 * G
        : Math.min(to, x0 < tx - 2 * G ? Math.min(tx - 2 * G, x0 + n * G) : x0 + n * G)
    const k = out((x0 + x1) / 2)
    const inner = k < 6 * G
    const g = held(s, near, 'below', 40 + Math.min(320, k * 0.35) + rand() * 120)
    const body: Rect[] = []
    const moss: Rect[] = []
    const stone: Rect[] = []
    const trees: Paint = []
    let top = F
    for (let x = x0; x < x1; x += G) {
      const y = ground(x)
      top = Math.min(top, y)
      body.push([x, y, G, F + G - y])
      moss.push([x, y, G, 2 * G])
      if (rand() < 0.5) stone.push([x, y + (4 + Math.floor(rand() * 8)) * G, G, G])
      if (rand() < 0.3 && clear(x))
        trees.push(...spruce(x, y, 3 + Math.floor(rand() * 3), P.spruce, P.log))
    }
    sc.rects(g, P.rock, body)
    sc.rects(g, P.stone, stone)
    sc.rects(g, P.forest, moss)
    paint(sc, g, trees)
    if (x0 === tx - 2 * G) paint(sc, g, guard(tx, Math.max(ground(tx), ground(tx + 2 * G))))
    // It leans about its foot on the town's side, so the top comes down onto the houses.
    const foot = dir < 0 ? x1 : x0
    g.style.transformOrigin = `${Math.round(s.left + foot * s.u)}px ${Math.round(s.top + F * s.u)}px`
    const sink = (F - top) * (inner ? 0.8 : 1.05 + rand() * 0.1) + 10 * G
    const lean = dir * -(inner ? 28 + rand() * 10 : 8 + rand() * 8)
    const at = COLLAPSE + Math.min(220, k * 0.15) + rand() * 100
    const dur = 480 + rand() * 160
    s.play(
      g,
      [
        { transform: 'none' },
        { transform: `translate(${-dir * 24 * s.u}px, ${sink * s.u}px) rotate(${lean}deg)` },
      ],
      { duration: dur, delay: at, easing: s.motion.ease.fall, fill: 'forwards' },
    )
    dusts.puff({
      x: (x0 + x1) / 2,
      y: F - 20,
      size: 70 + rand() * 40,
      born: at + dur * 0.45,
      life: 900 + rand() * 300,
      dx: -dir * (20 + rand() * 40),
      dy: -50 - rand() * 40,
      peak: 0.85,
      z: 2,
    })
    x0 = x1
  }
  return dusts.gone
}

/** A guard tower standing on the ground at x: two log legs, a plank platform with a rail and a lamp, and a roof. */
function guard(x: number, foot: number): Paint {
  return [
    [
      P.log,
      [
        [x, foot - 5 * G, G, 5 * G],
        [x + 2 * G, foot - 5 * G, G, 5 * G],
        [x - G, foot - 8 * G, G, 2 * G],
        [x + 3 * G, foot - 8 * G, G, 2 * G],
      ],
    ],
    [P.wood, [[x - G, foot - 6 * G, 5 * G, G]]],
    [P.lamp, [[x + G, foot - 7 * G, G, G]]],
    [
      P.roof,
      [
        [x - 2 * G, foot - 9 * G, 7 * G, G],
        [x - G, foot - 10 * G, 5 * G, G],
      ],
    ],
  ]
}

/** A spruce house wb blocks wide with walls hb blocks high and a stepped stone-edged roof, at x. */
function house(x: number, wb: number, hb: number): Paint {
  const top = F - hb * G
  const roof: Rect[] = []
  const edge: Rect[] = []
  for (let k = 0, w = wb + 2; w > 0; k++, w -= 2) {
    const rx = x - G + k * G
    const ry = top - (k + 1) * G
    roof.push([rx, ry, w * G, G])
    edge.push([rx, ry, G, G], [rx + (w - 1) * G, ry, G, G])
  }
  return [
    [P.wood, [[x, top, wb * G, hb * G]]],
    [
      P.log,
      [
        [x, top, G, hb * G],
        [x + (wb - 1) * G, top, G, hb * G],
        [x, top, wb * G, G],
      ],
    ],
    [
      P.lamp,
      [
        [x + 2 * G, top + 2 * G, G, G],
        [x + (wb - 3) * G, top + 2 * G, G, G],
      ],
    ],
    [P.door, [[x + Math.floor(wb / 2) * G, F - 2 * G, G, 2 * G]]],
    [P.roof, roof],
    [P.stone, edge],
  ]
}

/** The watchtower at x, 3 blocks wide, with its lamp under the roof. */
function watchtower(x: number): Paint {
  return [
    [P.log, [[x, F - 11 * G, 3 * G, 11 * G]]],
    [P.wood, [[x - G, F - 13 * G, 5 * G, 2 * G]]],
    [P.lamp, [[x + G, F - 12 * G, G, G]]],
    [
      P.roof,
      [
        [x - 2 * G, F - 14 * G, 7 * G, G],
        [x - G, F - 15 * G, 5 * G, G],
      ],
    ],
  ]
}

/** The part of each rect inside the square of side 2 blocks at cx, cy. */
const cut = (list: Paint, cx: number, cy: number): Paint =>
  list.map(([colour, rects]) => [
    colour,
    rects.flatMap(([x, y, w, h]) => {
      const L = Math.max(x, cx)
      const T = Math.max(y, cy)
      const R = Math.min(x + w, cx + 2 * G)
      const B = Math.min(y + h, cy + 2 * G)
      return R > L && B > T ? [[L, T, R - L, B - T] as Rect] : []
    }),
  ])

/**
 * A building that the blast breaks apart like Bellum Castle: drawn as chunks
 * of 2 by 2 blocks, each thrown out from the portal, tumbling as it falls.
 */
function shatter(s: Stage, sc: Scenery, g: Element, list: Paint, rand: Rand) {
  const u = s.u
  const all = list.flatMap(([, r]) => r)
  const x0 = Math.floor(Math.min(...all.map((r) => r[0])) / (2 * G)) * 2 * G
  const x1 = Math.max(...all.map((r) => r[0] + r[2]))
  const y0 = Math.floor(Math.min(...all.map((r) => r[1])) / (2 * G)) * 2 * G
  for (let cy = y0; cy < F; cy += 2 * G)
    for (let cx = x0; cx < x1; cx += 2 * G) {
      const bit = cut(list, cx, cy)
      if (!bit.some(([, r]) => r.length)) continue
      const piece = group(g)
      paint(sc, piece, bit)
      const dx = cx + G - PX
      const dy = cy + G - PY
      const d = Math.hypot(dx, dy) || 1
      const push = 180 + rand() * 260
      const vx = (dx / d) * push + (rand() - 0.5) * 60
      // A thrown block: up to a low peak a quarter of the way in, then gravity takes it down off the floor.
      const peak = 25 + rand() * 45 + Math.max(0, -dy) * 0.15
      const top = 0.22 + rand() * 0.08
      const rise = (2 * peak) / top
      const fall = peak / (top * top)
      const rot = (rand() - 0.5) * 540
      // Every piece leaves as the impact frame ends, the nearest a moment first.
      const at = BLAST + IMPACT + d * 0.03
      piece.style.transformOrigin = `${Math.round(s.left + (cx + G) * u)}px ${Math.round(s.top + (cy + G) * u)}px`
      const step = (k: number) => ({
        transform: `translate(${vx * k * u}px, ${(fall * k * k - rise * k) * u}px) rotate(${rot * k}deg)`,
        opacity: k < 0.7 ? 1 : (1 - k) / 0.3,
        offset: k,
      })
      s.play(
        piece,
        Array.from({ length: 11 }, (_, i) => step(i / 10)),
        {
          duration: 620 + rand() * 180,
          delay: at,
          easing: 'linear',
          fill: 'forwards',
          // The pieces come out of the impact frame already apart and flying.
          iterationStart: 0.15,
          iterations: 0.85,
        },
      )
    }
}

/** The town: houses growing out of the floor one after another, and the watchtower with its beacon in the middle. */
function town(s: Stage, sc: Scenery, near: Element, back: Element, rand: Rand) {
  const u = s.u
  const at = (x: number) => 260 + Math.abs(x - PX) * 0.5 + rand() * 80
  const grow = (x: number, w: number, l = near) =>
    held(
      s,
      l,
      'grow',
      at(x),
      `${Math.round(s.left + (x + w / 2) * u)}px ${Math.round(s.top + F * u)}px`,
    )
  const built: [HTMLElement, number, Paint][] = []
  for (const [x, wb, hb] of [
    [-170, 7, 4],
    [10, 7, 4],
    [190, 6, 3],
    [480, 6, 4],
    [660, 7, 5],
    [870, 6, 3],
  ] as const)
    built.push([grow(x, wb * G), x + (wb * G) / 2, house(x, wb, hb)])
  // The tower's blocks span the cover's middle; the beam rises from the middle of its lamp, on the same pixel grid.
  const tx = 15 * G
  built.push([grow(tx, 3 * G), tx + 1.5 * G, watchtower(tx)])
  const grid = Math.max(2, Math.round(G * u))
  const SY = Math.round(s.top + F * u)
  const beamX = Math.round(s.left) + Math.round(16.5 * grid)
  const beamTop = SY - 15 * grid
  const beam = part(near, [beamX - 1, 0, 2, beamTop], {
    bg: P.beam,
    origin: `50% ${beamTop}px`,
  })
  enter(s, beam, 'grow', at(tx) + 260)
  s.play(beam, [{ opacity: 1 }, { opacity: 0 }], {
    duration: 160,
    delay: BLAST,
    easing: 'linear',
    fill: 'forwards',
  })
  for (const [g, cx, look] of built) {
    const d = cx - PX
    // The outer houses go down with the mountains; the rest are blown apart.
    if (Math.abs(d) > 380) {
      paint(sc, g, look)
      g.style.transformOrigin = `${Math.round(s.left + cx * u)}px ${Math.round(s.top + F * u)}px`
      s.play(
        g,
        [
          { transform: 'none' },
          { transform: `translateY(${260 * u}px) rotate(${Math.sign(d) * 14}deg)` },
        ],
        {
          duration: 640,
          delay: COLLAPSE + 260 + rand() * 120,
          easing: s.motion.ease.fall,
          fill: 'forwards',
        },
      )
      continue
    }
    shatter(s, sc, g, look, rand)
  }
  // Spruces among the houses, standing until the blast flattens them.
  for (const x of [-430, -330, -260, -60, 130, 290, 600, 790, 990, 1090, 1180]) {
    const tree = grow(x, G, back)
    shatter(s, sc, tree, spruce(x, F, 4 + Math.floor(rand() * 2), P.spruce, P.log), rand)
  }
}

/** The floor the town stands on, in front of everything, up first. */
function floor(s: Stage, sc: Scenery, near: Element) {
  const g = group(near)
  enter(s, g, 'below', -100)
  const x = Math.floor((sc.L0 - 160) / G) * G
  const w = Math.ceil((sc.R0 - sc.L0 + 320) / G) * G
  sc.rects(g, P.ground, [[x, F, w, Math.ceil((sc.B0 - F + 64) / G) * G]])
  sc.rects(g, P.grass, [[x, F, w, G]])
}

/** The blast: a flash over the cover, a blocky ring of blue light spreading from the portal and shards thrown out. */
function blast(s: Stage, rand: Rand) {
  const u = s.u
  const flash = part(s.cover, [0, 0, s.W, s.H], { bg: P.blast, z: 3, opacity: 0 })
  s.play(flash, [{ opacity: 0 }, { opacity: 0.4, offset: 0.12 }, { opacity: 0 }], {
    duration: 700,
    delay: BLAST + IMPACT,
    easing: s.motion.ease.out,
    fill: 'both',
  })
  // Cells on an 8-unit grid, drawn once and scaled out from the portal's foot on the ground.
  const R = 96
  const C = 8
  let ring = ''
  let dome = ''
  for (let y = -R - C; y <= R + C; y += C) {
    for (let x = -R - C; x <= R + C; x += C) {
      const r = Math.hypot(x + C / 2, y + C / 2)
      const cell = `M${x} ${y}h${C}v${C}h${-C}z`
      if (Math.abs(r - R) < C * 0.75) ring += cell
      if (y < 0 && r < R) dome += cell
    }
  }
  // A dome of light swelling up off the ground, a hot core inside it, and the
  // shockwave running out flat along the ground to both edges of the cover.
  for (const [d, colour, scale, flat, lag, peak, dur] of [
    [dome, P.blast, 2.8, 1, 0, 0.9, 900],
    [dome, P.core, 1.7, 1, 30, 1, 700],
    [ring, P.core, 5, FLAT, 20, 1, 800],
    [ring, P.blast, 16, FLAT * 0.6, 40, 0.6, 1200],
  ] as const) {
    const box = part(s.box, [Math.round((PX - R - C) * u), Math.round((F - R - C) * u), 0, 0], {
      z: 5,
      opacity: 0,
    })
    const host = svg(
      'svg',
      {
        width: Math.round(2 * (R + C) * u),
        height: Math.round(2 * (R + C) * u),
        viewBox: `${-R - C} ${-R - C} ${2 * (R + C)} ${2 * (R + C)}`,
        'shape-rendering': 'crispEdges',
      },
      box,
    )
    host.setAttribute('class', 'block overflow-visible')
    svg('path', { d, fill: colour }, host)
    box.style.transformOrigin = `${Math.round((R + C) * u)}px ${Math.round((R + C) * u)}px`
    s.play(
      box,
      [
        { opacity: peak, transform: `scale(.05, ${0.05 * flat})` },
        {
          opacity: peak * 0.9,
          transform: `scale(${scale * 0.6}, ${scale * 0.6 * flat})`,
          offset: 0.4,
        },
        { opacity: 0, transform: `scale(${scale}, ${scale * flat})` },
      ],
      { duration: dur, delay: BLAST + lag, easing: s.motion.ease.out, fill: 'forwards' },
    )
  }
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rand() * 0.3
    const z = 8 + rand() * 12
    const e = part(
      s.box,
      [
        Math.round((PX - z / 2) * u),
        Math.round((PY - z / 2) * u),
        Math.round(z * u),
        Math.round(z * u),
      ],
      { bg: i % 3 ? P.blast : P.core, z: 5, opacity: 0 },
    )
    const r = 260 + rand() * 260
    s.play(
      e,
      [
        { opacity: 1, transform: 'none' },
        {
          opacity: 0,
          transform: `translate(${Math.cos(a) * r * u}px, ${Math.sin(a) * r * 0.7 * u}px) rotate(${(rand() - 0.5) * 360}deg)`,
        },
      ],
      {
        duration: 600 + rand() * 300,
        delay: BLAST + rand() * 60,
        easing: s.motion.ease.out,
        fill: 'forwards',
      },
    )
  }
}

function build(s: Stage): number {
  const rand = seeded(23)
  const sc = scenery(s, { size: G, y0: F })
  ridge(s, sc, rand)
  // Mountains and trees sit behind the impact frame, so only the buildings stand dark in it.
  const back = sc.layer(1, 14)
  // The impact frame: a bright layer cut in and out.
  const impact = sc.layer(2)
  const light = part(impact, [0, 0, s.W, s.H], { bg: P.core })
  s.play(
    light,
    [{ opacity: 0 }, { opacity: 1, offset: 0.01 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }],
    { duration: IMPACT + 40, delay: BLAST, easing: 'linear', fill: 'both' },
  )
  const near = sc.layer(3, 14)
  const left = mountain(s, sc, back, rand, -1, 0)
  const right = mountain(s, sc, back, rand, 1, 800)
  town(s, sc, near, back, rand)
  floor(s, sc, near)
  blast(s, rand)
  // Smoke rolls up off the ruins after the blast.
  const smoke = dust(s, rand, P.dust)
  for (let n = 0; n < 26; n++)
    smoke.puff({
      x: -250 + rand() * 1300,
      y: F - 20 - rand() * 120,
      size: 110 + rand() * 90,
      born: BLAST + 120 + rand() * 500,
      life: 1100 + rand() * 400,
      dx: (rand() - 0.5) * 80,
      dy: -110 - rand() * 90,
      peak: 0.8,
      z: 2,
    })
  const mark = wholeMark(s, { z: 3, opacity: 0 })
  s.play(
    mark,
    [
      { opacity: 0, transform: 'scale(1.06)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 600, delay: BLAST + 180, easing: s.motion.ease.standard, fill: 'both' },
  )
  const end = Math.max(BLAST + 1300, left() - 250, right() - 250, smoke.gone() - 400)
  sc.done(Math.min(end, s.motion.cap))
  return end
}

export const opening: Opening = { pictures: [LOGO], build }
