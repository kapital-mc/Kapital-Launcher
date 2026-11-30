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
  type Rect,
  type Stage,
} from './stage'

/**
 * Boxing ring: the arena wall, the ring and its ropes come up one after the
 * other, the two robot boxers drop in, the jumbotron is lowered over the ring
 * and they trade punches under it. The jumbotron turns on with the wordmark,
 * and everything but the wordmark fades away.
 */
const P = palette.boxing
/** How far the ring's canvas runs back from the cover's bottom edge, in units. */
const DEPTH = 210
/** A robot's block, in units. */
const C = 16
const DROP = [520, 640] as const
const LOWER = 760
/** When each punch lands, in ms, and who throws it: 0 the orange robot, 1 the mint one. */
const PUNCHES = [
  [1080, 0],
  [1330, 1],
  [1560, 0],
] as const
const ON = 1750
const FADE = 2150

/** Pixel art from blocks of one size, as one SVG over a rect in px. */
function sprite(parent: Element, r: Rect, cols: number, rows: number) {
  const el = part(parent, r)
  const root = svg(
    'svg',
    {
      viewBox: `0 0 ${cols} ${rows}`,
      width: '100%',
      height: '100%',
      'shape-rendering': 'crispEdges',
      overflow: 'visible',
    },
    el,
  )
  root.setAttribute('class', 'block')
  const paths: Record<string, string> = {}
  const add = (fill: string, x: number, y: number, w: number, h: number) => {
    paths[fill] = (paths[fill] ?? '') + `M${x} ${y}h${w}v${h}h${-w}z`
  }
  const draw = () => {
    for (const [fill, d] of Object.entries(paths)) svg('path', { d, fill }, root)
  }
  return { el, add, draw }
}

/** A rect in units as px on the cover. */
const px = (s: Stage, [x, y, w, h]: Rect): Rect => [
  Math.round(s.left + x * s.u),
  Math.round(s.top + y * s.u),
  Math.round(w * s.u),
  Math.round(h * s.u),
]

/** The arena wall behind the ring: dark red above, dark stone below. */
function wall(s: Stage, sc: Scenery, F: number) {
  const l = sc.layer(0)
  const g = group(l)
  enter(s, g, 'below', 0)
  const top = F - 230
  sc.rects(g, P.wallLow, [[sc.L0 - 10, top, sc.R0 - sc.L0 + 20, sc.B0 - top + 10]])
  sc.rects(g, P.wallTop, [[sc.L0 - 10, top, sc.R0 - sc.L0 + 20, 90]])
  const lines: Rect[] = []
  for (let x = sc.L0 - 10; x < sc.R0; x += 40) lines.push([x, top + 90, 3, 140])
  sc.rects(g, P.wallLine, lines)
  sc.rects(g, P.wallLine, [[sc.L0 - 10, top + 88, sc.R0 - sc.L0 + 20, 4]])
  return l
}

/** The ring: its canvas in perspective, the corner posts and the ropes. */
function ring(s: Stage, sc: Scenery, F: number) {
  const l = sc.layer(1)
  const floor = group(l)
  enter(s, floor, 'below', 140)
  const bottom = sc.B0 + 10
  // The canvas widens towards the front, a row at a time.
  const rows: Rect[] = []
  const light: Rect[] = []
  for (let y = F; y < bottom; y += 10) {
    const k = (y - F) / (bottom - F)
    const half = 330 + k * 260
    rows.push([400 - half, y, half * 2, 11])
    if (Math.abs(y - F - (bottom - F) * 0.5) < 30) light.push([360 - k * 20, y, 80 + k * 40, 11])
  }
  sc.rects(floor, P.canvas, rows)
  sc.rects(floor, P.patch, light)
  sc.rects(floor, P.apron, [[70, F - 8, 660, 10]])
  const posts = (at: number, list: [number, number, number][]) => {
    const g = group(l, { z: 2 })
    enter(s, g, 'below', at)
    for (const [x, foot, h] of list) {
      sc.rects(g, P.post, [[x - 10, foot - h, 20, h]])
      sc.rects(g, P.postDark, [[x + 4, foot - h, 6, h]])
      sc.rects(g, P.torch, [[x - 3, foot - h - 12, 6, 12]])
    }
    return g
  }
  // The back posts and their ropes, then the front ones, standing over the robots.
  const back = posts(260, [
    [70, F, 110],
    [730, F, 110],
  ])
  ropes(s, sc, back, [
    [70, F - 100, 730, F - 100],
    [70, F - 70, 730, F - 70],
    [70, F - 40, 730, F - 40],
  ])
  const front = posts(340, [
    [-190, bottom - 10, 170],
    [990, bottom - 10, 170],
  ])
  const side = (x0: number, x1: number) => [
    [x0, F - 100, x1, bottom - 165],
    [x0, F - 70, x1, bottom - 120],
    [x0, F - 40, x1, bottom - 75],
  ]
  ropes(s, sc, front, [...side(70, -190), ...side(730, 990)])
  return l
}

