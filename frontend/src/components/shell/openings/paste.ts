import palette from '../../../assets/openings/palette.json'
import { LOGO, ez, part, seg, share, track, wholeMark, type Opening, type Stage } from './stage'

/**
 * Paste: an empty screen. A player walks in from the left, stops above the
 * wordmark's top left corner looking down, says //paste, and the wordmark is
 * there from one frame to the next. The player walks on off the right edge.
 */
const P = palette.paste
/** A pixel of the player, in units. */
const PIXEL = 2.6
/** Where the player stops, in units. */
const PX = -75
const PY = -32 * PIXEL - 45
const WALK = 700
/** The walk slows to a stop over its last DEC ms. */
const DEC = 200
/** How long the walk off the right edge takes, after the paste. */
const OUT = 900
const WORD = '//paste'

/** A player seen from the side and facing right, 8 by 32 pixels; arms and legs swing from shoulder and hip. */
function player(s: Stage) {
  const pu = PIXEL * s.u
  const outer = part(s.box, [Math.round(PX * s.u), Math.round(PY * s.u), 8 * pu, 32 * pu], { z: 2 })
  const px = (
    p: Element,
    [x, y, w, h]: [number, number, number, number],
    bg: string,
    [pw, ph] = [8, 32],
  ) => share(p, [(x / pw) * 100, (y / ph) * 100, (w / pw) * 100, (h / ph) * 100], bg)
  // The far limbs are drawn darker.
  const limb = (y: number, look: { top: string; rest: string; topH: number }, shoes?: string) => {
    const l = px(outer, [2, y, 4, 12], look.rest)
    px(l, [0, 0, 4, look.topH], look.top, [4, 12])
    if (shoes) px(l, [0, 10, 4, 2], shoes, [4, 12])
    l.style.transformOrigin = '50% 8%'
    return l
  }
  const F = P.far
  const armB = limb(8, { top: F.shirt, rest: F.skin, topH: 4 })
  const legB = limb(20, { top: F.pants, rest: F.pants, topH: 0 }, F.shoes)
  px(outer, [2, 8, 4, 12], P.shirt)
  const legF = limb(20, { top: P.pants, rest: P.pants, topH: 0 }, P.shoes)
  // No face; the head is tipped forward, looking down at the wordmark.
  const head = px(outer, [0, 0, 8, 8], P.skin)
  head.style.transformOrigin = '50% 100%'
  head.style.transform = 'rotate(24deg)'
  px(head, [0, 0, 8, 2], P.hair, [8, 8])
  px(head, [0, 2, 2, 5], P.hair, [8, 8])
  px(head, [2, 2, 1, 1], P.hair, [8, 8])
  const arm = limb(8, { top: P.shirt, rest: P.skin, topH: 4 })
  return { outer, arm, armB, legF, legB }
}

/** In on a straight line at a steady pace, slowing over the last steps to a stop. */
function walk(s: Stage, pl: ReturnType<typeof player>) {
  const from = -(s.left / s.u) - 60 - PX
  const cruise = WALK - DEC
  const prog = (t: number) => {
    const c = Math.min(Math.max(t, 0), cruise)
    const d = Math.min(Math.max(t - cruise, 0), DEC)
    return (c + d - (d * d) / (2 * DEC)) / (WALK - DEC / 2)
  }
  // Minecraft's walk: legs swing about 55 degrees each way, arms about 45, a full stride every 0.34 s.
  const swing = (t: number) =>
    55 * (1 - ez.io(seg(t, cruise - 120, WALK))) * Math.sin((2 * Math.PI * t) / 340)
  const total = WALK + 40
  track(s, pl.outer, total, (t) => ({ transform: `translateX(${from * (1 - prog(t)) * s.u}px)` }))
  track(s, pl.legF, total, (t) => ({ transform: `rotate(${swing(t)}deg)` }))
  track(s, pl.legB, total, (t) => ({ transform: `rotate(${-swing(t)}deg)` }))
  track(s, pl.armB, total, (t) => ({ transform: `rotate(${swing(t) * 0.82}deg)` }))
  track(s, pl.arm, total, (t) => ({ transform: `rotate(${-swing(t) * 0.82}deg)` }))
}

