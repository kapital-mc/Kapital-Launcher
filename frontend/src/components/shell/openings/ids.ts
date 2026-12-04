/**
 * The ids of every opening the launch cover can play, the lists Go's rotation
 * draws from. An id is never reused for a different opening. Kept apart from
 * the loaders (`openings/index.ts`), so the entry bundle holds only this.
 */

/** Openings around the wordmark alone. */
export const MINIMAL_IDS = [
  'current',
  'buildsite',
  'airship',
  'maglev',
  'paste',
  'scaffold',
  'schematic',
  'outpost',
  'horizons',
  'moth',
  'carball',
  'drift',
] as const

/**
 * Openings that fill the cover. One plays for every round of the minimal ones,
 * so on a tenth of starts at most while there are nine minimal ones or more
 * (the author, 2026-11-29).
 */
export const FULL_IDS = [
  'rocket',
  'sea',
  'ravana',
  'loop',
  'castle',
  'airport',
  'fumble',
  'erak',
  'fungus',
  'tuff',
  'ironlung',
  'nrg',
] as const

export const OPENING_IDS = [...MINIMAL_IDS, ...FULL_IDS] as const

export type OpeningId = (typeof OPENING_IDS)[number]

export const isOpeningId = (id: string): id is OpeningId =>
  (OPENING_IDS as readonly string[]).includes(id)
