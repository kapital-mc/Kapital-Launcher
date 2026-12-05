import { part, pick, type Rand, type Stage } from './stage'

/** One puff, in wordmark units and ms: where it starts, how far it drifts, how opaque it gets and its layer in the wordmark box. */
export interface Puff {
  x: number
  y: number
  size: number
  born: number
  life: number
  dx: number
  dy: number
  peak: number
  z: number
}

/** Dust or smoke in the given colours, rising and spreading; `gone` is when the last of it has. */
export function dust(s: Stage, rand: Rand, colours: readonly string[]) {
  const u = s.u
  let gone = 0
  const puff = (p: Puff) => {
    const e = part(
      s.box,
      [
        Math.round((p.x - p.size / 2) * u),
        Math.round((p.y - p.size / 2) * u),
        Math.round(p.size * u),
        Math.round(p.size * u),
      ],
      { bg: pick(rand, colours), z: p.z, opacity: 0 },
    )
    s.play(
      e,
      [
        { opacity: 0, transform: 'scale(.35)' },
        {
          opacity: p.peak,
          transform: `translate(${p.dx * 0.35 * u}px, ${p.dy * 0.35 * u}px) scale(1)`,
          offset: 0.25,
        },
        {
          opacity: p.peak * 0.8,
          transform: `translate(${p.dx * 0.7 * u}px, ${p.dy * 0.7 * u}px) scale(1.3)`,
          offset: 0.6,
        },
        { opacity: 0, transform: `translate(${p.dx * u}px, ${p.dy * u}px) scale(1.55)` },
      ],
      { duration: p.life, delay: p.born, easing: s.motion.ease.out, fill: 'both' },
    )
    gone = Math.max(gone, p.born + p.life)
  }
  return { puff, gone: () => gone }
}