/** Ropes between posts, as lines in units. */
function ropes(s: Stage, sc: Scenery, g: Element, list: number[][]) {
  const line = sc.rects(g, P.rope, [])
  const host = line.parentNode as SVGSVGElement
  line.remove()
  const at = (x: number, y: number) => [s.left + x * s.u, s.top + y * s.u] as const
  for (const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] of list) {
    const [ax, ay] = at(x0, y0)
    const [bx, by] = at(x1, y1)
    svg('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: P.rope, 'stroke-width': s.u * 7 }, host)
  }
}

/**
 * A robot boxer from the side, facing right, 10 by 22 blocks, its feet at
 * `foot`: its body behind on wooden legs, and in front of it the arm, from
 * the shoulder at the top down past an orange cuff and the elbow to the big
 * wooden fist, drawn on its own so it can swing forward and punch.
 */
function robot(
  s: Stage,
  l: Element,
  cx: number,
  foot: number,
  look: typeof P.orange,
  flip: boolean,
) {
  const r: Rect = [cx - 5 * C, foot - 22 * C, 10 * C, 22 * C]
  const [X, Y, Wp, Hp] = px(s, r)
  const g = group(l, { z: 3, origin: `${X + Wp / 2}px ${Y + Hp}px` })
  const inner = group(g, { origin: `${X + Wp / 2}px ${Y + Hp}px` })
  if (flip) inner.style.transform = 'scaleX(-1)'
  const body = sprite(inner, [X, Y, Wp, Hp], 10, 22)
  const b = body.add
  // The body behind the arm, and the legs, the near one stepping forward.
  b(look.shade, 1, 2, 4, 4)
  b(look.shade, 2, 6, 3, 4)
  b(P.joint, 2, 10, 2, 1)
  b(P.cuff, 1, 11, 4, 5)
  b(P.cuffDark, 1, 15, 4, 1)
  b(P.joint, 2, 16, 2, 1)
  b(P.cuff, 2, 17, 3, 4)
  b(P.cuffDark, 4, 17, 1, 4)
  b(P.joint, 2, 21, 4, 1)
  body.draw()
  // The arm, hung from its shoulder at the top.
  const arm = sprite(inner, px(s, [r[0] + 2 * C, r[1], 7 * C, 17 * C]), 7, 17)
  arm.el.style.transformOrigin = `${Math.round(3.5 * C * s.u)}px ${Math.round(1.5 * C * s.u)}px`
  const a = arm.add
  a(look.body, 1, 0, 5, 6)
  a(look.light, 1, 0, 5, 1)
  a(P.face, 5, 1, 1, 2)
  a(P.faceDark, 5, 1.5, 0.5, 0.5)
  a(P.glow, 1, 6, 5, 2)
  a(P.joint, 3, 8, 2, 1)
  a(P.cuff, 2, 9, 4, 3)
  a(P.cuff, 1, 12, 6, 4)
  a(P.cuffDark, 1, 15, 6, 1)
  a(P.cuff, 2, 16, 4, 1)
  arm.draw()
  return { g, inner, arm: arm.el }
}

