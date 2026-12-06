import { useId, useLayoutEffect, useRef } from 'react'
import { Skull } from '../../lib/icons'
import { Grow } from './Grow'
import { Icon } from './Icon'
import { Hint } from './Notes'
import { SubHeading } from './Section'
import { Tooltip } from './Tooltip'

/** A value worth one click, marked on the track where it falls: the pack's recommendation. */
export interface RangeMark {
  value: number
  /** What the mark is, before its value: "Recommended". */
  label: string
  /** The value in words, as the readout writes it. */
  valueLabel: string
}

interface Props {
  /** The block's heading, which also names the slider. */
  label: string
  /** The value in words, at the right of the heading. */
  valueLabel: string
  /** Faint words after the value: what it is out of. */
  valueNote?: string
  /** The value another way, in a tooltip to its left on hover or keyboard focus, clear of the track: the speed in Mbit/s. */
  valueTip?: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  hint?: string
  /** Drawn under the track at its value, and sets it on a click; left out when it is off the track. */
  mark?: RangeMark | null
  /**
   * How good the value is, from 0 through 1 to 2: the value is then drawn in
   * a colour that fades from success through warning to danger (`.value-tone`).
   */
  tone?: number
  /** Set when the value is too low to work: a skull left of the value, in its colour, out of the flow so the value stays put, with this as its tooltip and label. */
  alarm?: string
}

const share = (value: number, min: number, max: number) =>
  max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0

/**
 * A slider with a heading, its value in the data face and a line under it.
 * Its look is `.range` in style.css, drawn from tokens; the filled part of the
 * track follows the value through the `--range-fill` property, set on the
 * element and not through `style`, as the loading card's bar does. A mark sits
 * under the track where its value falls (`.range-mark`, placed by `--mark-at`
 * the same way), pressed while the slider is on it (issue 189).
 */
export function RangeField({
  label,
  valueLabel,
  valueNote,
  valueTip,
  value,
  min,
  max,
  step,
  onChange,
  hint,
  mark,
  tone,
  alarm,
}: Props) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const markRef = useRef<HTMLButtonElement>(null)
  const readout = useRef<HTMLSpanElement>(null)
  const shown = mark && mark.value >= min && mark.value <= max ? mark : null
  useLayoutEffect(() => {
    input.current?.style.setProperty('--range-fill', `${share(value, min, max) * 100}%`)
  }, [value, min, max])
  useLayoutEffect(() => {
    if (shown) markRef.current?.style.setProperty('--mark-at', String(share(shown.value, min, max)))
  }, [shown, min, max])

  useLayoutEffect(() => {
    if (tone === undefined) return
    readout.current?.style.setProperty('--tone-warning', `${Math.min(1, tone) * 100}%`)
    readout.current?.style.setProperty('--tone-danger', `${Math.max(0, tone - 1) * 100}%`)
  }, [tone])

  return (
    <div className={`flex flex-col gap-3 ${valueTip ? 'group' : ''}`}>
      <div className="flex items-baseline justify-between gap-4">
        <SubHeading id={id}>{label}</SubHeading>
        <span className="flex items-baseline gap-2">
          <span
            ref={readout}
            className={`text-md font-mono ${tone === undefined ? '' : 'value-tone'} ${valueTip || alarm ? 'relative' : ''}`}
          >
            {alarm && (
              // The line box's middle sits below the digits' middle; 60% lifts the skull onto it.
              <span className="group absolute top-1/2 right-full mr-1.5 flex -translate-y-[60%]">
                <Icon icon={Skull} size="xs" label={alarm} />
                <Tooltip place="top-full right-0 mt-1.5">{alarm}</Tooltip>
              </span>
            )}
            {valueLabel}
            {valueTip && (
              <Tooltip place="top-1/2 right-full mr-2 -translate-y-1/2">{valueTip}</Tooltip>
            )}
          </span>
          {valueNote && <span className="text-fg-muted text-xs">{valueNote}</span>}
        </span>
      </div>
      <input
        ref={input}
        type="range"
        aria-labelledby={id}
        aria-valuetext={valueLabel}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="range"
      />
      {shown && (
        <div className="relative h-7">
          <button
            ref={markRef}
            type="button"
            aria-pressed={value === shown.value}
            onClick={() => onChange(shown.value)}
            className={`range-mark rounded-pill duration-fast ease-standard absolute top-0 flex items-baseline gap-1.5 border px-2.5 py-1 text-xs whitespace-nowrap transition-colors ${
              value === shown.value
                ? 'bg-accent-wash border-accent-edge text-fg'
                : 'border-line text-fg-muted hover:border-line-strong hover:text-fg'
            }`}
          >
            {shown.label}
            <span className="text-fg font-mono font-medium">{shown.valueLabel}</span>
          </button>
        </div>
      )}
      <Grow className="-mt-3" inner="pt-3">
        {hint && <Hint>{hint}</Hint>}
      </Grow>
    </div>
  )
}
