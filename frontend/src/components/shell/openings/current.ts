import { WORDMARK, type WordmarkShape } from '../../../lib/wordmark'
import { LAYOUT } from '../../../styles/tokens'
import { LH, LOGO, LW, svg, type Opening, type Stage } from './stage'
import { markSvg, rings } from './mark'

/**
 * The first opening (launcher pull request 285), drawn like a schematic:
 * faint construction lines run out first, along the letters' tops, feet and
 * sides and past the wordmark, then the wordmark's lines draw in over them,
 * letter by letter, then each shape fills from its edges inward with the picture, every
 * letter at a slightly different moment and pace.
 *
 * The fill is two masks over the picture, outside first: the wordmark's dark
 * rim, clipped to itself, fills from its outer edge inward, then each letter's
 * face, clipped to the faces, from its own edge. A mask is the shape's edge
 * stroked, growing from nothing to twice the shape's reach (its inside's
 * furthest point from the edge), so the stroke's inner half closes in on the
 * middle; the clip keeps its outer half off the neighbouring part.
 */
let ids = 0

/** How far the construction lines run past what they measure, in units. */
const OVERSHOOT = 56

/** Edges closer than this, in units, share one construction line. */
const MERGE = 4

/** The values with any within MERGE of one already kept dropped. */
function distinct(values: number[]) {
  const kept: number[] = []
  for (const v of [...values].sort((a, b) => a - b))
    if (kept.every((k) => Math.abs(k - v) >= MERGE)) kept.push(v)
  return kept
}

/** The construction lines: across the letters' tops and feet, and down each letter's sides. */
function guides() {
  const boxes = WORDMARK.faces.map(({ d }) => {
    const pts = rings(d).flat()
    const xs = pts.map(([x]) => x)
    const ys = pts.map(([, y]) => y)
    return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) }
  })
  const top = Math.min(...boxes.map((b) => b.t)) - OVERSHOOT
  const foot = Math.max(...boxes.map((b) => b.b)) + OVERSHOOT
  const across = distinct(boxes.flatMap((b) => [b.t, b.b])).map(
    (y) => `M ${-OVERSHOOT} ${y} H ${LW + OVERSHOOT}`,
  )
  const down = distinct(boxes.flatMap((b) => [b.l, b.r])).map((x) => `M ${x} ${top} V ${foot}`)
  return { across, down }
}

/** The construction lines, across first, then down from left to right. Returns their group. */
function construction(s: Stage, root: SVGElement) {
  const { fast, slow, reveal, page, ease } = s.motion
  const sketch = svg(
    'g',
    {
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': LAYOUT.icon.stroke / 2,
      opacity: 0.55,
      class: 'text-fg-soft',
    },
    root,
  )
  const { across, down } = guides()
  const rule = (d: string, delay: number, duration: number) => {
    const line = svg(
      'path',
      {
        d,
        pathLength: 1,
        'stroke-dasharray': 1,
        'stroke-dashoffset': 1,
        'vector-effect': 'non-scaling-stroke',
      },
      sketch,
    )
    s.play(line, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
      duration,
      delay,
      easing: ease.glide,
    })
  }
  across.forEach((d, i) => rule(d, i * 40, slow))
  down.forEach((d, i) => rule(d, fast / 2 + (i * page) / down.length, reveal))
  return sketch
}

function build(s: Stage): number {
  const { fast, slow, reveal, page, ease } = s.motion
  const id = `opening-current-${++ids}`
  const shapes = [...WORDMARK.outline, ...WORDMARK.faces]
  const root = markSvg(s)
  const defs = svg('defs', {}, root)
  // The rim is the outline less the faces, which sit inside it: even-odd over all of them.
  const rim = svg('clipPath', { id: `${id}-rim` }, defs)
  svg('path', { d: shapes.map((p) => p.d).join(' '), 'clip-rule': 'evenodd' }, rim)
  const faces = svg('clipPath', { id: `${id}-faces` }, defs)
  WORDMARK.faces.forEach((p) => svg('path', { d: p.d, 'clip-rule': 'evenodd' }, faces))
  const rimFill = fillMask(defs, `${id}-rim-fill`, WORDMARK.outline)
  const faceFill = fillMask(defs, `${id}-faces-fill`, WORDMARK.faces)
  for (const [clip, mask] of [
    ['rim', 'rim-fill'],
    ['faces', 'faces-fill'],
  ]) {
    const g = svg('g', { 'clip-path': `url(#${id}-${clip})` }, root)
    svg('image', { href: LOGO, width: LW, height: LH, mask: `url(#${id}-${mask})` }, g)
  }
  const lines = svg(
    'g',
    {
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': LAYOUT.icon.stroke,
      'stroke-linejoin': 'round',
      class: 'text-fg-soft',
    },
    root,
  )
  const sketch = construction(s, root)
  // The wordmark's own lines start once the construction is laid out.
  const G = page
  const step = fast / 16
  shapes.forEach((p, i) => {
    const line = svg(
      'path',
      {
        d: p.d,
        pathLength: 1,
        'stroke-dasharray': 1,
        'stroke-dashoffset': 1,
        'vector-effect': 'non-scaling-stroke',
      },
      lines,
    )
    s.play(line, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
      duration: slow,
      delay: G + i * step,
      easing: ease.glide,
    })
  })
  let full = 0
  const grow = (path: SVGElement, reach: number, delay: number, duration: number) => {
    full = Math.max(full, delay + duration)
    s.play(path, [{ strokeWidth: 0 }, { strokeWidth: 2 * reach + 2 }], {
      duration,
      delay,
      easing: ease.standard,
    })
  }
  rimFill.forEach(([path, reach]) => grow(path, reach, G + slow / 2, page))
  faceFill.forEach(([path, reach], i) => {
    const delay = G + slow / 2 + reveal / 2 + i * step + (Math.random() * fast) / 2
    grow(path, reach, delay, reveal + Math.random() * (page - reveal))
  })
  for (const g of [sketch, lines])
    s.play(g, [{ opacity: g === sketch ? 0.55 : 1 }, { opacity: 0 }], {
      duration: reveal,
      delay: G + slow,
      easing: ease.standard,
      fill: 'forwards',
    })
  return full
}

/** A fill's mask: each shape's edge, stroked at nothing until the timeline grows it. */
function fillMask(defs: SVGElement, id: string, shapes: WordmarkShape[]) {
  const mask = svg(
    'mask',
    {
      id,
      maskUnits: 'userSpaceOnUse',
      x: 0,
      y: 0,
      width: LW,
      height: LH,
      class: 'mask-type-alpha',
    },
    defs,
  )
  return shapes.map(({ d, reach }) => {
    const path = svg(
      'path',
      {
        d,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 0,
        'stroke-linejoin': 'round',
      },
      mask,
    )
    return [path, reach] as const
  })
}

export const opening: Opening = { pictures: [LOGO], build }
