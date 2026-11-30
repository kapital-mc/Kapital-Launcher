import { create } from 'zustand'
import { errMsg, hasWailsBridge } from '../lib/ipc'
import { isSettled } from '../lib/terrain'
import { EventsOff, EventsOn } from '../../wailsjs/runtime/runtime'

/** What Go answers about a chapter's download: enough to start the bar where it stopped. */
interface DownloadInfo {
  sizeBytes: number
  partialBytes: number
  downloading: boolean
}

/** One progress event of a chapter's download. */
interface ChapterProgress {
  chapterId: string
  phase: string
  received: number
  total: number
  error?: string
}

/** Go's three bound methods for one kind of chapter download, and its event. */
interface DownloadBridge {
  event: string
  read: (chapterId: string) => Promise<unknown>
  download: (chapterId: string, replace: boolean) => Promise<unknown>
  cancel: (chapterId: string) => Promise<unknown>
}

export interface DownloadStore<I, P> {
  /** The last answer per chapter, absent before the first read. */
  byChapter: Record<string, I | undefined>
  /** The latest progress per chapter, absent before a download. */
  progress: Record<string, P | undefined>
  /** True when there is no Wails bridge, so nothing can be read. */
  unavailable: boolean
  /** Go's refusal of the last read, per chapter. */
  readError: Record<string, string | undefined>
  /** Per chapter, whether the player cancelled the download that is running. */
  cancelling: Record<string, boolean | undefined>
  /** Reads the chapter's answer; a refusal is kept in readError, never thrown. */
  load: (chapterId: string) => Promise<void>
  /** Downloads for the chapter; rejects with Go's reason, except when the player cancelled. */
  download: (chapterId: string, replace: boolean) => Promise<void>
  cancel: (chapterId: string) => Promise<void>
  /** Drops a cancelled download's progress, so its line is not said again. */
  forgetCancel: (chapterId: string) => void
  /** Drops a finished download's progress, which takes its row out of the sidebar. */
  dismiss: (chapterId: string) => void
  /** Subscribes to the download's event, returning the unsubscribe. */
  listen: () => () => void
  receive: (p: P) => void
}

/**
 * A store for one kind of chapter download that Go runs, the terrain (issue 136) or a world
 * (issue 387). Go owns the download and the files; the promise settles its outcome and the
 * events fill in the bar while it runs.
 */
export function createDownloadStore<I extends DownloadInfo, P extends ChapterProgress>(
  bridge: DownloadBridge,
) {
  return create<DownloadStore<I, P>>((set, get) => ({
    byChapter: {},
    progress: {},
    unavailable: false,
    readError: {},
    cancelling: {},

    load: async (chapterId) => {
      if (!hasWailsBridge()) {
        set({ unavailable: true })
        return
      }
      try {
        const info = (await bridge.read(chapterId)) as I
        set((s) => ({
          unavailable: false,
          byChapter: { ...s.byChapter, [chapterId]: info },
          readError: { ...s.readError, [chapterId]: undefined },
        }))
      } catch (e) {
        set((s) => ({ readError: { ...s.readError, [chapterId]: errMsg(e) } }))
      }
    },

    download: async (chapterId, replace) => {
      const info = get().byChapter[chapterId]
      // Go refuses a second start, and settling on that refusal would drop the running one's events.
      if (info?.downloading) return
      const start = {
        chapterId,
        phase: 'checking',
        received: info?.partialBytes ?? 0,
        total: info?.sizeBytes ?? 0,
      } as P
      set((s) => ({
        progress: { ...s.progress, [chapterId]: start },
        cancelling: { ...s.cancelling, [chapterId]: false },
      }))
      try {
        const after = (await bridge.download(chapterId, replace)) as I
        set((s) => ({
          byChapter: { ...s.byChapter, [chapterId]: after },
          progress: { ...s.progress, [chapterId]: { ...start, phase: 'done', received: 0 } },
        }))
      } catch (e) {
        // Go answers a cancelled download with an error too; the player asked for that one.
        const cancelled = get().cancelling[chapterId] === true
        set((s) => ({
          progress: {
            ...s.progress,
            [chapterId]: cancelled
              ? { ...start, phase: 'cancelled', received: 0 }
              : { ...start, phase: 'failed', received: 0, error: errMsg(e) },
          },
          cancelling: { ...s.cancelling, [chapterId]: false },
        }))
        void get().load(chapterId)
        if (!cancelled) throw e
      }
    },

    cancel: async (chapterId) => {
      set((s) => ({ cancelling: { ...s.cancelling, [chapterId]: true } }))
      try {
        await bridge.cancel(chapterId)
      } catch (e) {
        set((s) => ({ cancelling: { ...s.cancelling, [chapterId]: false } }))
        throw e
      }
    },

    forgetCancel: (chapterId) => {
      if (get().progress[chapterId]?.phase !== 'cancelled') return
      set((s) => ({ progress: { ...s.progress, [chapterId]: undefined } }))
    },

    dismiss: (chapterId) => {
      if (get().progress[chapterId]?.phase !== 'done') return
      set((s) => ({ progress: { ...s.progress, [chapterId]: undefined } }))
    },

    listen: () => {
      if (!hasWailsBridge()) return () => undefined
      EventsOn(bridge.event, (p: P) => get().receive(p))
      return () => EventsOff(bridge.event)
    },

    // An event names its chapter, and a late one never reopens a settled download: only a new
    // start's first event does. Go's own done, cancelled or failed settles a running download
    // too, so a page that lost the promise (reloaded while Go downloaded) still hears the end.
    receive: (p) => {
      if (!p?.chapterId || !p.phase) return
      const current = get().progress[p.chapterId]
      const starts = p.phase === 'checking' || p.phase === 'queued'
      if (current && isSettled(current.phase) && !starts) return
      set((s) => ({ progress: { ...s.progress, [p.chapterId]: p } }))
      if (isSettled(p.phase)) void get().load(p.chapterId)
    },
  }))
}
