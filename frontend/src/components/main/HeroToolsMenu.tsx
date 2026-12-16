import type { RefObject } from 'react'
import { Menu } from '@base-ui/react/menu'
import { Ellipsis, MapIcon, Plane } from '../../lib/icons'
import { IconButton } from '../ui/IconButton'

interface Props {
  name: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenMap: () => void
  onOpenContraptions: () => void
  /** The tools' corner, which the column is drawn into. */
  container: RefObject<HTMLDivElement | null>
}

/**
 * The chapter tools' ⋯ cell and the column it unrolls (HeroTools). Base UI's menu
 * (AllesSandro's widget rule, issue 464): its focus, keys, dismissal and ARIA are the
 * library's, its look and unroll are ours. A chunk of its own: Base UI is larger than what the
 * first paint's budget has left (scripts/check-bundle-size.mjs).
 */
export function HeroToolsMenu({
  name,
  open,
  onOpenChange,
  onOpenMap,
  onOpenContraptions,
  container,
}: Props) {
  return (
    // Not modal: the hero stays live while the column is down, and a press outside both
    // closes it and lands where it was aimed.
    <Menu.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <Menu.Trigger render={<IconButton grouped icon={Ellipsis} title={`More for ${name}`} />} />
      {/* Into the tools' own corner, so the column moves with the group in the compact
          morph and stacks with the hero, not over the whole window. */}
      <Menu.Portal container={container}>
        {/* Always straight down from the ⋯ cell: a column flipped above it or shifted
            along would no longer join the group. */}
        <Menu.Positioner
          side="bottom"
          align="end"
          collisionAvoidance={{ side: 'none', align: 'none', fallbackAxisSide: 'none' }}
        >
          {/* The column unrolls straight down from the cell's bottom edge: a clip that opens
              downward over content that stays put, solid from the first frame, with no layout
              on any frame. While it folds away no focus ring is drawn on it: Escape makes the
              focus visible on the item that the pointer had highlighted. */}
          <Menu.Popup
            aria-label={`More for ${name}`}
            className="bg-sunken/70 duration-slow ease-glide flex flex-col overflow-hidden rounded-b-md backdrop-blur-sm transition-[clip-path] outline-none [clip-path:inset(0)] data-ending-style:[clip-path:inset(0_0_100%_0)] data-ending-style:**:outline-none data-starting-style:[clip-path:inset(0_0_100%_0)] motion-reduce:transition-none"
          >
            <Menu.Item
              nativeButton
              render={<IconButton grouped icon={MapIcon} title={`Map of ${name}`} />}
              onClick={onOpenMap}
            />
            <Menu.Item
              nativeButton
              render={<IconButton grouped icon={Plane} title={`Contraptions of ${name}`} />}
              onClick={onOpenContraptions}
            />
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
