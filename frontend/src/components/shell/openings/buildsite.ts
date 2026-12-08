import kapital from '../../../assets/openings/kapital.png'
import launcher from '../../../assets/openings/launcher.png'
import palette from '../../../assets/openings/palette.json'
import { LH, LW, part, share, spawnPuff, type Opening, type Stage } from './stage'
import { CELL, WORD_CELLS, type Cell } from './mark'

/**
 * Build site: four players spawn one after another and build the wordmark
 * into its outline block by block, a game tick at a time, LAUNCHER's letters
 * first as the foundation, then KAPITAL's on top of them.
 */
const P = palette.buildsite
const TICK = 50
const TICKS = 4
const JUMP = 200
const PLAN = 40
/** A player is Minecraft's 16 by 32 pixels, at 1.6 wordmark units a pixel. */
const PIXEL = 1.6
export const PW = 16 * PIXEL
export const PH = 32 * PIXEL

/** A word's own render and where it sits on the wordmark, in units; LAUNCHER is drawn under KAPITAL. */
interface Word {
  src: string
  x: number
  y: number
  w: number
  h: number
  z: number
  cells: Cell[]
}
const WORDS: Word[] = [
  { src: launcher, x: 110, y: 65, w: 580, h: 157.3, z: 1, cells: WORD_CELLS.launcher },
  { src: kapital, x: 0, y: 0, w: LW, h: 130.9, z: 2, cells: WORD_CELLS.kapital },
]

interface Site {
  x0: number
  x1: number
  foot: number
  cells: { x: number; y: number; w: Word }[]
}

/** The sites: LAUNCHER's row at the foot, KAPITAL's on top, each cut between letters. */
function sites(): Site[][] {
  const rows = [
    { foot: LH, cuts: [0, 196, 264, 333, 403, 472, 542, 611, LW] },
    { foot: 132, cuts: [0, 129, 245, 362, 439, 554, 672, LW] },
  ]
  const out = rows.map((row) =>
    row.cuts
      .slice(0, -1)
      .map((x0, i) => ({ x0, x1: row.cuts[i + 1] ?? LW, foot: row.foot, cells: [] }) as Site),
  )
  WORDS.forEach((w, r) => {
    const row = out[r] ?? []
    w.cells.forEach(([cx, cy]) => {
      const x = cx * CELL
      const mid = x + CELL / 2
      const site = row.find((s) => mid >= s.x0 && mid < s.x1) ?? row[row.length - 1]
      site?.cells.push({ x, y: cy * CELL, w })
    })
  })
  return out
}

/** One block of a word's own render, clipped to that word's box, one pixel over its right and bottom neighbours so no seam shows (issue 431). */
function wordBlock(s: Stage, w: Word, x: number, y: number) {
  const L = Math.round(Math.max(x, w.x) * s.u)
  const T = Math.round(Math.max(y, w.y) * s.u)
  const R = Math.round(Math.min(x + CELL, w.x + w.w) * s.u)
  const B = Math.round(Math.min(y + CELL, w.y + w.h) * s.u)
  return part(s.box, [L, T, R - L + 1, B - T + 1], {
    z: w.z,
    pic: {
      src: w.src,
      size: [Math.round(w.w * s.u), Math.round(w.h * s.u)],
      pos: [Math.round(w.x * s.u) - L, Math.round(w.y * s.u) - T],
    },
  })
}

/** A player in Minecraft's own proportions, front on. */
export function player(s: Stage, look: { shirt: string; hair: string }) {
  const pu = PIXEL * s.u
  const outer = part(s.box, [0, 0, 16 * pu, 32 * pu], { z: 2 })
  const body = part(outer, [0, 0, 16 * pu, 32 * pu])
  const px = (p: HTMLElement, x: number, y: number, w: number, h: number, bg: string) =>
    share(p, [(x / 16) * 100, (y / 32) * 100, (w / 16) * 100, (h / 32) * 100], bg)
  px(body, 4, 0, 8, 8, P.skin)
  px(body, 4, 0, 8, 2, look.hair)
  px(body, 5, 4, 1, 1, P.eye)
  px(body, 10, 4, 1, 1, P.eye)
  px(body, 4, 8, 8, 12, look.shirt)
  px(body, 0, 8, 4, 12, P.skin)
  px(body, 0, 8, 4, 4, look.shirt)
  const arm = px(body, 12, 8, 4, 12, P.skin)
  arm.style.transformOrigin = '50% 8%'
  share(arm, [0, 0, 100, (4 / 12) * 100], look.shirt)
  px(body, 4, 20, 8, 12, P.pants)
  px(body, 4, 30, 8, 2, P.shoes)
  return { outer, body, arm }
}