/**
 * From a stand at `at`, picking up pace over the first steps and off the right
 * edge of the cover in OUT ms. Fills forwards only, so the walk in holds until then.
 */
function leave(s: Stage, pl: ReturnType<typeof player>, at: number) {
  const to = s.W / s.u - s.left / s.u - PX + 20
  // Up to pace over the first DEC ms, then steady: the walk in, run backwards.
  const prog = (t: number) => {
    const d = Math.min(t, DEC)
    return ((d * d) / (2 * DEC) + Math.max(t - DEC, 0)) / (OUT - DEC / 2)
  }
  const swing = (t: number) => 55 * ez.io(seg(t, 0, DEC)) * Math.sin((2 * Math.PI * t) / 340)
  const opts: KeyframeAnimationOptions = { delay: at, fill: 'forwards' }
  track(s, pl.outer, OUT, (t) => ({ transform: `translateX(${to * prog(t) * s.u}px)` }), opts)
  track(s, pl.legF, OUT, (t) => ({ transform: `rotate(${swing(t)}deg)` }), opts)
  track(s, pl.legB, OUT, (t) => ({ transform: `rotate(${-swing(t)}deg)` }), opts)
  track(s, pl.armB, OUT, (t) => ({ transform: `rotate(${swing(t) * 0.82}deg)` }), opts)
  track(s, pl.arm, OUT, (t) => ({ transform: `rotate(${-swing(t) * 0.82}deg)` }), opts)
}

/** The speech bubble over the player's head, typing the command a letter at a time. Returns when it closes. */
function say(s: Stage, open: number) {
  const u = s.u
  const bw = 160
  const bh = 46
  const bubble = part(
    s.box,
    [
      Math.round((PX + 4 * PIXEL + 30 - bw / 2) * u),
      Math.round((PY - bh - 22) * u),
      Math.round(bw * u),
      Math.round(bh * u),
    ],
    { bg: P.bubble, z: 3, opacity: 0, origin: '50% 140%' },
  )
  bubble.classList.add('flex', 'items-center', 'justify-center')
  bubble.style.boxShadow = `0 0 0 ${Math.max(2, Math.round(3 * u))}px ${P.ink}`
  const tail = part(
    bubble,
    [Math.round((bw * u) / 2 - 7 * u), Math.round(bh * u), Math.round(14 * u), Math.round(12 * u)],
    { bg: P.bubble },
  )
  tail.style.clipPath = 'polygon(0 0, 100% 0, 50% 100%)'
  const line = document.createElement('div')
  line.className = 'relative font-mono leading-none whitespace-pre'
  Object.assign(line.style, { fontSize: `${Math.round(27 * u)}px`, color: P.ink })
  bubble.appendChild(line)
  const type = open + 100
  const step = 40
  ;[...WORD].forEach((ch, i) => {
    const e = document.createElement('span')
    e.textContent = ch
    e.style.opacity = '0'
    line.appendChild(e)
    s.play(e, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 1,
      delay: type + i * step,
      fill: 'forwards',
    })
  })
  const close = type + step * WORD.length + 260
  s.play(
    bubble,
    [
      { transform: 'scale(0)', opacity: 1 },
      { transform: 'none', opacity: 1 },
    ],
    {
      duration: 160,
      delay: open,
      easing: s.motion.ease.out,
      fill: 'forwards',
    },
  )
  s.play(
    bubble,
    [
      { transform: 'none', opacity: 1 },
      { transform: 'scale(0)', opacity: 1 },
    ],
    {
      duration: 130,
      delay: close,
      easing: s.motion.ease.leave,
      fill: 'forwards',
    },
  )
  return close
}

function build(s: Stage): number {
  const pl = player(s)
  walk(s, pl)
  const cut = say(s, WALK + 80) + 100
  const mark = wholeMark(s, { opacity: 0 })
  s.play(mark, [{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: cut, fill: 'forwards' })
  leave(s, pl, cut + 100)
  return cut + 100 + OUT + 150
}

export const opening: Opening = { pictures: [LOGO], build }
