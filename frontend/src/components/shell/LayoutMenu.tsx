import type { RefObject } from 'react'
import { Menu } from '@base-ui/react/menu'
import { Columns3, PanelLeftOpen } from '../../lib/icons'
import { Icon } from '../ui/Icon'
import type { LauncherChoice } from './SidebarButton'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  launcher: LauncherChoice
  /** The header's sidebar button, which the menu hangs from and gives the focus back to. */
  anchor: RefObject<HTMLButtonElement | null>
  container: RefObject<HTMLDivElement | null>
}

/**
 * The sidebar button's menu: one item that switches between the full and the compact
 * launcher (SidebarButton). Base UI's menu, opened by hand: a left-click is the button's own
 * action, so the button is the menu's anchor and not its trigger. A chunk of its own, with
 * HeroToolsMenu's Base UI.
 */
export function LayoutMenu({ open, onOpenChange, launcher, anchor, container }: Props) {
  const { compact } = launcher
  const held = compact && launcher.held
  return (
    <Menu.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <Menu.Portal container={container}>
        <Menu.Positioner anchor={anchor} side="bottom" align="start" className="z-50">
          <Menu.Popup
            aria-label="Layout"
            finalFocus={anchor}
            className="bg-raised-2 border-line-strong drop-in mt-1 flex min-w-44 flex-col rounded-md border p-1 outline-none"
          >
            <Menu.Item
              disabled={held}
              onClick={() => launcher.choose(!compact)}
              className="text-fg data-highlighted:bg-hover flex items-center gap-2.5 rounded-sm px-2.5 py-1.5 text-left text-sm outline-none data-disabled:opacity-50"
            >
              <Icon icon={compact ? PanelLeftOpen : Columns3} size="sm" className="text-fg-muted" />
              {compact ? 'Full launcher' : 'Compact launcher'}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
