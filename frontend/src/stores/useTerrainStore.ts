import type { DHDownloadProgress, DHSnapshotInfo } from '../types'
import { CancelDHSnapshot, DownloadDHSnapshot, GetDHSnapshot } from '../../wailsjs/go/main/App'
import { createDownloadStore } from './downloadStore'

/** Go's event name for a terrain download's progress (services.EventDHDownload). */
export const EVENT_DH_DOWNLOAD = 'dh:download'

/**
 * The server's Distant Horizons terrain per chapter (issue 136): what is published and what the
 * instance holds, read when the chapter's Server settings open, and the progress of a download
 * the player started, heard by the sidebar's Downloads for the app's lifetime.
 */
export const useTerrainStore = createDownloadStore<DHSnapshotInfo, DHDownloadProgress>({
  event: EVENT_DH_DOWNLOAD,
  read: GetDHSnapshot,
  download: DownloadDHSnapshot,
  cancel: CancelDHSnapshot,
})
