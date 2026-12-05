import cab from '../../../assets/openings/crane-cab.png'
import jib from '../../../assets/openings/crane-jib.png'
import leg from '../../../assets/openings/crane-leg.png'
import palette from '../../../assets/openings/palette.json'
import {
  LH,
  LOGO,
  LW,
  ez,
  fill,
  part,
  seeded,
  seg,
  track,
  type Opening,
  type Picture,
  type Rect,
  type Stage,
} from './stage'
import { CELL, CELLS, slice } from './mark'

/**
 * Scaffold: the copper tower crane from Luxemburg swings in, scaffolding
 * climbs in a timelapse column by column with the wordmark built behind it,
 * then the scaffolding is struck from the top down and the crane leaves.
 */
const P = palette.scaffold
/** A bay of scaffolding, in units. */
const S = 32
/** One block of the crane, in units. */
const B = 13
const MAST_X = 900
const JIB_Y = -70
const JIB_H = 2 * B
const TOTAL = 2150

/** The crane: twin legs, a cab on top, a jib of copper blocks, and a trolley whose cable lowers pallets onto the site. */
function crane(s: Stage) {
  const u = s.u
  const root = fill(s.box, { z: 3 })
  const bottom = (s.H - s.top) / u
  const at = (x: number, y: number, w: number, h: number): Rect => [
    Math.round(x * u),
    Math.round(y * u),
    Math.round(w * u),
    Math.round(h * u),
  ]
  const tile = (
    src: string,
    w: number,
    h: number,
    repeat?: Picture['repeat'],
    pos?: string,
  ): Picture => ({
    src,
    size: [Math.round(w * u), Math.round(h * u)],
    repeat,
    pos,
    pixels: true,
  })
  const cabTop = JIB_Y - 5 * B
  part(root, at(MAST_X - 3 * B, cabTop + 9 * B, 6 * B, bottom - cabTop - 9 * B), {
    pic: tile(leg, 6 * B, 6 * B, 'repeat-y'),
  })
  part(root, at(-40, JIB_Y, MAST_X - 5 * B + 40, JIB_H), {
    pic: tile(jib, 4 * B, 2 * B, 'repeat-x', 'right top'),
  })
  part(root, at(MAST_X + 5 * B, JIB_Y, 6 * B, JIB_H), { pic: tile(jib, 4 * B, 2 * B, 'repeat-x') })
  part(root, at(MAST_X - 5 * B, cabTop, 10 * B, 9 * B), { pic: tile(cab, 10 * B, 9 * B) })
  const trolley = part(root, at(0, JIB_Y + JIB_H, 14, 4), { bg: P.trolley })
  const cable = part(root, [0, Math.round((JIB_Y + JIB_H + 4) * u), 1, 1], {
    bg: P.cable,
    origin: '50% 0',
  })
  const load = part(root, at(0, JIB_Y + JIB_H + 4, 24, 12), { bg: P.load, shade: [24 * u, 12 * u] })
  return { root, trolley, cable, load }
}

/** The drops: the trolley runs to a spot, the cable pays out, the load is left on the site, the cable comes back. */
function deliver(s: Stage, c: ReturnType<typeof crane>) {
  const u = s.u
  const home = MAST_X - 100
  const drops = [700, 140, 520, 300, 610].map((x, i) => ({
    x,
    y: i % 2 ? 150 : 90,
    t: 300 + i * 190,
  }))
  const pos = (t: number) => {
    let x = home
    let d = 0
    let carry = 1
    for (const k of drops) {
      if (t >= k.t - 160) x = k.x + (home - k.x) * (1 - ez.io(seg(t, k.t - 160, k.t)))
      if (t >= k.t) {
        const down = seg(t, k.t, k.t + 140)
        const up = seg(t, k.t + 140, k.t + 260)
        d = (k.y - JIB_Y - JIB_H - 4) * (ez.out(down) - ez.io(up))
        carry = t < k.t + 140 ? 1 : 0
      }
      if (t >= k.t + 260 && t < k.t + 300) carry = 1
    }
    return { x, d: Math.max(0, d), carry }
  }
  track(s, c.trolley, TOTAL, (t) => ({ transform: `translateX(${(pos(t).x - 7) * u}px)` }))
  track(s, c.cable, TOTAL, (t) => {
    const p = pos(t)
    return { transform: `translateX(${p.x * u}px) scaleY(${Math.max(1, p.d * u)})` }
  })
  track(s, c.load, TOTAL, (t) => {
    const p = pos(t)
    return { transform: `translate(${(p.x - 12) * u}px, ${p.d * u}px)`, opacity: p.carry }
  })
}

