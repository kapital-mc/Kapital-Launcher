import { useEffect, useRef, useState } from 'react'
import { NextOpening } from '../../../wailsjs/go/main/App'
import { readOr } from '../../lib/ipc'
import { reportError } from '../../lib/reportError'
import { reducedMotion } from '../../lib/smoothResize'
import { LAYOUT } from '../../styles/tokens'
import { FULL_IDS, MINIMAL_IDS, isOpeningId, type OpeningId } from './openings/ids'
import type { Stage } from './openings/stage'

/**
 * The few seconds the launcher opens on: one of the openings in `openings/`,
 * a different one each start, over a cover that then fades into the launcher,
 * which has been loading under it (docs/adr/0016-opening-animations.md).
 *
 * Go picks the opening from a rotation kept in settings (`NextOpening`):
 * every minimal opening once, then one that fills the cover, so those play on
 * a tenth of starts at most. Without a bridge the pick is random, with the
 * same odds. The opening's module and pictures load while the cover is up,
 * and only then does it start, so the first frame is whole. It plays on every
 * start and blocks clicks while it does; with reduced motion, without the Web
 * Animations API (the tests), or if the opening fails to load or build, there
 * is none. However long an opening is, the cover has faded by the opening
 * duration token.
 */
export function LaunchIntro() {
  const root = useRef<HTMLDivElement>(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    const cover = root.current
    if (!cover || reducedMotion() || typeof cover.animate !== 'function') {
      setDone(true)
      return
    }
    let live = true
    const anims: Animation[] = []
    const play = (el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions) => {
      anims.push(el.animate(frames, { fill: 'both', ...opts }))
    }
    load()
      .then(({ build, makeStage, readMotion }) => {
        if (!live) return
        const motion = readMotion()
        const end = build(makeStage(cover, LAYOUT.wordmark, play, motion))
        const fade = cover.animate(
          [
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 0, transform: 'scale(1.04)' },
          ],
          {
            duration: motion.grace,
            delay: Math.min(end, motion.cap - motion.grace),
            easing: motion.ease.standard,
            fill: 'forwards',
          },
        )
        fade.onfinish = () => setDone(true)
        anims.push(fade)
      })
      .catch((e: unknown) => {
        if (!live) return
        reportError('error', e)
        anims.forEach((a) => a.cancel())
        setDone(true)
      })
    return () => {
      live = false
      anims.forEach((a) => a.cancel())
      cover.replaceChildren()
    }
  }, [])

  if (done) return null
  // The openings are drawn for the dark canvas, so the cover is dark in either theme.
  return (
    <div
      ref={root}
      aria-hidden
      data-theme="dark"
      data-testid="launch-intro"
      className="bg-canvas fixed inset-0 z-50 overflow-hidden"
    />
  )
}

/** A pick with the rotation's odds: one that fills the cover once in a round of the minimal ones. */
function randomOpening(): OpeningId {
  const list: readonly OpeningId[] =
    Math.random() * (MINIMAL_IDS.length + 1) < 1 ? FULL_IDS : MINIMAL_IDS
  return list[Math.floor(Math.random() * list.length)] ?? 'current'
}

/**
 * This start's opening, its pictures decoded, and the stage it is built on:
 * both in chunks of their own, so the entry bundle holds neither.
 */
async function load() {
  const picked = await readOr(() => NextOpening([...MINIMAL_IDS], [...FULL_IDS]), '')
  const id: OpeningId = isOpeningId(picked) ? picked : randomOpening()
  const { OPENINGS, makeStage, readMotion } = await import('./openings')
  const { opening } = await OPENINGS[id]()
  // A picture that fails to decode shows as nothing; the rest still plays.
  await Promise.allSettled(opening.pictures.map(decode))
  return { build: (s: Stage) => opening.build(s), makeStage, readMotion }
}

function decode(src: string) {
  const img = new Image()
  img.src = src
  return img.decode()
}
