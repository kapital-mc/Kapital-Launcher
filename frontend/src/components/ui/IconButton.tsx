import type { ComponentPropsWithRef, MouseEvent } from 'react'
import type { LucideIcon } from '../../lib/icons'
import { Icon } from './Icon'
import { Tooltip } from './Tooltip'

/**
 * What a headless widget hands its trigger or item when it renders through this button (Base UI's
 * `render` prop): its ref, its ARIA state and its handlers, spread onto the `<button>`.
 */
type Forwarded = Omit<
  ComponentPropsWithRef<'button'>,
  'title' | 'onClick' | 'onContextMenu' | 'disabled' | 'className' | 'children' | 'type' | 'style'
>

interface Props extends Forwarded {
  icon: LucideIcon
  /**
   * The accessible name; the icon carries none. No tooltip is drawn unless `tooltip` asks for one
   * (the author, 2026-09-30; the header's tools, 2026-10-19).
   */
  title: string
  /** Optional where a widget's own handler arrives through the forwarded props instead. */
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void
  /** A right-click, or the keyboard's menu key: the header's sidebar button opens a menu with it. */
  onContextMenu?: (e: MouseEvent<HTMLButtonElement>) => void
  /**
   * `md` is the 44px box the hero tools use; `sm` the 32px one in the account card; `xs`
   * the 28px one in a column's corner, with the smaller glyph; `2xs` the 20px one on a line of
   * small text, such as a download's step, with that glyph too.
   */
  size?: '2xs' | 'xs' | 'sm' | 'md'
  disabled?: boolean
  /**
   * One cell of a joined group of tools (the hero's): square, so its hover
   * fills the whole cell, and the group's own frame rounds the outer corners.
   */
  grouped?: boolean
  /** `accent` draws the glyph in the chapter's colour, for a control that has news, such as an update. */
  tone?: 'accent'
  /**
   * Shows `title` in a tooltip under the button after a long hover or on keyboard focus: the
   * header's tools, where nothing else names them (`Tooltip`).
   */
  tooltip?: boolean
}

const BOX = {
  '2xs': 'size-5',
  xs: 'size-7',
  sm: 'size-8',
  md: 'size-11',
} as const

/** One square, centred box for every icon control, so a column of them lines up. */
export function IconButton({
  icon,
  title,
  onClick,
  onContextMenu,
  size = 'md',
  disabled,
  grouped,
  tone,
  tooltip,
  ...forwarded
}: Props) {
  const colour = tone === 'accent' ? 'text-accent hover:text-accent' : 'text-fg-muted hover:text-fg'
  return (
    <button
      {...forwarded}
      type="button"
      onClick={onClick}
      onContextMenu={onContextMenu}
      aria-label={title}
      disabled={disabled}
      className={`${BOX[size]} ${colour} hover:bg-hover duration-fast ease-standard ${tooltip ? 'group relative' : ''} inline-flex shrink-0 items-center justify-center ${grouped ? '' : 'rounded-md'} transition-colors disabled:opacity-50 disabled:hover:bg-transparent`}
    >
      <Icon icon={icon} size={size === '2xs' ? 'xs' : size} />
      {tooltip && <Tooltip place="top-full left-0 mt-1.5">{title}</Tooltip>}
    </button>
  )
}
