import type { WorldDownloadProgress, WorldInfo } from '../types'
import { CancelWorld, DownloadWorld, GetWorld } from '../../wailsjs/go/main/App'
import { createDownloadStore } from './downloadStore'

/** Go's event name for a world download's progress (services.EventWorldDownload). */
export const EVENT_WORLD_DOWNLOAD = 'world:download'

/**
 * A chapter's downloadable world (issue 387): what the manifest publishes and what the
 * instance's saves hold, read when the chapter's Server settings open, and the progress of a
 * download the player started, heard by the sidebar's Downloads for the app's lifetime.
 */
export const useWorldStore = createDownloadStore<WorldInfo, WorldDownloadProgress>({
  event: EVENT_WORLD_DOWNLOAD,
  read: GetWorld,
  download: DownloadWorld,
  cancel: CancelWorld,
})
