import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** Where it sits against its parent: `top-full left-0 mt-1.5` under the left edge. */
  place: string
}

/**
 * The launcher's tooltip (ADR-10, 2026-10-19 amendment): the mono face, square corners and a
 * hairline, shown after a long hover (`motion.duration.tooltip`) or at once on keyboard focus.
 * Its parent is `group relative`; the focus is the parent's own or one inside it. It repeats what
 * the control already says to a screen reader, so it is `aria-hidden`.
 */
export function Tooltip({ children, place }: Props) {
  return (
    <span
      aria-hidden
      className={`border-line-strong bg-raised-2 text-fg duration-fast ease-standard text-2xs pointer-events-none absolute z-50 border px-2 py-1 font-mono whitespace-nowrap opacity-0 transition-opacity group-hover:opacity-100 group-hover:delay-(--duration-tooltip) group-focus-visible:opacity-100 group-has-[:focus-visible]:opacity-100 group-aria-expanded:hidden motion-reduce:transition-none ${place}`}
    >
      {children}
    </span>
  )
}
