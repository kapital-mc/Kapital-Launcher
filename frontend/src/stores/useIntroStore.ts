import { create } from 'zustand'
import type { OpeningId } from '../components/shell/openings/ids'

/**
 * The launch cover's replays: Settings > Developer > Openings plays one again
 * over the open page, which is as it was once the cover has faded.
 */
interface IntroStore {
  /** The opening asked for, and a count that makes asking for the same one again a new replay. */
  replay: { id: OpeningId; n: number } | null
  play: (id: OpeningId) => void
}

export const useIntroStore = create<IntroStore>()((set) => ({
  replay: null,
  play: (id) => set((s) => ({ replay: { id, n: (s.replay?.n ?? 0) + 1 } })),
}))
