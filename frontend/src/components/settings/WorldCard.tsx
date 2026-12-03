import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { Chapter, WorldDownloadProgress, WorldInfo } from '../../types'
import { errMsg } from '../../lib/ipc'
import { Download, Trash2, X } from '../../lib/icons'
import { formatBytes } from '../../lib/bytes'
import { fillOf, isDownloading } from '../../lib/terrain'
import { worldStepLabel } from '../../lib/world'
import { isActive, selectGame, useGameStore } from '../../stores/useGameStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useWorldStore } from '../../stores/useWorldStore'
import { Button } from '../ui/Button'
import { DeleteConfirm } from './DeleteConfirm'
import { Icon } from '../ui/Icon'
import { ProgressBar } from '../ui/ProgressBar'
import { Grow } from '../ui/Grow'
import { ErrorLine, Hint } from '../ui/Notes'
import { SettingsCard } from '../ui/SettingsLayout'

interface Props {
  chapter: Chapter
}

/**
 * The chapter's world as a download into the instance's saves (issue 387), under World data in
 * the chapter's Server settings. The size is the manifest's, so the card reads nothing remote
 * when it opens. A save of the same name is replaced only after the player confirms, and Go keeps
 * it as a backup folder beside the new one. While it runs, the bar follows world:download (heard
 * from the sidebar's Downloads) and Cancel keeps what was downloaded for the next try. Go refuses
 * while the game runs, and says why. A save already there can be deleted from here, after the
 * same popup the storage section asks for a world, through the same delete.
 */
export function WorldCard({ chapter }: Props) {
  const info = useWorldStore((s) => s.byChapter[chapter.id])
  const progress = useWorldStore((s) => s.progress[chapter.id])
  const readError = useWorldStore((s) => s.readError[chapter.id])
  const unavailable = useWorldStore((s) => s.unavailable)
  const load = useWorldStore((s) => s.load)
  const forgetCancel = useWorldStore((s) => s.forgetCancel)
  const playing = useGameStore((s) => isActive(selectGame(chapter.id)(s)?.phase))
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const saveBytes = useStorageStore(
    (s) =>
      s.byChapter[chapter.id]?.items.find((i) => i.kind === 'saves' && i.name === info?.saveName)
        ?.bytes,
  )
  const downloading = isDownloading(info, progress)

  useEffect(() => {
    void load(chapter.id)
  }, [chapter.id, load, playing])
  // A cancel is said until the settings close.
  useEffect(() => () => forgetCancel(chapter.id), [chapter.id, forgetCancel])

  const start = async (replace: boolean) => {
    setConfirming(false)
    setError(null)
    try {
      await useWorldStore.getState().download(chapter.id, replace)
    } catch (e) {
      setError(errMsg(e))
    } finally {
      // The save, the backup or the unfinished zip changed what Storage measures.
      void useStorageStore.getState().load(chapter.id)
    }
  }
  const cancel = async () => {
    try {
      await useWorldStore.getState().cancel(chapter.id)
    } catch (e) {
      setError(errMsg(e))
    }
  }
  const remove = async () => {
    setDeleting(false)
    setError(null)
    try {
      await useStorageStore.getState().clear(chapter.id, 'saves', info?.saveName ?? chapter.name)
      useWorldStore.getState().dismiss(chapter.id)
      await load(chapter.id)
    } catch (e) {
      setError(errMsg(e))
    }
  }
  const onDownload = () => {
    if (info?.exists) setConfirming(true)
    else void start(false)
  }

  const ready = !unavailable && !!info?.available && !playing
  const cancelled = !confirming && progress?.phase === 'cancelled'
  const held = info && !info.available && !info.downloading ? info.reason : ''
  const size = chapter.pack.world?.bytes ?? info?.sizeBytes ?? 0
  return (
    <SettingsCard>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-fg flex items-center gap-2 text-sm font-medium">
              {`${chapter.name} world`}
              {unavailable && (
                <span className="border-line text-fg-muted rounded-pill text-2xs border px-2 font-normal">
                  Not available here
                </span>
              )}
            </span>
            <span className="text-fg-muted text-xs">
              {formatBytes(size)}
              {!cancelled &&
                info &&
                info.partialBytes > 0 &&
                ` · ${formatBytes(info.partialBytes)} already downloaded`}
            </span>
            {held && <Hint>{held}</Hint>}
          </div>
          {downloading ? (
            <Button onClick={() => void cancel()}>
              <Icon icon={X} size="sm" />
              <span>Cancel</span>
            </Button>
          ) : (
            <div className="flex gap-2">
              {info?.exists && (
                <Button onClick={() => setDeleting(true)} disabled={playing}>
                  <Icon icon={Trash2} size="sm" />
                  <span>Delete</span>
                </Button>
              )}
              <Button onClick={onDownload} disabled={!ready || confirming}>
                <Icon icon={Download} size="sm" />
                <span>{info && info.partialBytes > 0 ? 'Continue' : 'Download'}</span>
              </Button>
            </div>
          )}
        </div>
        <Grow className="-mt-3" inner="pt-3">
          {confirming && info && (
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <Hint>{`Saves has a ${info.saveName} world.`}</Hint>
              <div className="flex gap-2">
                <Button onClick={() => void start(true)}>Replace</Button>
                <Button variant="quiet" onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </Grow>
        <Grow className="-mt-3" inner="pt-3">
          {downloading && progress && <Progress progress={progress} />}
        </Grow>
        <Grow className="-mt-3" inner="pt-3">
          {!confirming && outcome(info, downloading ? undefined : progress, error ?? readError)}
        </Grow>
      </div>
      {deleting && info && (
        <DeleteConfirm
          facts={
            saveBytes === undefined
              ? `${info.saveName} world`
              : `${info.saveName} world · ${formatBytes(saveBytes)}`
          }
          onConfirm={() => void remove()}
          onCancel={() => setDeleting(false)}
          skippable={false}
        />
      )}
    </SettingsCard>
  )
}

/** The bar and the step it is on. */
function Progress({ progress }: { progress: WorldDownloadProgress }) {
  const value = fillOf(progress)
  const percent = Math.floor(value * 100)
  const counted = progress.phase === 'downloading' || progress.phase === 'unpacking'
  const label = counted
    ? `${worldStepLabel(progress.phase)} · ${formatBytes(progress.received)} of ${formatBytes(progress.total)}`
    : worldStepLabel(progress.phase)
  return (
    <div className="flex flex-col gap-1.5">
      <ProgressBar value={value} label="World download" />
      <span className="text-fg-muted text-xs tabular-nums">{`${label} · ${percent}%`}</span>
    </div>
  )
}

/** How the last download ended; null when there is nothing to say. Why Download is held sits under the title. */
function outcome(
  info: WorldInfo | undefined,
  progress: WorldDownloadProgress | undefined,
  error: string | null | undefined,
): ReactNode {
  const failed = progress?.phase === 'failed' ? progress.error : undefined
  if (error || failed) return <ErrorLine>{error ?? failed}</ErrorLine>
  if (progress?.phase === 'done') return <Hint>The world is in Saves.</Hint>
  if (progress?.phase === 'cancelled') {
    const kept = info?.partialBytes ?? 0
    return <Hint>{kept > 0 ? `Cancelled. ${formatBytes(kept)} downloaded.` : 'Cancelled.'}</Hint>
  }
  return null
}