/** Scaffolding climbs, a level at a time; each bay's blocks of the wordmark appear a tick after it. */
function climb(s: Stage) {
  const u = s.u
  const rand = seeded(19)
  const cols = Math.ceil(LW / S)
  const levels = Math.ceil(LH / S)
  const sw = Math.max(1, Math.round(1.6 * u))
  const bay = `linear-gradient(${P.pole}, ${P.pole}) 0 0 / 100% ${sw * 2}px no-repeat, linear-gradient(to top right, transparent calc(50% - ${sw / 2}px), ${P.brace} 50%, transparent calc(50% + ${sw / 2}px))`
  const bays: { e: HTMLElement; c: number; l: number }[] = []
  let last = 0
  for (let c = 0; c < cols; c++) {
    const lag = (c % 5) * 25 + rand() * 70
    const x0 = c * S
    for (let l = 0; l < levels; l++) {
      const y = LH - (l + 1) * S
      const inBay = (cx: number) => cx * CELL >= x0 && cx * CELL < x0 + S
      const reached = CELLS.some(
        ([cx, cy]) => inBay(cx) && cy * CELL + CELL > y - S && cy * CELL < y + S,
      )
      if (!reached) continue
      const e = part(
        s.box,
        [Math.round(x0 * u), Math.round(y * u), Math.round(S * u), Math.round(S * u)],
        {
          bg: bay,
          z: 1,
        },
      )
      e.style.border = `${sw}px solid ${P.pole}`
      const up = 260 + lag + l * 65
      s.play(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: up })
      bays.push({ e, c, l })
      for (const [cx, cy] of CELLS) {
        const by = cy * CELL
        if (!inBay(cx) || by + CELL <= y || by + CELL > y + S) continue
        const at = up + 30 + rand() * 40
        s.play(
          slice(s, [cx * CELL, by, CELL, CELL]),
          [
            { opacity: 0, transform: 'translateY(-35%) scale(.5)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 200, delay: at, easing: s.motion.ease.out },
        )
        last = Math.max(last, at + 200)
      }
    }
  }
  // Struck from the top down.
  for (const { e, c, l } of bays) {
    const at = last + 20 + (levels - 1 - l) * 30 + (c % 3) * 10
    s.play(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: at, fill: 'forwards' })
  }
  return last + 20 + levels * 30 + 30
}

function build(s: Stage): number {
  const c = crane(s)
  deliver(s, c)
  // Far enough right that the jib's left end, 40 units left of the wordmark, clears the cover.
  const away = `translateX(${Math.ceil(s.W - s.left + 48 * s.u)}px)`
  s.play(c.root, [{ transform: away }, { transform: 'none' }], {
    duration: 420,
    delay: s.motion.page / 2,
    easing: s.motion.ease.out,
  })
  const struck = climb(s)
  s.play(
    c.root,
    [
      { opacity: 1, transform: 'none' },
      { opacity: 1, transform: away },
    ],
    {
      duration: 420,
      delay: struck - 150,
      easing: s.motion.ease.leave,
      fill: 'forwards',
    },
  )
  return struck + 500
}

export const opening: Opening = { pictures: [cab, jib, leg, LOGO], build }
