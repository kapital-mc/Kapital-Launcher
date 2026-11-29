import { useEffect, useState } from 'react'
import { downloadRows } from '../../lib/downloads'
import type { DownloadRow } from '../../lib/downloads'
import { Check, X } from '../../lib/icons'
import { errMsg } from '../../lib/ipc'
import { useChapterStore } from '../../stores/useChapterStore'
import { useEngineStore } from '../../stores/useEngineStore'
import { useTailscaleStore } from '../../stores/useTailscaleStore'
import { useTerrainStore } from '../../stores/useTerrainStore'
import { useUpdateStore } from '../../stores/useUpdateStore'
import { useWorldStore } from '../../stores/useWorldStore'
import { Fold } from '../ui/Fold'
import { Grow } from '../ui/Grow'
import { Icon } from '../ui/Icon'
import { IconButton } from '../ui/IconButton'
import { Spinner } from '../ui/Spinner'
import { ProgressBar } from '../ui/ProgressBar'
import { Smooth } from '../ui/Smooth'

/**
 * What the launcher is downloading, above the account tile: its own update,
 * Prism, Tailscale's installer and a chapter's terrain or world, each with its bar and step. It shows only
 * while something downloads, so a popup or a settings card can be closed and
 * the download still be followed. The sidebar is always on screen, so it also
 * holds the terrain, world and Tailscale listeners for the app's lifetime (Prism's is
 * App's).
 *
 * Compact, it keeps each bar and its percentage with a spinner beside it; the
 * heading, the names, the steps and Cancel fold away with the rest of the
 * sidebar's text. A second world or terrain download waits behind the first
 * as Queued; compact, every running row shows the same spinner. A finished
 * terrain or world stays as Done, with a tick in place of the spinner, until
 * its tick is pressed. The numbers
 * are drawn with even-width digits, so a count going up never moves the words
 * after it.
 */
export function Downloads({ compact = false }: { compact?: boolean }) {
  const launcher = useUpdateStore((s) => s.progress)
  const prism = useEngineStore((s) => s.install)
  const prismUpdate = useEngineStore((s) => s.engine?.found === true)
  const tailscale = useTailscaleStore((s) => s.install)
  const terrain = useTerrainStore((s) => s.progress)
  const chapters = useChapterStore((s) => s.manifest.chapters)
  const listenTerrain = useTerrainStore((s) => s.listen)
  const listenTailscale = useTailscaleStore((s) => s.listen)
  const worlds = useWorldStore((s) => s.progress)
  const listenWorlds = useWorldStore((s) => s.listen)
  useEffect(() => listenTerrain(), [listenTerrain])
  useEffect(() => listenWorlds(), [listenWorlds])
  useEffect(() => listenTailscale(), [listenTailscale])

  const name = (id: string) => chapters.find((c) => c.id === id)?.name ?? id
  const rows = downloadRows(launcher, prism, prismUpdate, tailscale, terrain, name, worlds)
  // The section opens and closes as the first download starts and the last ends, with its gap
  // to the account tile under it: the tile's own 16px to the sidebar's sides.
  return (
    <Grow inner="pb-4">
      {rows.length > 0 && (
        <Smooth
          role="region"
          aria-label="Downloads"
          className="bg-raised border-line rounded-lg border p-3"
          inner="flex flex-col"
        >
          <Fold open={!compact} axis="y">
            <span className="text-fg-faint text-2xs tracking-eyebrow block pb-3 font-mono whitespace-nowrap uppercase">
              Downloads
            </span>
          </Fold>
          {rows.map((r, i) => (
            <Row key={r.key} row={r} compact={compact} first={i === 0} />
          ))}
        </Smooth>
      )}
    </Grow>
  )
}

/** One download: its name and share over the bar, and its step and Cancel under it. */
function Row({ row, compact, first }: { row: DownloadRow; compact: boolean; first: boolean }) {
  const [error, setError] = useState<string | null>(null)
  const cancel = row.cancel
  const dismiss = row.dismiss
  const onDismiss = () => {
    if (dismiss?.kind === 'world') useWorldStore.getState().dismiss(dismiss.chapterId)
    else if (dismiss) useTerrainStore.getState().dismiss(dismiss.chapterId)
  }
  const onCancel = async () => {
    if (!cancel) return
    setError(null)
    try {
      if (cancel.kind === 'launcher') await useUpdateStore.getState().cancelDownload()
      else if (cancel.kind === 'prism') await useEngineStore.getState().cancelInstall()
      else if (cancel.kind === 'tailscale') await useTailscaleStore.getState().cancelInstall()
      else if (cancel.kind === 'world') await useWorldStore.getState().cancel(cancel.chapterId)
      else await useTerrainStore.getState().cancel(cancel.chapterId)
    } catch (e) {
      setError(errMsg(e))
    }
  }
  return (
    <div className={`group/row flex flex-col ${first ? '' : 'pt-3'}`}>
      {/* Nothing here changes its layout at once on compacting. The title's fold keeps its share
          of the row while its text folds away at the left, and a space after the percentage grows
          into an equal share on the folds' curve, so the percentage glides to the centre. The gap
          after the title is inside its fold and goes with it. */}
      <div className="text-2xs flex items-center pb-1.5 whitespace-nowrap">
        <Fold open={!compact} axis="x" className="min-w-0 grow">
          <span className="text-fg block truncate pr-2 font-medium">{row.title}</span>
        </Fold>
        <span className="text-fg-muted flex shrink-0 items-center font-mono tabular-nums">
          {/* The space after the spinner is inside the fold, so it goes with it. */}
          <Fold open={compact} axis="x">
            <span className="flex pr-1">
              {dismiss ? <Icon icon={Check} size="2xs" /> : <Spinner size="2xs" />}
            </span>
          </Fold>
          {Math.floor(row.value * 100)}%
        </span>
        <span
          aria-hidden
          className={`duration-slow ease-glide transition-[flex-grow] motion-reduce:transition-none ${
            compact ? 'grow' : 'grow-0'
          }`}
        />
      </div>
      <ProgressBar value={row.value} label={row.title} />
      <Fold open={!compact} axis="y">
        <span className="text-2xs relative mt-1.5 block">
          <span
            className={`text-fg-faint fade-end block overflow-hidden whitespace-nowrap tabular-nums ${
              cancel ? 'group-focus-within/row:fade-end-clear group-hover/row:fade-end-clear' : ''
            }`}
            title={row.line}
          >
            {row.line}
          </span>
          {/* Cancel shows while the row is hovered, or on keyboard focus, over the line's
              faded end. */}
          {dismiss && (
            <span className="absolute top-1/2 -right-1 flex -translate-y-1/2">
              <IconButton
                icon={Check}
                size="2xs"
                title={`Dismiss ${row.title}`}
                onClick={onDismiss}
              />
            </span>
          )}
          {cancel && (
            <span className="duration-fast ease-standard absolute top-1/2 -right-1 flex -translate-y-1/2 opacity-0 transition-opacity group-hover/row:opacity-100 focus-within:opacity-100 motion-reduce:transition-none">
              <IconButton
                icon={X}
                size="2xs"
                title={`Cancel ${row.title}`}
                onClick={() => void onCancel()}
              />
            </span>
          )}
        </span>
        {error && <span className="text-danger text-2xs block pt-1">{error}</span>}
      </Fold>
    </div>
  )
}
