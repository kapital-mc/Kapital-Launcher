import type { ReactNode } from 'react'
import { FULL_IDS, MINIMAL_IDS, type OpeningId } from '../shell/openings/ids'
import { useIntroStore } from '../../stores/useIntroStore'
import { TextLink } from '../ui/TextLink'

const NAMES: Record<OpeningId, string> = {
  current: 'Current',
  buildsite: 'Build site',
  airship: 'Airship',
  maglev: 'Maglev',
  paste: 'Paste',
  scaffold: 'Scaffold',
  schematic: 'Schematic',
  outpost: 'Pioneers camp',
  horizons: 'Distant Horizons',
  moth: 'M.O.T.H-90',
  carball: 'Car Ball',
  drift: 'Drift',
  rocket: 'Rocket',
  sea: 'Sea',
  ravana: 'Ravana Ruins',
  loop: 'The Loop',
  castle: 'Bellum Castle',
  airport: 'Citadel Airport',
  fumble: 'Fumble',
  erak: 'Erak raid',
  fungus: 'FUN GUS airport',
  tuff: 'Tuff Tank',
  ironlung: 'Iron Lung 2',
}

/**
 * The openings, in the Developer section: one link each, which plays it over
 * the settings page (ADR-16). Loaded when its heading is opened, to stay out
 * of the entry bundle.
 */
export function OpeningsSection() {
  const play = useIntroStore((s) => s.play)
  const group = (name: string, ids: readonly OpeningId[]) => (
    <div role="group" aria-label={`${name} openings`} className="flex flex-col gap-1.5">
      <span className="text-fg-muted text-xs font-medium">{name}</span>
      <Links>
        {ids.map((id) => (
          <TextLink key={id} onClick={() => play(id)}>
            {NAMES[id]}
          </TextLink>
        ))}
      </Links>
    </div>
  )
  return (
    <div className="flex flex-col gap-3">
      {group('Minimal', MINIMAL_IDS)}
      {group('Full', FULL_IDS)}
    </div>
  )
}

function Links({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-x-4 gap-y-1">{children}</div>
}
