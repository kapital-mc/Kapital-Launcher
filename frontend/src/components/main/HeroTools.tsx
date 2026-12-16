import { lazy, Suspense, useRef, useState } from 'react'
import { Ellipsis, MapIcon, Pencil, SquareTerminal } from '../../lib/icons'
import { IconButton } from '../ui/IconButton'

const HeroToolsMenu = lazy(() =>
  import('./HeroToolsMenu').then((m) => ({ default: m.HeroToolsMenu })),
)

interface Props {
  /** The chapter's name, which names the group and each tool. */
  name: string
  onOpenSettings: () => void
  onOpenLogs: () => void
  onOpenMap: () => void
  /** Opens the chapter's saved contraptions; undefined where the chapter has none. */
  onOpenContraptions?: () => void
  /** Where the group sits: the hero's corner, or a compact panel's. */
  className: string
  /** Marks the group for the compact morph (lib/compactMorph). */
  morph: string
}

/**
 * A chapter's tools: its settings, its logs and its map. A wash behind them,
 * so they read on bright art too (#77). They are one group (issue 162): each
 * cell's hover fills it edge to edge, with no gap between cells, and only the
 * group's outer corners round. Where the pack has saved contraptions, the map
 * and the contraptions fold down under a ⋯ cell as a column of the same cells
 * on a darker wash, joined to it with no gap: the group's corner over the
 * column is square while it is open, and rounds again once it has folded away
 * (the author, 2026-11-25). The ⋯ cell and its column are HeroToolsMenu, loaded just after
 * the first paint; until then the cell is drawn the same, without its menu.
 */
export function HeroTools({
  name,
  onOpenSettings,
  onOpenLogs,
  onOpenMap,
  onOpenContraptions,
  className,
  morph,
}: Props) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  return (
    <div ref={wrap} data-morph={morph} className={className}>
      <div
        role="group"
        aria-label={`${name} tools`}
        className={`bg-sunken/55 ease-standard flex overflow-hidden rounded-md backdrop-blur-sm transition-[border-bottom-right-radius] motion-reduce:transition-none ${open ? 'duration-fast rounded-br-none' : 'duration-fast delay-(--duration-slow)'}`}
      >
        <IconButton grouped icon={Pencil} title={`${name} settings`} onClick={onOpenSettings} />
        <IconButton grouped icon={SquareTerminal} title={`Logs for ${name}`} onClick={onOpenLogs} />
        {onOpenContraptions ? (
          // shortcut: a click in the moment before the menu's chunk arrives opens nothing;
          // revisit if Base UI ever ships in the entry.
          <Suspense fallback={<IconButton grouped icon={Ellipsis} title={`More for ${name}`} />}>
            <HeroToolsMenu
              name={name}
              open={open}
              onOpenChange={setOpen}
              onOpenMap={onOpenMap}
              onOpenContraptions={onOpenContraptions}
              container={wrap}
            />
          </Suspense>
        ) : (
          <IconButton grouped icon={MapIcon} title={`Map of ${name}`} onClick={onOpenMap} />
        )}
      </div>
    </div>
  )
}