interface Key {
  t: number
  v: number
  e?: string
}

/** One player's round: spawn, build each site in turn with a jump between, then jump off. */
function crew(s: Stage, route: Site[], p: number): number {
  const look = P.crew[p] ?? P.crew[0]
  const first = route[0]
  if (!look || !first) return 0
  const pl = player(s, look)
  const xs: Key[] = []
  const ys: Key[] = []
  const spot = (site: Site, i: number) => {
    const room = Math.max(0, site.x1 - site.x0 - PW)
    return { x: site.x0 + room * (i % 2 ? 0.8 : 0.2), y: site.foot - PH }
  }
  let at = spot(first, 0)
  // Spawns where it starts work, one player after another.
  const spawn = PLAN + p * 120
  xs.push({ t: 0, v: at.x })
  ys.push({ t: 0, v: at.y })
  s.play(pl.outer, [{ opacity: 0 }, { opacity: 1 }], {
    duration: 120,
    delay: spawn,
    easing: s.motion.ease.out,
    fill: 'backwards',
  })
  spawnPuff(s, at.x + PW / 2, first.foot, spawn)
  let t = spawn + 60
  let last = 0
  route.forEach((site, i) => {
    if (i) {
      const to = spot(site, i)
      const top = Math.min(at.y, to.y) - 26
      xs.push({ t, v: at.x })
      ys.push({ t, v: at.y, e: 'cubic-bezier(.2,.6,.4,1)' })
      ys.push({ t: t + JUMP / 2, v: top, e: 'cubic-bezier(.6,0,.8,.4)' })
      t += JUMP
      xs.push({ t, v: to.x })
      ys.push({ t, v: to.y })
      at = to
    }
    buildSite(s, site, t)
    for (let k = 0; k < TICKS; k++) {
      s.play(pl.arm, [{ transform: 'rotate(-55deg)' }, { transform: 'none' }], {
        duration: TICK,
        delay: t + k * TICK,
        easing: s.motion.ease.out,
        fill: 'none',
      })
    }
    t += TICKS * TICK
    last = Math.max(last, t + 150)
  })
  // Off the site: a jump up and away.
  xs.push({ t, v: at.x })
  ys.push({ t, v: at.y, e: s.motion.ease.out })
  t += 260
  xs.push({ t, v: at.x + (p < 2 ? -30 : 30) })
  ys.push({ t, v: at.y - 60 })
  const total = t
  const frames = (list: Key[], f: (v: number) => string): Keyframe[] =>
    list.map((k) => ({ offset: k.t / total, transform: f(k.v), ...(k.e ? { easing: k.e } : {}) }))
  s.play(
    pl.outer,
    frames(xs, (v) => `translateX(${v * s.u}px)`),
    { duration: total, easing: 'linear' },
  )
  s.play(
    pl.body,
    frames(ys, (v) => `translateY(${v * s.u}px)`),
    { duration: total, easing: 'linear' },
  )
  s.play(pl.outer, [{ opacity: 1 }, { opacity: 0 }], {
    duration: 200,
    delay: total - 200,
    fill: 'forwards',
  })
  return last
}

/** One block after another across a site from the bottom, each dropping into its slot. */
function buildSite(s: Stage, site: Site, t: number) {
  const cells = site.cells.slice().sort((a, b) => b.y - a.y || a.x - b.x)
  cells.forEach((c, j) => {
    s.play(
      wordBlock(s, c.w, c.x, c.y),
      [
        { opacity: 0, transform: 'translateY(-35%) scale(.5)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 200, delay: t + (j / cells.length) * TICKS * TICK, easing: s.motion.ease.out },
    )
  })
}

function build(s: Stage): number {
  const routes: Site[][] = P.crew.map(() => [])
  sites().forEach((row) => {
    const live = row.filter((site) => site.cells.length)
    const per = Math.ceil(live.length / P.crew.length)
    live.forEach((site, i) => routes[Math.min(P.crew.length - 1, Math.floor(i / per))]?.push(site))
  })
  const last = Math.max(0, ...routes.map((route, p) => crew(s, route, p)))
  return last + 200
}

export const opening: Opening = { pictures: [kapital, launcher], build }