/** The jumbotron hung from its truss over the ring, round the wordmark, and its screen. */
function jumbotron(s: Stage, sc: Scenery) {
  const l = sc.layer(4)
  const g = group(l)
  s.play(g, [{ transform: `translateY(${-s.H}px)` }, { transform: 'none' }], {
    duration: 520,
    delay: s.motion.page / 2 + LOWER,
    easing: s.motion.ease.out,
    fill: 'backwards',
  })
  const truss: Rect[] = []
  for (let i = 0; i < 4; i++) truss.push([300 + i * 30, -80 - i * 30, 200 - i * 60, 30])
  truss.push([380, sc.T0 - 10, 40, -170 - sc.T0 + 10])
  sc.rects(g, P.truss, truss)
  sc.rects(g, P.trussDark, [
    [sc.L0 - 10, -200, 250 - sc.L0, 20],
    [550, -200, sc.R0 - 540, 20],
  ])
  sc.rects(g, P.frameDark, [[-70, -60, 940, 340]])
  sc.rects(g, P.frame, [
    [-60, -50, 920, 14],
    [-60, 256, 920, 14],
    [-60, -50, 14, 320],
    [846, -50, 14, 320],
  ])
  sc.rects(g, P.screen, [[-46, -36, 892, 292]])
  const lit = sc.rects(g, P.screenOn, [[-46, -36, 892, 292]])
  s.play(
    lit,
    [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0.4, offset: 0.45 }, { opacity: 1 }],
    { duration: 260, delay: s.motion.page / 2 + ON, easing: 'linear', fill: 'both' },
  )
  return l
}

function build(s: Stage): number {
  const rand = seeded(41)
  const sc = scenery(s)
  const F = Math.max(330, sc.B0 - DEPTH)
  const back = wall(s, sc, F)
  const front = ring(s, sc, F)
  const fighters = sc.layer(2)
  const smoke = dust(s, rand, P.dust)
  const foot = sc.B0 - 25
  const bots = [
    robot(s, fighters, 300, foot, P.orange, false),
    robot(s, fighters, 500, foot, P.mint, true),
  ]
  const t0 = s.motion.page / 2
  bots.forEach((b, i) => {
    const at = DROP[i] ?? 0
    s.play(b.g, [{ transform: `translateY(${-s.H}px)` }, { transform: 'none' }], {
      duration: 300,
      delay: t0 + at,
      easing: 'cubic-bezier(.55,0,1,.45)',
      fill: 'backwards',
    })
    for (const dx of [-80, 80])
      smoke.puff({
        x: (i ? 500 : 300) + dx,
        y: foot,
        size: 40,
        born: t0 + at + 300,
        life: 600,
        dx: dx * 0.4,
        dy: -10,
        peak: 0.6,
        z: 2,
      })
  })
  // The fight: the arm shoots out and back, and the other robot rocks back from the hit.
  for (const [at, who] of PUNCHES) {
    const hit = bots[who]
    const took = bots[1 - who]
    if (!hit || !took) continue
    s.play(
      hit.arm,
      [{ transform: 'none' }, { transform: 'rotate(-80deg)', offset: 0.35 }, { transform: 'none' }],
      { duration: 320, delay: t0 + at - 110, easing: 'linear' },
    )
    const away = who ? -1 : 1
    s.play(
      took.g,
      [
        { transform: 'none' },
        { transform: `translateX(${away * 18 * s.u}px) rotate(${away * 5}deg)` },
        { transform: 'none' },
      ],
      { duration: 360, delay: t0 + at, easing: s.motion.ease.out, composite: 'add' },
    )
  }
  const screen = jumbotron(s, sc)
  const mark = wholeMark(s, { opacity: 0 })
  s.play(mark, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 240,
    delay: t0 + ON + 140,
    easing: 'linear',
    fill: 'both',
  })
  for (const l of [back, front, fighters, screen])
    s.play(l, [{ opacity: 1 }, { opacity: 0 }], {
      duration: 420,
      delay: t0 + FADE,
      easing: s.motion.ease.standard,
      fill: 'forwards',
    })
  return t0 + FADE + 420 + 700
}

export const opening: Opening = { pictures: [LOGO], build }
