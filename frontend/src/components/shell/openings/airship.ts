import kapital from '../../../assets/openings/kapital.png'
import ship from '../../../assets/openings/orbenator.png'
import tower from '../../../assets/openings/orbenator-tower.png'
import launcher from '../../../assets/openings/launcher.png'
import palette from '../../../assets/openings/palette.json'
import {
  LW,
  clamp01,
  ez,
  fill,
  part,
  seg,
  track,
  type Opening,
  type Rect,
  type Stage,
} from './stage'

/**
 * Airship: the Orbenator flies in from the right dragging its tower on a rope,
 * KAPITAL hanging from the tower and LAUNCHER from KAPITAL. It slows over the
 * wordmark, throws the words off so they come to rest in place, and flies on.
 * The ship never stops.
 */
const SHIP = { w: 67, h: 46 }
/** The gap between KAPITAL's rope and LAUNCHER's, in units. */
const G = 24
/** The rope's anchor on the ship, in units: the wordmark's middle, above the cover. */
const AX = 400
const T = 1700
const FALL = 400

/** The ship's flight: one pass right to left, fast in, slower over the wordmark, fast out. */
function flight(s: Stage) {
  const u = s.u
  const k = 0.55
  const X = 0.85 * s.W
  const sOf = (t: number) => clamp01(t / T)
  const dx = (t: number) => {
    const p = sOf(t)
    return X * (1 - 2 * (p + (k * Math.sin(2 * Math.PI * p)) / (2 * Math.PI)))
  }
  const vx = (t: number) => (-2 * X * (1 + k * Math.cos(2 * Math.PI * sOf(t)))) / T
  const dy = (t: number) => {
    const p = sOf(t)
    return (
      -30 * u -
      110 * u * (2 * p - 1) ** 2 -
      0.6 * s.H * ez.inn(seg(p, 0.6, 1)) +
      2 * u * Math.sin(t / 160)
    )
  }
  // The load swings forward as the ship slows and back as it speeds up.
  const sway = (t: number) => 7 * Math.sin(2 * Math.PI * sOf(t) - 0.5)
  // Released when the words, carried on at the ship's speed and slowing evenly, come to rest exactly in place.
  let release = 0
  for (let t = 0; t < T / 2; t += 4) {
    if (dx(t) > 0 && (-2 * dx(t)) / vx(t) <= FALL) {
      release = t
      break
    }
  }
  return { dx, dy, sway, release, D: (-2 * dx(release)) / vx(release) }
}

function build(s: Stage): number {
  const u = s.u
  const f = flight(s)
  const { dx, dy, sway, release: tr } = f
  const ay = (-0.15 * s.H) / u
  const shipW = 0.19 * s.W
  const shipH = (shipW * SHIP.h) / SHIP.w
  const tp = shipW / SHIP.w
  const hw = (13 * tp) / u
  const hh = (19 * tp) / u
  const hTop = -26 - hh
  const ropeW = Math.max(1, Math.round(1.6 * u))
  // Each hung part turns about the ship's anchor, so the whole load swings as one.
  const hang = (r: Rect, look: Parameters<typeof part>[2]) =>
    part(s.box, r, { ...look, origin: `${AX * u - r[0]}px ${ay * u - r[1]}px` })
  const rope = (y: number, h: number, bg?: string) =>
    hang([Math.round(AX * u - ropeW / 2), Math.round(y * u), ropeW, Math.round(h * u)], { bg })
  // A rope that can be cut: its colour on an inner block that fades or pulls up.
  const cut = (el: HTMLElement) => fill(el, { bg: palette.airship.rope, origin: '50% 0' })
  const r1 = rope(ay, hTop - ay + 1, palette.airship.rope)
  const r3 = rope(-27, 37)
  const r3in = cut(r3)
  const r2 = rope(120, 12 + G)
  const r2in = cut(r2)
  const house = hang(
    [
      Math.round(AX * u - (hw * u) / 2),
      Math.round(hTop * u),
      Math.round(hw * u),
      Math.round(hh * u),
    ],
    { z: 2, pic: { src: tower, pixels: true } },
  )
  const word = (src: string, x: number, y: number, w: number, h: number) =>
    hang([Math.round(x * u), Math.round(y * u), Math.round(w * u), Math.round(h * u)], {
      pic: { src },
    })
  const lau = word(launcher, 110, 65, 580, 157.3)
  const kap = word(kapital, 0, 0, LW, 130.9)
  const craft = part(
    s.box,
    [Math.round(AX * u - shipW / 2), Math.round(ay * u - shipH), shipW, shipH],
    {
      z: 2,
      pic: { src: ship, pixels: true },
    },
  )
  const hung = (t: number, extra = 0) =>
    `translate(${dx(t)}px, ${dy(t) + extra}px) rotate(${sway(t)}deg)`
  const thrown = thrower(f, u, hung)
  track(s, kap, T, (t) => ({ transform: thrown(t, 0, f.D, 9) }))
  track(s, lau, T, (t) => ({ transform: thrown(t, G * u, f.D * 0.92, 6) }))
  track(s, r2, T, (t) => ({ transform: hung(Math.min(t, tr)) }))
  for (const el of [r1, r3, house]) track(s, el, T, (t) => ({ transform: hung(t) }))
  track(s, craft, T, (t) => ({
    transform: `translate(${dx(t)}px, ${dy(t)}px) rotate(${-sway(t) * 0.25}deg)`,
  }))
  s.play(r2in, [{ opacity: 1 }, { opacity: 0 }], { duration: 80, delay: tr, fill: 'forwards' })
  s.play(r3in, [{ transform: 'none' }, { transform: 'scaleY(0)' }], {
    duration: 160,
    delay: tr,
    easing: s.motion.ease.out,
    fill: 'forwards',
  })
  return Math.max(Math.round(tr + f.D + 270 + 200), T - 60)
}

/** Thrown off: a word keeps the ship's speed, slows to its place, drops and bounces twice. */
function thrower(
  f: ReturnType<typeof flight>,
  u: number,
  hung: (t: number, extra?: number) => string,
) {
  const tr = f.release
  const x0 = f.dx(tr)
  const y0 = f.dy(tr)
  const r0 = f.sway(tr)
  return (t: number, extra: number, d: number, hop: number) => {
    if (t < tr) return hung(t, extra)
    const tau = Math.min(1, (t - tr) / d)
    const x = x0 * (1 - tau) ** 2
    const y = (y0 + extra) * (1 - tau * tau)
    const tb = t - tr - d
    let b = 0
    if (tb >= 0 && tb < 170) b = -hop * Math.sin((Math.PI * tb) / 170)
    else if (tb >= 170 && tb < 270) b = -0.3 * hop * Math.sin((Math.PI * (tb - 170)) / 100)
    return `translate(${x}px, ${y + b * u}px) rotate(${r0 * (1 - ez.out(Math.min(1, tau * 1.4)))}deg)`
  }
}

export const opening: Opening = { pictures: [kapital, launcher, ship, tower], build }
