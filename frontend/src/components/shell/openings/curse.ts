import palette from '../../../assets/openings/palette.json'
import { WORDMARK } from '../../../lib/wordmark'
import { CELL, CELLS, LH, LOGO, LW, markSvg, part, pick, svg, type Rand, type Stage } from './stage'

/**
 * The Ravana curse: black and purple dust in five streams from the doorway,
 * each landing on the wordmark's bottom edge. From there it runs along the
 * border both ways at an even pace, jumps across where two borders come
 * close, and spreads inwards; the wordmark shows through where it has passed.
 */
const P = palette.ravana
const PACE = 1
const HOP = 24
const NEVER = 1e9
let ids = 0

interface Point {
  /** Which closed part of the outline the point is on. */
  si: number
  x: number
  y: number
  /** When the curse reaches it. */
  T: number
}

/** The wordmark's outline sampled every 2 units, one closed run per part. */
function borderPoints(): Point[] {
  const outline = WORDMARK.outline[0]?.d ?? ''
  const subs = outline
    .split('M')
    .filter((t) => t.trim())
    .map((t) => {
      const n = t
        .replace(/Z/g, '')
        .trim()
        .split(/[\s,]+/)
        .map(Number)
      const q: [number, number][] = []
      for (let j = 0; j + 1 < n.length; j += 2) q.push([n[j] ?? 0, n[j + 1] ?? 0])
      return q
    })
  const pts: Point[] = []
  subs.forEach((q, si) =>
    q.forEach(([ax, ay], j) => {
      const [bx, by] = q[(j + 1) % q.length] ?? [ax, ay]
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 2))
      for (let m = 0; m < n; m++)
        pts.push({ si, x: ax + ((bx - ax) * m) / n, y: ay + ((by - ay) * m) / n, T: NEVER })
    }),
  )
  return pts
}

/** Five streams of dust from the doorway, each on its own winding course to a point of the bottom edge. */
function streams(s: Stage, rand: Rand, pts: Point[], [sx, sy]: [number, number]) {
  const u = s.u
  const bottom = Math.max(...pts.map((q) => q.y))
  const low = pts.filter((q) => q.y > bottom - 6)
  return [0, 1, 2, 3, 4].map((k) => {
    const want = 120 + k * 140 + (rand() - 0.5) * 60
    const hit = low.reduce((a, q) => (Math.abs(q.x - want) < Math.abs(a.x - want) ? q : a))
    const amp = 30 + rand() * 40
    const ph = rand() * 6
    const fr = 1 + rand() * 1.2
    const born = 160 + k * 70 + rand() * 80
    // It rises first and only then bends out sideways, so no stream darts off at the start.
    const along = (f: number): [number, number] => [
      sx + (hit.x - sx) * f * f + amp * Math.sin(Math.PI * f) * Math.sin(ph + 2 * Math.PI * fr * f),
      sy + (hit.y - sy) * (1 - (1 - f) * (1 - f)),
    ]
    for (let j = 0; j < 26; j++) {
      const z = 10 + rand() * 14
      const off = (rand() - 0.5) * 30
      const wob = 6 + rand() * 16
      const wp = rand() * 6
      const e = part(s.box, [-(z * u) / 2, -(z * u) / 2, Math.round(z * u), Math.round(z * u)], {
        bg: pick(rand, P.curse),
        z: 5,
        opacity: 0,
      })
      // The specks gather onto their point of the border and go into it.
      const frames = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((f) => {
        const [x, y] = along(f)
        const o = off * Math.sin(Math.PI * f) + wob * Math.sin(wp + f * 9)
        const scale = f === 1 ? 0.2 : 0.5 + 0.7 * Math.sin(Math.PI * Math.min(1, f * 1.2))
        return {
          offset: f,
          transform: `translate(${(x + o) * u}px, ${y * u}px) scale(${scale})`,
          opacity: f === 0 || f === 1 ? 0 : f < 0.9 ? 0.95 : 0.5,
        }
      })
      s.play(e, frames, {
        duration: 700 + rand() * 380,
        delay: born + j * 40 + rand() * 60,
        easing: 'linear',
        fill: 'forwards',
      })
    }
    return { hit, arrive: born + 700 }
  })
}

