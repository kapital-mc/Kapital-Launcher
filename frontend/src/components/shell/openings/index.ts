import type { OpeningId } from './ids'
import type { Opening } from './stage'

export { present } from './stage'

/** Each opening's loader: its own chunk, loaded only when it is the one that plays. */
export const OPENINGS = {
  current: () => import('./current'),
  buildsite: () => import('./buildsite'),
  airship: () => import('./airship'),
  maglev: () => import('./maglev'),
  rocket: () => import('./rocket'),
  paste: () => import('./paste'),
  scaffold: () => import('./scaffold'),
  schematic: () => import('./schematic'),
  sea: () => import('./sea'),
  outpost: () => import('./outpost'),
  horizons: () => import('./horizons'),
  ravana: () => import('./ravana'),
  loop: () => import('./loop'),
  castle: () => import('./castle'),
  moth: () => import('./moth'),
  airport: () => import('./airport'),
  carball: () => import('./carball'),
  drift: () => import('./drift'),
  fumble: () => import('./fumble'),
  nrg: () => import('./nrg'),
  erak: () => import('./erak'),
  tuff: () => import('./tuff'),
  fungus: () => import('./fungus'),
  ironlung: () => import('./ironlung'),
} satisfies Record<OpeningId, () => Promise<{ opening: Opening }>>
