import { useEffect, useRef, useState } from 'react'
import { NextOpening } from '../../../wailsjs/go/main/App'
import { readOr } from '../../lib/ipc'
import { reportError } from '../../lib/reportError'
import { reducedMotion } from '../../lib/smoothResize'
import { useIntroStore } from '../../stores/useIntroStore'
import { FULL_IDS, MINIMAL_IDS, isOpeningId, type OpeningId } from './openings/ids'

/**
 * The few seconds the launcher opens on: one of the openings in `openings/`,
 * a different one each start, over a cover that then fades into the launcher,
 * which has been loading under it (docs/adr/0016-opening-animations.md).
 *
 * Go picks the opening from a rotation kept in settings (`NextOpening`):
 * every minimal opening once, then one that fills the cover, so those play on
 * one start in eleven. Without a bridge the pick is random, with the same
 * odds. The opening's module and pictures load while the cover is up, and
 * `present` builds it under a veil and starts it once the page draws frames on
 * time again. It plays on every start and blocks clicks while it does; with
 * reduced motion, without the Web
 * Animations API (the tests), or if the opening fails to load or build, there
 * is none. However long an opening is, the cover has faded by the opening
 * duration token.
 *
 * Settings > Developer > Openings plays a chosen one again (`useIntroStore`):
 * a new cover over the page, which is as it was once the cover has faded.
 */
export function LaunchIntro() {
  const replay = useIntroStore((s) => s.replay)
  return <Cover key={replay?.n ?? 0} id={replay?.id} />
}

/** One cover: the opening `id`, or this start's from the rotation. */
function Cover({ id }: { id?: OpeningId }) {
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
    load(id)
      .then(({ opening, present }) => {
        if (live) return present(cover, opening, anims, () => setDone(true))
      })
      .catch((e: unknown) => {
        if (!live) return
        reportError('error', e)
        anims.splice(0).forEach((a) => a.cancel())
        setDone(true)
      })
    return () => {
      live = false
      anims.splice(0).forEach((a) => a.cancel())
      cover.replaceChildren()
    }
  }, [id])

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
 * The opening asked for, or this start's, its pictures decoded, and what
 * plays it: both in chunks of their own, so the entry bundle holds neither.
 */
async function load(asked?: OpeningId) {
  const picked =
    asked ??
    (await readOr(
      () =>
        // Go only reads the lists; a cast, not a copy, keeps the entry bundle in its budget.
        NextOpening(
          MINIMAL_IDS as readonly string[] as string[],
          FULL_IDS as readonly string[] as string[],
        ),
      '',
    ))
  const id: OpeningId = isOpeningId(picked) ? picked : randomOpening()
  const { OPENINGS, present } = await import('./openings')
  const { opening } = await OPENINGS[id]()
  // A picture that fails to decode shows as nothing; the rest still plays.
  await Promise.allSettled(opening.pictures.map(decode))
  return { opening, present }
}

function decode(src: string) {
  const img = new Image()
  img.src = src
  return img.decode()
}
