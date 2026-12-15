import { describe, expect, it } from 'vitest'
import { LAYOUT } from '../../../styles/tokens'
import { OPENINGS } from '.'
import { FULL_IDS, MINIMAL_IDS, OPENING_IDS, isOpeningId } from './ids'
import { makeStage, steady, track, type Motion } from './stage'

const motion: Motion = {
  fast: 140,
  reveal: 200,
  page: 320,
  grace: 300,
  slow: 420,
  cap: 3000,
  ease: {
    standard: 'ease',
    out: 'ease-out',
    glide: 'ease-in-out',
    travel: 'ease',
    leave: 'ease-in',
    fall: 'ease-in',
  },
}

/** What an opening may animate: transform and opacity, and the two stroke values the outline draws with. */
const ALLOWED = new Set([
  'transform',
  'opacity',
  'offset',
  'easing',
  'strokeDashoffset',
  'strokeWidth',
])

/** The most animated parts of one opening that may each span the whole cover. */
const COVER_LAYERS = 12

/** Builds the opening on a 1280 by 800 cover and returns what it played and when it ends. */
async function run(id: keyof typeof OPENINGS) {
  const cover = document.createElement('div')
  Object.defineProperty(cover, 'clientWidth', { value: 1280 })
  Object.defineProperty(cover, 'clientHeight', { value: 800 })
  const played: { el: Element; frames: Keyframe[]; opts: KeyframeAnimationOptions }[] = []
  const { opening } = await OPENINGS[id]()
  const end = opening.build(
    makeStage(
      cover,
      LAYOUT.wordmark,
      (el, frames, opts) => played.push({ el, frames, opts }),
      motion,
    ),
  )
  return { cover, played, end, opening }
}

describe('openings', () => {
  it.each(OPENING_IDS)('%s builds and animates only transform and opacity', async (id) => {
    const { cover, played, end, opening } = await run(id)
    expect(Number.isFinite(end) && end > 0).toBe(true)
    expect(played.length).toBeGreaterThan(0)
    expect(opening.pictures.length).toBeGreaterThan(0)
    for (const { el, frames, opts } of played) {
      expect(cover.contains(el)).toBe(true)
      for (const f of frames)
        for (const key of Object.keys(f)) expect(ALLOWED, `${id}: ${key}`).toContain(key)
      expect(Number.isFinite(Number(opts.duration ?? 0))).toBe(true)
    }
  })

  // WebKit gives every animated element a backing store the size of its box:
  // a cover-sized one per moving piece filled a 4 GB Mac GPU (Fumble, Erak).
  it.each(OPENING_IDS)('%s gives few animated parts a cover-sized box', async (id) => {
    const { played } = await run(id)
    const big = (e: Element) =>
      (e instanceof HTMLElement && e.style.width === '1280px' && e.style.height === '800px') ||
      (e instanceof SVGSVGElement &&
        e.getAttribute('width') === '1280' &&
        e.getAttribute('height') === '800')
    const animated = new Set(played.map((p) => p.el))
    const covers = [...animated].filter(
      (el) => big(el) || [...el.children].some((c) => !animated.has(c) && big(c)),
    )
    expect(covers.length, id).toBeLessThanOrEqual(COVER_LAYERS)
  })

  it('names its openings by id', () => {
    expect(OPENING_IDS).toHaveLength(23)
    expect(new Set(OPENING_IDS).size).toBe(OPENING_IDS.length)
    expect(isOpeningId('castle')).toBe(true)
    expect(isOpeningId('moth-90')).toBe(false)
    expect(isOpeningId('toString')).toBe(false)
  })

  // Go bags one that fills the cover with every round of the minimal ones.
  it('plays one that fills the cover on a tenth of starts at most', () => {
    expect(FULL_IDS.length).toBeGreaterThan(0)
    expect(1 / (MINIMAL_IDS.length + 1)).toBeLessThanOrEqual(0.1)
  })

  it('ends a tracked animation on its state at the full duration', () => {
    const cover = document.createElement('div')
    let last: Keyframe | undefined
    const s = makeStage(cover, LAYOUT.wordmark, (_el, frames) => (last = frames.at(-1)), motion)
    track(s, cover, 430, (t) => ({ opacity: (430 - t) / 430 }))
    expect(last).toMatchObject({ offset: 1, opacity: 0 })
  })

  it('starts once four frames in a row come on time', async () => {
    const times = [0, 90, 180, 196, 212, 228, 244, 260]
    let n = 0
    await steady((cb) => (cb(times[n++] ?? 9999), 0))
    expect(n).toBe(7)
  })

  it('starts by half a second when frames never settle', async () => {
    let n = 0
    await steady((cb) => (cb(n++ * 60), 0))
    expect(n).toBe(10)
  })
})
