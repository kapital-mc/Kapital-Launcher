/** A fact, or a gap left by a fact that does not apply. */
export type FactItem = string | false | null | undefined

/**
 * Facts that share one line, a size, a count, a date, each its own element
 * with space between them. Space rather than a glyph keeps them apart: copy.md
 * bans `·` and its kin between facts. The line wraps between facts, never
 * inside one.
 */
export function FactLine({
  facts,
  className = '',
}: {
  facts: string | readonly FactItem[]
  className?: string
}) {
  return (
    <span className={`inline-flex flex-wrap gap-x-3 ${className}`}>
      {/* Facts may repeat ("0 B" twice) and never reorder, so the place is the key. */}
      {[facts].flat().map((f, i) => f && <span key={i}>{f}</span>)}
    </span>
  )
}
