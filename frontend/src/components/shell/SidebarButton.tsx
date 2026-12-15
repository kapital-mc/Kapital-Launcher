import { lazy, Suspense, useRef, useState } from 'react'
import { PanelLeftClose, PanelLeftOpen } from '../../lib/icons'
import { IconButton } from '../ui/IconButton'

const LayoutMenu = lazy(() => import('./LayoutMenu').then((m) => ({ default: m.LayoutMenu })))

/** The compact launcher as the header's sidebar button sees it (lib/compactMode). */
export interface LauncherChoice {
  /** Whether the compact launcher is the layout to show. */
  compact: boolean
  /** Whether the window is too small for the full layout, which holds compact on. */
  held: boolean
  /** Saves the choice from the menu. */
  choose: (compact: boolean) => void
}

interface Props {
  size: 'xs' | 'sm'
  sidebarCompact: boolean
  onToggleSidebar?: () => void
  launcher?: LauncherChoice
}

/**
 * The header's first button. A click narrows the sidebar or widens it again,
 * and in the compact launcher goes back to the full one. A right-click, or the
 * keyboard's menu key, opens a menu of one item that switches between the two
 * launchers (docs/adr/0015-compact-launcher.md); the full launcher is greyed out
 * while the window is too small for it (LayoutMenu).
 */
export function SidebarButton({ size, sidebarCompact, onToggleSidebar, launcher }: Props) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const compact = launcher?.compact === true

  return (
    <div ref={wrap} className="relative">
      <IconButton
        ref={button}
        icon={compact || sidebarCompact ? PanelLeftOpen : PanelLeftClose}
        title={compact ? 'Full Launcher' : sidebarCompact ? 'Expand Sidebar' : 'Compact Sidebar'}
        size={size}
        tooltip
        onClick={() => (compact ? launcher?.choose(false) : onToggleSidebar?.())}
        onContextMenu={(e) => {
          if (!launcher) return
          e.preventDefault()
          setOpen((o) => !o)
        }}
        aria-haspopup={launcher ? 'menu' : undefined}
        aria-expanded={launcher ? open : undefined}
        disabled={!onToggleSidebar && !compact}
      />
      {launcher && (
        <Suspense fallback={null}>
          <LayoutMenu
            open={open}
            onOpenChange={setOpen}
            launcher={launcher}
            anchor={button}
            container={wrap}
          />
        </Suspense>
      )}
    </div>
  )
}