/** When the curse reaches each border point: the shortest time from where the streams land. */
function spread(pts: Point[], starts: { hit: Point; arrive: number }[]) {
  const cells = new Map<string, number[]>()
  const first = new Map<number, number>()
  const count = new Map<number, number>()
  pts.forEach((q, i) => {
    const k = `${Math.floor(q.x / HOP)},${Math.floor(q.y / HOP)}`
    cells.set(k, [...(cells.get(k) ?? []), i])
    if (!first.has(q.si)) first.set(q.si, i)
    count.set(q.si, (count.get(q.si) ?? 0) + 1)
  })
  // shortcut: a sorted list stands in for a heap; a few thousand points settle in well under a frame.
  const queue: [number, number][] = []
  const relax = (k: number, t: number) => {
    const p = pts[k]
    if (!p || t >= p.T) return
    p.T = t
    const at = queue.findIndex(([qt]) => qt > t)
    queue.splice(at < 0 ? queue.length : at, 0, [t, k])
  }
  for (const st of starts) relax(pts.indexOf(st.hit), st.arrive)
  for (let next = queue.shift(); next; next = queue.shift()) {
    const [t, i] = next
    const q = pts[i]
    if (!q || t > q.T) continue
    const f = first.get(q.si) ?? 0
    const n = count.get(q.si) ?? 1
    relax(f + ((i - f + 1) % n), t + 2 / PACE)
    relax(f + ((i - f - 1 + n) % n), t + 2 / PACE)
    const gx = Math.floor(q.x / HOP)
    const gy = Math.floor(q.y / HOP)
    for (let ax = -1; ax <= 1; ax++) {
      for (let ay = -1; ay <= 1; ay++) {
        for (const k of cells.get(`${gx + ax},${gy + ay}`) ?? []) {
          const o = pts[k]
          if (!o || o.si === q.si) continue
          const d = Math.hypot(o.x - q.x, o.y - q.y)
          if (d < HOP) relax(k, t + d / PACE + 30)
        }
      }
    }
  }
  return { first, count }
}

/** The border drawn as runs between where the curse arrives and where two fronts meet. */
function edges(
  s: Stage,
  root: Element,
  pts: Point[],
  parts: ReturnType<typeof spread>,
  lost: Set<Point>,
) {
  const edge = svg(
    'g',
    {
      fill: 'none',
      stroke: P.edge,
      'stroke-width': 1.5,
      opacity: 0.45,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    },
    root,
  )
  const flush = (run: Point[]) => {
    if (run.length < 2 || run.every((q) => lost.has(q))) return
    const a = run[0]
    const b = run[run.length - 1]
    if (!a || !b) return
    const r = a.T <= b.T ? run : run.slice().reverse()
    const t0 = Math.min(a.T, b.T)
    const d = `M${r.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' L')}`
    const e = svg('path', { d, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, edge)
    s.play(e, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], {
      duration: Math.max(1, Math.abs(b.T - a.T)),
      delay: t0,
      easing: 'linear',
      fill: 'forwards',
    })
  }
  for (const [si, f] of parts.first) {
    const n = parts.count.get(si) ?? 0
    const seq = Array.from({ length: n + 1 }, (_, j) => pts[f + (j % n)]).filter(
      (q): q is Point => !!q,
    )
    let run = seq.slice(0, 1)
    let dir = 0
    for (let j = 1; j < seq.length; j++) {
      const q = seq[j] as Point
      const prev = seq[j - 1] as Point
      const d = Math.sign(q.T - prev.T) || dir
      if (dir && d !== dir) {
        flush(run)
        run = [prev]
      }
      dir = d
      run.push(q)
    }
    flush(run)
  }
  return edge
}

/** A disc that grows from nothing at its centre. */
function blot(
  s: Stage,
  parent: Element,
  [x, y, r]: [number, number, number],
  colour: string,
  at: number,
  duration: number,
) {
  const c = svg(
    'circle',
    { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1), fill: colour },
    parent,
  )
  c.style.transformBox = 'fill-box'
  c.style.transformOrigin = 'center'
  s.play(c, [{ transform: 'scale(0)' }, { transform: 'scale(1)' }], {
    duration,
    delay: at,
    easing: s.motion.ease.out,
    fill: 'both',
  })
}

