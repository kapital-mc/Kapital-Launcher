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

/** A group that comes in on its own, holding a group that does what happens to it later. */
function held(s: Stage, l: Element, from: 'below' | 'grow', at: number, origin?: string) {
  const outer = group(l, origin ? { origin } : {})
  enter(s, outer, from, at)
  return group(outer, origin ? { origin } : {})
}

/** The ridge the portal room is cut into, rising first, and the light that gathers in its doorway. */
function ridge(s: Stage, sc: Scenery) {
  const far = sc.layer(0, 6)
  const g = group(far)
  enter(s, g, 'below', 120)
  const cols: Rect[] = []
  for (let x = -40; x < 840; x += G) {
    const top = F - 150 - 36 * Math.sin(x / 90) - 18 * Math.sin(x / 31)
    cols.push([x, top, G, F + G - top])
  }
  sc.rects(g, P.ridge, cols)
  sc.rects(g, P.door, [[PX - 3 * G, PY - 2 * G, 6 * G, 5 * G]])
  const glow = sc.blk(g, [PX - 3 * G, PY - 2 * G, 6 * G, 5 * G], P.portal, false)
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
  for (let x0 = Math.floor(from / G) * G; x0 < to;) {
    const n = 2 + Math.floor(rand() * 2)
    const x1 = Math.min(to, x0 + n * G)
    const k = out((x0 + x1) / 2)
    const inner = k < 6 * G
    const g = held(s, near, 'below', 40 + Math.min(320, k * 0.35) + rand() * 120)
    const body: Rect[] = []
    const moss: Rect[] = []
    const stone: Rect[] = []
    let top = F
    for (let x = x0; x < x1; x += G) {
      const t = F - 130 - out(x + G / 2) * 0.95 - 22 * Math.sin(x / 47)
      const y = Math.max(-420, Math.round(t / G) * G)
      top = Math.min(top, y)
      body.push([x, y, G, F + G - y])
      moss.push([x, y, G, 2 * G])
      if (rand() < 0.5) stone.push([x, y + (4 + Math.floor(rand() * 8)) * G, G, G])
    }
    sc.rects(g, P.rock, body)
    sc.rects(g, P.stone, stone)
    sc.rects(g, P.forest, moss)
    // It leans about its foot on the town's side, so the top comes down onto the houses.
    const foot = dir < 0 ? x1 : x0
    g.style.transformOrigin = `${Math.round(s.left + foot * s.u)}px ${Math.round(s.top + F * s.u)}px`
    const sink = (F - top) * (inner ? 0.8 : 1.05 + rand() * 0.1)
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

/** A spruce house wb blocks wide with walls hb blocks high and a stepped stone-edged roof, at x. */
function house(sc: Scenery, g: Element, x: number, wb: number, hb: number) {
  const top = F - hb * G
  sc.rects(g, P.wood, [[x, top, wb * G, hb * G]])
  sc.rects(g, P.log, [
    [x, top, G, hb * G],
    [x + (wb - 1) * G, top, G, hb * G],
    [x, top, wb * G, G],
  ])
  sc.rects(g, P.lamp, [
    [x + 2 * G, top + 2 * G, G, G],
    [x + (wb - 3) * G, top + 2 * G, G, G],
  ])
  sc.rects(g, P.door, [[x + Math.floor(wb / 2) * G, F - 2 * G, G, 2 * G]])
  const roof: Rect[] = []
  const edge: Rect[] = []
  for (let k = 0, w = wb + 2; w > 0; k++, w -= 2) {
    const rx = x - G + k * G
    const ry = top - (k + 1) * G
    roof.push([rx, ry, w * G, G])
    edge.push([rx, ry, G, G], [rx + (w - 1) * G, ry, G, G])
  }
  sc.rects(g, P.roof, roof)
  sc.rects(g, P.stone, edge)
}

/** The town: houses growing out of the floor one after another, and the watchtower with its beacon. */
function town(s: Stage, sc: Scenery, near: Element, rand: Rand) {
  const u = s.u
  const at = (x: number) => 260 + Math.abs(x - PX) * 0.5 + rand() * 80
  const grow = (x: number, w: number) =>
    held(
      s,
      near,
      'grow',
      at(x),
      `${Math.round(s.left + (x + w / 2) * u)}px ${Math.round(s.top + F * u)}px`,
    )
  const built: [HTMLElement, number][] = []
  for (const [x, wb, hb] of [
    [-150, 7, 4],
    [30, 8, 4],
    [230, 6, 3],
    [380, 8, 5],
    [700, 7, 4],
    [890, 6, 3],
  ] as const) {
    const g = grow(x, wb * G)
    house(sc, g, x, wb, hb)
    built.push([g, x + (wb * G) / 2])
  }
  const tx = 600
  const tower = grow(tx, 3 * G)
  sc.rects(tower, P.log, [[tx, F - 11 * G, 3 * G, 11 * G]])
  sc.rects(tower, P.wood, [[tx - G, F - 13 * G, 5 * G, 2 * G]])
  sc.rects(tower, P.lamp, [[tx + G, F - 12 * G, G, G]])
  sc.rects(tower, P.roof, [
    [tx - 2 * G, F - 14 * G, 7 * G, G],
    [tx - G, F - 15 * G, 5 * G, G],
  ])
  const beamX = Math.round(s.left + (tx + 1.5 * G) * u)
  const beamTop = Math.round(s.top + (F - 15 * G) * u)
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
  built.push([tower, tx + 1.5 * G])
  for (const [g, cx] of built) {
    const d = cx - PX
    // The outer houses go down with the mountains; the rest are thrown out by the blast.
    if (Math.abs(d) > 380) {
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
    const push = d * (0.9 + rand() * 0.6)
    s.play(
      g,
      [
        { transform: 'none', opacity: 1 },
        {
          transform: `translate(${push * u}px, ${-(40 + rand() * 50) * u}px) rotate(${Math.sign(d || 1) * (14 + rand() * 24)}deg)`,
          opacity: 0,
        },
      ],
      {
        duration: 520 + rand() * 160,
        delay: BLAST + 40 + Math.abs(d) * 0.25,
        easing: s.motion.ease.out,
        fill: 'forwards',
      },
    )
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
  s.play(flash, [{ opacity: 0 }, { opacity: 0.45, offset: 0.12 }, { opacity: 0 }], {
    duration: 760,
    delay: BLAST,
    easing: s.motion.ease.out,
    fill: 'both',
  })
  // The ring: cells of a circle on an 8-unit grid, drawn once and scaled out.
  const R = 96
  const C = 8
  let d = ''
  for (let y = -R - C; y <= R + C; y += C) {
    for (let x = -R - C; x <= R + C; x += C) {
      if (Math.abs(Math.hypot(x + C / 2, y + C / 2) - R) < C * 0.75)
        d += `M${x} ${y}h${C}v${C}h${-C}z`
    }
  }
  for (const [colour, scale, lag] of [
    [P.blast, 6, 0],
    [P.core, 4, 60],
  ] as const) {
    const box = part(s.box, [Math.round((PX - R - C) * u), Math.round((PY - R - C) * u), 0, 0], {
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
        { opacity: 1, transform: 'scale(.08)' },
        { opacity: 0.9, transform: `scale(${scale * 0.5})`, offset: 0.4 },
        { opacity: 0, transform: `scale(${scale})` },
      ],
      { duration: 900, delay: BLAST + lag, easing: s.motion.ease.out, fill: 'forwards' },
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
  ridge(s, sc)
  const near = sc.layer(1, 14)
  const left = mountain(s, sc, near, rand, -1, 0)
  const right = mountain(s, sc, near, rand, 1, 800)
  town(s, sc, near, rand)
  floor(s, sc, near)
  blast(s, rand)
  const mark = wholeMark(s, { z: 3, opacity: 0 })
  s.play(
    mark,
    [
      { opacity: 0, transform: 'scale(1.06)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 600, delay: BLAST + 180, easing: s.motion.ease.standard, fill: 'both' },
  )
  const end = Math.max(BLAST + 1300, left() - 250, right() - 250)
  sc.done(Math.min(end, s.motion.cap))
  return end
}

export const opening: Opening = { pictures: [LOGO], build }
