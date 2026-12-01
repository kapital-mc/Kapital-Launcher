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
 * and the whole scene stays until the end.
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
}

/** The canvas's half width at y, in units: an octagon seen from above and behind, its back edge, the back corners cut off, then the sides widening towards the viewer. */
function half(y: number, F: number, bottom: number) {
  if (y < F + CUT) return BACK + ((SIDE - BACK) * (y - F)) / CUT
  return SIDE + ((FRONT - SIDE) * (y - F - CUT)) / (bottom - F - CUT)
}
const BACK = 200
const SIDE = 360
const FRONT = 560
const CUT = 50

/** The ring: its octagonal canvas, the red corner posts and the dark ropes between them. */
function ring(s: Stage, sc: Scenery, F: number) {
  const l = sc.layer(1)
  const floor = group(l)
  enter(s, floor, 'below', 140)
  const bottom = sc.B0 + 10
  const rows: Rect[] = []
  const edge: Rect[] = []
  const light: Rect[] = []
  for (let y = F; y < bottom; y += 10) {
    const w = half(y, F, bottom)
    edge.push([400 - w - 14, y, w * 2 + 28, 11])
    rows.push([400 - w, y, w * 2, 11])
    const k = (y - F) / (bottom - F)
    if (Math.abs(y - F - (bottom - F) * 0.5) < 30) light.push([360 - k * 20, y, 80 + k * 40, 11])
  }
  sc.rects(floor, P.apron, [[400 - BACK - 14, F - 10, (BACK + 14) * 2, 12], ...edge])
  sc.rects(floor, P.canvas, rows)
  sc.rects(floor, P.patch, light)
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
  // Six posts behind the robots, round the back and the cut corners, then the two front ones over them.
  const rear: [number, number, number][] = [
    [400 - SIDE, F + CUT, 125],
    [400 - BACK, F, 110],
    [400 + BACK, F, 110],
    [400 + SIDE, F + CUT, 125],
  ]
  const back = posts(260, rear)
  ropes(s, back, rear)
  const fx = FRONT - 40
  const near: [number, number, number][] = [
    [400 - fx, bottom - 10, 170],
    [400 + fx, bottom - 10, 170],
  ]
  const front = posts(340, near)
  ropes(s, front, [rear[0] ?? [0, 0, 0], near[0] ?? [0, 0, 0]])
  ropes(s, front, [rear[3] ?? [0, 0, 0], near[1] ?? [0, 0, 0]])
}

/** Three dark ropes from post to post along a run of posts, at the same share of each post's height. */
function ropes(s: Stage, g: Element, run: [number, number, number][]) {
  const host = svg(
    'svg',
    { width: s.W, height: s.H, overflow: 'visible' },
    part(g, [0, 0, s.W, s.H]),
  )
  const at = (x: number, y: number) => [s.left + x * s.u, s.top + y * s.u] as const
  for (const f of [0.35, 0.6, 0.85])
    for (let i = 0; i + 1 < run.length; i++) {
      const [x0, f0, h0] = run[i] ?? [0, 0, 0]
      const [x1, f1, h1] = run[i + 1] ?? [0, 0, 0]
      const [ax, ay] = at(x0, f0 - h0 * f)
      const [bx, by] = at(x1, f1 - h1 * f)
      svg('line', { x1: ax, y1: ay, x2: bx, y2: by, stroke: P.rope, 'stroke-width': s.u * 6 }, host)
    }
}

/**
 * A robot boxer from the side, facing right, 12 by 22 blocks, its feet at
 * `foot`, hunched as in the arena: the back rising into a hump over the head,
 * which sits low and forward between the shoulders, a gold belt, brown thighs
 * over segmented gold shins, and in front the arm, a big shoulder block over a
 * gold upper arm and a heavy fist, drawn on its own so it can swing and punch.
 */
