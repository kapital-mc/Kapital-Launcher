/**
 * The ids of every opening the launch cover can play, the list Go's shuffle
 * bag draws from. An id is never reused for a different opening. Kept apart
 * from the loaders (`openings/index.ts`), so the entry bundle holds only this.
 */
export const OPENING_IDS = [
  'current',
  'buildsite',
  'airship',
  'maglev',
  'rocket',
  'paste',
  'scaffold',
  'schematic',
  'sea',
  'outpost',
  'horizons',
  'ravana',
  'loop',
  'castle',
] as const

export type OpeningId = (typeof OPENING_IDS)[number]

export const isOpeningId = (id: string): id is OpeningId =>
  (OPENING_IDS as readonly string[]).includes(id)