/** The dust settling along the border as the curse reaches each point. */
function dust(s: Stage, rand: Rand, pts: Point[], lost: Set<Point>) {
  const u = s.u
  const sp = Math.max(2, Math.round(5 * u))
  pts.forEach((q, i) => {
    if (i % 7 || lost.has(q)) return
    const e = part(s.box, [Math.round(q.x * u - sp / 2), Math.round(q.y * u - sp / 2), sp, sp], {
      bg: pick(rand, P.curse.slice(2)),
      z: 5,
      opacity: 0,
    })
    const dx = (rand() - 0.5) * 8 * u
    const dy = (rand() - 0.5) * 8 * u
    s.play(
      e,
      [
        { opacity: 0, transform: `translate(${dx * 2}px, ${dy * 2 + 6 * u}px) scale(.4)` },
        { opacity: 0.95, transform: `translate(${dx}px, ${dy}px)`, offset: 0.25 },
        { opacity: 0.8, transform: 'none', offset: 0.6 },
        { opacity: 0, transform: 'scale(.6)' },
      ],
      {
        duration: 700 + rand() * 300,
        delay: q.T - 120,
        easing: s.motion.ease.out,
        fill: 'forwards',
      },
    )
  })
}

/** Runs the curse from the doorway at sx, sy, in units; returns when the wordmark is whole, in ms. */
export function curse(s: Stage, rand: Rand, door: [number, number]): number {
  const pts = borderPoints()
  const parts = spread(pts, streams(s, rand, pts, door))
  const lost = new Set(pts.filter((q) => q.T >= NEVER))
  const Tmax = Math.max(...pts.filter((q) => !lost.has(q)).map((q) => q.T))
  for (const q of lost) q.T = Tmax
  const root = markSvg(s, 3)
  const defs = svg('defs', {}, root)
  const id = `opening-ravana-${++ids}`
  const clip = svg('clipPath', { id: `${id}-c` }, defs)
  svg('path', { d: WORDMARK.outline.map((o) => o.d).join(' '), 'clip-rule': 'evenodd' }, clip)
  const mask = svg(
    'mask',
    { id: `${id}-m`, maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: LW + 40, height: LH + 40 },
    defs,
  )
  mask.setAttribute('class', 'mask-type-alpha')
  const stain = svg('g', { 'clip-path': `url(#${id}-c)` }, root)
  svg('image', { href: LOGO, width: LW, height: LH, mask: `url(#${id}-m)` }, root)
  const edge = edges(s, root, pts, parts, lost)
  dust(s, rand, pts, lost)
  // Inside, a block stains later the further in it lies, and the wordmark shows through a little after.
  const tone = (cy: number) => {
    const r = rand() + (cy < 4 ? 0.35 : 0) - (cy > 9 ? 0.2 : 0)
    return P.stain[r < 0.35 ? 0 : r < 0.55 ? 1 : r < 0.8 ? 2 : 3] ?? P.curse
  }
  const reveal = new Map<string, number>()
  let last = 0
  for (const [cx, cy] of CELLS) {
    const x = cx * CELL + CELL / 2
    const y = cy * CELL + CELL / 2
    let at = NEVER
    for (let i = 0; i < pts.length; i += 2) {
      const q = pts[i] as Point
      at = Math.min(at, q.T + Math.hypot(q.x - x, q.y - y) * 3)
    }
    at += 60 + rand() * 80
    blot(
      s,
      stain,
      [x + (rand() - 0.5) * 4, y + (rand() - 0.5) * 4, 10 + rand() * 5],
      pick(rand, tone(cy)),
      at,
      280,
    )
    const turn = at + 300 + rand() * 160
    const k = `${cx >> 1},${cy >> 1}`
    reveal.set(k, Math.min(reveal.get(k) ?? NEVER, turn))
    last = Math.max(last, turn + 320)
  }
  for (const [k, turn] of reveal) {
    const [gx = 0, gy = 0] = k.split(',').map(Number)
    blot(s, mask, [gx * 2 * CELL + CELL, gy * 2 * CELL + CELL, 24], P.reveal, turn, 360)
  }
  s.play(stain, [{ opacity: 1 }, { opacity: 0 }], {
    duration: 300,
    delay: last,
    easing: 'linear',
    fill: 'forwards',
  })
  s.play(edge, [{ opacity: 0.45 }, { opacity: 0 }], {
    duration: 300,
    delay: Math.min(last - 300, s.motion.cap - 900),
    easing: 'linear',
    fill: 'forwards',
  })
  return last + 620
}