function robot(
  s: Stage,
  l: Element,
  cx: number,
  foot: number,
  look: typeof P.orange,
  flip: boolean,
) {
  const r: Rect = [cx - 6 * C, foot - 22 * C, 12 * C, 22 * C]
  const [X, Y, Wp, Hp] = px(s, r)
  const g = group(l, { z: 3, origin: `${X + Wp / 2}px ${Y + Hp}px` })
  const inner = group(g, { origin: `${X + Wp / 2}px ${Y + Hp}px` })
  if (flip) inner.style.transform = 'scaleX(-1)'
  const body = sprite(inner, [X, Y, Wp, Hp], 12, 22)
  const b = body.add
  // The legs, the near one a step forward: thigh, knee, shin in bands, foot.
  for (const lx of [2.5, 6]) {
    b(P.thigh, lx, 12, 3, 3.5)
    b(P.joint, lx + 0.3, 15.5, 2.4, 1)
    b(P.cuff, lx, 16.5, 3, 4)
    b(P.cuffDark, lx, 18, 3, 0.5)
    b(P.cuffDark, lx + 2.3, 16.5, 0.7, 4)
    b(P.joint, lx - 0.5, 20.5, 4, 1.5)
  }
  // The hunched torso, its hump, the belt, and the head low in front.
  b(look.body, 1, 3, 8, 8.5)
  b(look.body, 1, 1.5, 5.5, 1.5)
  b(look.light, 1, 1.5, 5.5, 0.6)
  b(look.shade, 1, 3, 1.4, 8.5)
  b(look.shade, 1, 10.5, 8, 1)
  b(P.cuff, 1.5, 11, 7.5, 1.3)
  b(P.cuffDark, 1.5, 12, 7.5, 0.3)
  b(look.body, 8, 4.2, 3.4, 3.4)
  b(look.light, 8, 4.2, 3.4, 0.5)
  b(P.faceDark, 10.7, 4.8, 0.7, 2.4)
  b(P.face, 10.7, 5.2, 0.7, 0.6)
  b(P.face, 10.7, 6.5, 0.7, 0.4)
  body.draw()
  // The arm, hung from its shoulder.
  const arm = sprite(inner, px(s, [r[0] + 3.5 * C, r[1] + 3 * C, 5.5 * C, 11.5 * C]), 5.5, 11.5)
  arm.el.style.transformOrigin = `${Math.round(2.5 * C * s.u)}px ${Math.round(2 * C * s.u)}px`
  const a = arm.add
  a(look.body, 0, 0.5, 5, 4)
  a(look.light, 0, 0.5, 5, 0.7)
  a(look.shade, 0, 3.8, 5, 0.7)
  a(P.cuff, 1, 4.5, 3, 2.5)
  a(P.cuffDark, 1, 6.2, 3, 0.8)
  a(look.body, 0.5, 7, 5, 4.5)
  a(look.light, 0.5, 7, 5, 0.6)
  a(look.shade, 4.4, 7, 1.1, 4.5)
  a(look.shade, 0.5, 10.9, 5, 0.6)
  arm.draw()
  return { g, inner, arm: arm.el }
}

/**
 * The jumbotron round the wordmark, built like the arena's television boxes:
 * a deep red-trimmed case with its side showing, studs at the corners and a
 * dark bezel round the screen, hung under a stepped dark cone with beams out
 * to the walls.
 */
function jumbotron(s: Stage, sc: Scenery) {
  const l = sc.layer(4)
  const g = group(l)
  s.play(g, [{ transform: `translateY(${-s.H}px)` }, { transform: 'none' }], {
    duration: 520,
    delay: s.motion.page / 2 + LOWER,
    easing: s.motion.ease.out,
    fill: 'backwards',
  })
  // The beams, the rod and the cone it hangs from.
  sc.rects(g, P.trussDark, [
    [sc.L0 - 10, -250, sc.R0 - sc.L0 + 20, 22],
    [385, sc.T0 - 10, 30, -250 - sc.T0 + 10],
  ])
  const cone: Rect[] = []
  const coneDark: Rect[] = []
  for (let i = 0; i < 5; i++) {
    const w = 380 - i * 70
    cone.push([400 - w / 2, -130 - i * 28, w, 28])
    coneDark.push([400 + w / 2 - 24, -130 - i * 28, 24, 28])
  }
  sc.rects(g, P.truss, cone)
  sc.rects(g, P.trussDark, coneDark)
  // The case: its side showing to the right, then the front with its trim.
  sc.rects(g, P.frameDark, [
    [930, -88, 26, 396],
    [956, -76, 20, 372],
  ])
  sc.rects(g, P.frameDark, [[-130, -100, 1060, 420]])
  sc.rects(g, P.frame, [
    [-116, -86, 1032, 16],
    [-116, 288, 1032, 16],
    [-116, -86, 16, 390],
    [900, -86, 16, 390],
  ])
  sc.rects(g, P.torch, [
    [-112, -82, 8, 8],
    [904, -82, 8, 8],
    [-112, 292, 8, 8],
    [904, 292, 8, 8],
  ])
  sc.rects(g, P.bezel, [[-92, -62, 984, 342]])
  sc.rects(g, P.screen, [[-78, -48, 956, 314]])
  const lit = sc.rects(g, P.screenOn, [[-78, -48, 956, 314]])
  s.play(lit, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 300,
    delay: s.motion.page / 2 + ON,
    easing: 'linear',
    fill: 'both',
  })
  return l
}

function build(s: Stage): number {
  const rand = seeded(41)
  const sc = scenery(s)
  const F = Math.max(330, sc.B0 - DEPTH)
  wall(s, sc, F)
  ring(s, sc, F)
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
  jumbotron(s, sc)
  const mark = wholeMark(s, { opacity: 0 })
  s.play(mark, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 240,
    delay: t0 + ON + 140,
    easing: 'linear',
    fill: 'both',
  })
  // The scene stays: the stage fades all of it at once after the wordmark has been read.
  return t0 + ON + 140 + 240 + 900
}

export const opening: Opening = { pictures: [LOGO], build }
