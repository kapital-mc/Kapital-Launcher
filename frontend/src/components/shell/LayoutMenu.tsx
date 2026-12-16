import { useRef, type ReactElement, type RefObject } from 'react'
import { ContextMenu } from '@base-ui/react/context-menu'
import { Columns3, PanelLeftOpen } from '../../lib/icons'
import { Icon } from '../ui/Icon'
import type { LauncherChoice } from './SidebarButton'

interface Props {
  /** The header's sidebar button, which keeps its own left-click and opens the menu on a right-click. */
  button: ReactElement
  launcher: LauncherChoice
  container: RefObject<HTMLDivElement | null>
}

/**
 * The sidebar button and its menu: one item that switches between the full and the compact
 * launcher (SidebarButton). Base UI's context menu, hung from the button rather than the
 * pointer. A chunk of its own, with HeroToolsMenu's Base UI.
 */
export function LayoutMenu({ button, launcher, container }: Props) {
  // The trigger renders as the button; Base UI types its ref by its default element, a div.
  const trigger = useRef<HTMLDivElement>(null)
  const { compact } = launcher
  const held = compact && launcher.held
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger ref={trigger} render={button} />
      <ContextMenu.Portal container={container}>
        <ContextMenu.Positioner anchor={trigger} side="bottom" align="start" className="z-50">
          <ContextMenu.Popup
            aria-label="Layout"
            className="bg-raised-2 border-line-strong drop-in mt-1 flex min-w-44 flex-col rounded-md border p-1 outline-none"
          >
            <ContextMenu.Item
              disabled={held}
              onClick={() => launcher.choose(!compact)}
              className="text-fg data-highlighted:bg-hover flex items-center gap-2.5 rounded-sm px-2.5 py-1.5 text-left text-sm outline-none data-disabled:opacity-50"
            >
              <Icon icon={compact ? PanelLeftOpen : Columns3} size="sm" className="text-fg-muted" />
              {compact ? 'Full launcher' : 'Compact launcher'}
            </ContextMenu.Item>
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  )
}
