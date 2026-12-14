/**
 * Annotations in data coordinates and the layout of their callouts: where a label goes so it covers neither the
 * data nor another label, and the leader line back to the point it explains. Framework free: the chart components
 * turn data values into pixels and draw the result.
 */

/** A value on an axis: a category or time label, or a number. */
export type AnnotationValue = string | number

/** A label at one data point, drawn as a callout with a leader line. */
export type PointAnnotation = {
  type: "point"
  /** The position on the index axis: a category or time label (scatter: the x value; pie and radial: the slice name). */
  x: AnnotationValue
  /** The value. Without it, the value of `series` at `x`. */
  y?: number
  /** The series the point belongs to; defaults to the first one. */
  series?: string
  /** The text of the callout. Keep it short: a few words. */
  label: string
  /** Callouts with a higher priority get the best places. Default 0. */
  priority?: number
}

/** A labelled stretch of an axis, drawn as a band: an event period, a target zone. */
export type RangeAnnotation = {
  type: "range"
  /** "index" spans categories or times (a period), "value" spans values (a zone). Default "index". */
  axis?: "index" | "value"
  from: AnnotationValue
  to: AnnotationValue
  label?: string
}

/** A labelled line across the chart: a threshold or benchmark ("value") or an event ("index"). */
export type LineAnnotation = {
  type: "line"
  /** "value" draws a line at a value (target, average), "index" at a category or time (an event). Default "value". */
  axis?: "index" | "value"
  value: AnnotationValue
  label?: string
  /** "dashed" (default) or "solid". */
  stroke?: "dashed" | "solid"
}

/** One annotation of a chart. */
export type ChartAnnotation = PointAnnotation | RangeAnnotation | LineAnnotation

/** A rectangle in pixels, from its top left corner. */
export type Rect = { x: number; y: number; width: number; height: number }

export type Point = { x: number; y: number }

/** A callout to place: the point it explains and the size of its label box. */
export type CalloutInput = {
  id: string
  anchor: Point
  width: number
  height: number
  /** Higher goes first and gets the best place. Default 0. */
  priority?: number
}

/** Where a callout went. */
export type CalloutPlacement = CalloutInput & {
  /** Top left corner of the label box. */
  x: number
  y: number
  /** From the anchor to the nearest edge of the box; `null` when the box sits right next to the anchor. */
  leader: { x1: number; y1: number; x2: number; y2: number } | null
  /** Pixels of the box that still cover other labels, the data or the outside of the bounds; 0 when clean. */
  overlap: number
  /** True when `dropOverlapping` is set and no clean place was found. */
  hidden: boolean
}

export type CalloutOptions = {
  /** Where labels may go, usually the plot area. */
  bounds: Rect
  /** What labels should not cover: data marks, lines, fixed labels. */
  obstacles?: readonly Rect[]
  /** Distances from the anchor to try, nearest first. */
  distances?: readonly number[]
  /** Radius of the marker at the anchor: the leader starts at its edge. Default 4. */
  markerRadius?: number
  /** Hide callouts that find no clean place, instead of letting them overlap (for automatic callouts). */
  dropOverlapping?: boolean
}

/** Eight directions around the anchor, the preferred first: above right reads best, below left worst. */
const DIRECTIONS: readonly (readonly [number, number])[] = [
  [1, -1],
  [-1, -1],
  [0, -1],
  [1, 0],
  [-1, 0],
  [1, 1],
  [-1, 1],
  [0, 1],
]

const DEFAULT_DISTANCES = [8, 20, 36, 56] as const

/** Area in square pixels where two rectangles overlap. */
export function overlapArea(a: Rect, b: Rect) {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
  return width > 0 && height > 0 ? width * height : 0
}

/** Area of `rect` that lies outside `bounds`. */
function outsideArea(rect: Rect, bounds: Rect) {
  return rect.width * rect.height - overlapArea(rect, bounds)
}

/** The point of `rect` nearest to `point`. */
export function nearestPoint(rect: Rect, point: Point): Point {
  return {
    x: Math.min(Math.max(point.x, rect.x), rect.x + rect.width),
    y: Math.min(Math.max(point.y, rect.y), rect.y + rect.height),
  }
}

/** The box for one direction and distance: the side or corner facing the anchor sits `distance` away from it. */
function candidate(anchor: Point, width: number, height: number, [dx, dy]: readonly [number, number], distance: number): Rect {
  const diagonal = dx !== 0 && dy !== 0 ? Math.SQRT1_2 : 1
  const cx = anchor.x + dx * distance * diagonal
  const cy = anchor.y + dy * distance * diagonal
  const x = dx > 0 ? cx : dx < 0 ? cx - width : cx - width / 2
  const y = dy > 0 ? cy : dy < 0 ? cy - height : cy - height / 2
  return { x, y, width, height }
}

/** The same box moved inside `bounds` where it fits; a box bigger than the bounds keeps its top left inside. */
function clamp(rect: Rect, bounds: Rect): Rect {
  const x = Math.max(bounds.x, Math.min(rect.x, bounds.x + bounds.width - rect.width))
  const y = Math.max(bounds.y, Math.min(rect.y, bounds.y + bounds.height - rect.height))
  return { ...rect, x, y }
}

const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)

/** True when the segments a-b and c-d cross (touching ends do not count). */
export function segmentsCross(a: Point, b: Point, c: Point, d: Point) {
  const d1 = cross(c, d, a)
  const d2 = cross(c, d, b)
  const d3 = cross(a, b, c)
  const d4 = cross(a, b, d)
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
}

/** True when the segment a-b passes through `rect`. */
function segmentHitsRect(a: Point, b: Point, rect: Rect) {
  const inside = (p: Point) => p.x > rect.x && p.x < rect.x + rect.width && p.y > rect.y && p.y < rect.y + rect.height
  if (inside(a) || inside(b)) return true
  const corners = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.width, y: rect.y },
    { x: rect.x + rect.width, y: rect.y + rect.height },
    { x: rect.x, y: rect.y + rect.height },
  ]
  return corners.some((corner, index) => segmentsCross(a, b, corner, corners[(index + 1) % 4]))
}

type Placed = { rect: Rect; anchor: Point; end: Point; id: string }

/** The leader from the edge of the marker to the nearest point of the box, or `null` when they almost touch. */
function leaderOf(anchor: Point, rect: Rect, markerRadius: number) {
  const end = nearestPoint(rect, anchor)
  const length = Math.hypot(end.x - anchor.x, end.y - anchor.y)
  if (length <= markerRadius + 6) return { end, leader: null }
  const start = {
    x: anchor.x + ((end.x - anchor.x) / length) * markerRadius,
    y: anchor.y + ((end.y - anchor.y) / length) * markerRadius,
  }
  return { end, leader: { x1: start.x, y1: start.y, x2: end.x, y2: end.y } }
}

/**
 * Places the label boxes of callouts so they cover no other label, as little of the data as possible and stay inside
 * the bounds, with leader lines that do not cross. Greedy, highest priority first, over 8 directions and a few
 * distances per anchor (plus each box pushed back inside the bounds), then two passes that move every label to its
 * best place given all others. Deterministic: the same input always gives the same layout.
 */
export function placeCallouts(callouts: readonly CalloutInput[], options: CalloutOptions): CalloutPlacement[] {
  const { bounds, obstacles = [], distances = DEFAULT_DISTANCES, markerRadius = 4, dropOverlapping = false } = options
  // every anchor is an obstacle too: a label should not hide another callout's point
  const anchors: Rect[] = callouts.map(({ anchor }) => ({
    x: anchor.x - markerRadius - 2,
    y: anchor.y - markerRadius - 2,
    width: (markerRadius + 2) * 2,
    height: (markerRadius + 2) * 2,
  }))

  const order = callouts
    .map((callout, position) => ({ callout, position }))
    .sort(
      (a, b) =>
        (b.callout.priority ?? 0) - (a.callout.priority ?? 0) ||
        a.callout.anchor.x - b.callout.anchor.x ||
        a.position - b.position
    )

  const cost = (rect: Rect, self: number, anchor: Point, others: readonly (Placed | undefined)[], rank: number, distance: number) => {
    let labels = 0
    let data = 0
    let crossings = 0
    const { end } = leaderOf(anchor, rect, markerRadius)
    for (const [position, other] of others.entries()) {
      if (!other || position === self) continue
      labels += overlapArea(rect, other.rect)
      if (segmentsCross(anchor, end, other.anchor, other.end)) crossings += 1
      if (segmentHitsRect(anchor, end, other.rect)) crossings += 1
    }
    for (const obstacle of obstacles) data += overlapArea(rect, obstacle)
    for (const [position, mark] of anchors.entries()) if (position !== self) data += overlapArea(rect, mark) * 4
    const outside = outsideArea(rect, bounds)
    return {
      total: outside * 1000 + labels * 60 + data * 3 + crossings * 400 + distance * 1.5 + rank * 4,
      dirty: outside + labels + data,
      clash: outside + labels,
    }
  }

  const best = (index: number, others: readonly (Placed | undefined)[]) => {
    const { anchor, width, height } = callouts[index]
    let winner: { rect: Rect; total: number; dirty: number; clash: number } | undefined
    for (const distance of distances) {
      for (const [rank, direction] of DIRECTIONS.entries()) {
        const raw = candidate(anchor, width, height, direction, distance)
        for (const [extra, rect] of [raw, clamp(raw, bounds)].entries()) {
          if (extra === 1 && rect.x === raw.x && rect.y === raw.y) continue
          // a box pushed inside sits further from its anchor than its distance says
          const moved = Math.hypot(rect.x - raw.x, rect.y - raw.y)
          const scored = cost(rect, index, anchor, others, rank, distance + moved)
          if (!winner || scored.total < winner.total) winner = { rect, ...scored }
        }
      }
    }
    return winner!
  }

  const placed: (Placed | undefined)[] = callouts.map(() => undefined)
  const scores: { dirty: number; clash: number }[] = callouts.map(() => ({ dirty: 0, clash: 0 }))
  const settle = (index: number) => {
    const found = best(index, placed)
    const { end } = leaderOf(callouts[index].anchor, found.rect, markerRadius)
    placed[index] = { rect: found.rect, anchor: callouts[index].anchor, end, id: callouts[index].id }
    scores[index] = { dirty: found.dirty, clash: found.clash }
  }

  for (const { position } of order) settle(position)
  for (let pass = 0; pass < 2; pass += 1) for (const { position } of order) settle(position)

  // automatic callouts give way: drop those that still clash, lowest priority first, and settle the rest again
  const hidden = new Set<number>()
  if (dropOverlapping) {
    for (const { position } of [...order].reverse()) {
      if (scores[position].clash <= 0) continue
      hidden.add(position)
      placed[position] = undefined
      for (const { position: other } of order) if (!hidden.has(other)) settle(other)
    }
  }

  return callouts.map((callout, index) => {
    const spot = placed[index]
    const rect = spot?.rect ?? candidate(callout.anchor, callout.width, callout.height, DIRECTIONS[0], distances[0])
    return {
      ...callout,
      x: rect.x,
      y: rect.y,
      leader: leaderOf(callout.anchor, rect, markerRadius).leader,
      overlap: Math.round(scores[index].dirty),
      hidden: hidden.has(index),
    }
  })
}

/** Rough width factors of characters, relative to the font size, for a sans-serif UI font. */
function charWidth(char: string) {
  if (/[iljtf.,:;'!|ı]/.test(char)) return 0.3
  if (/[mwMW@]/.test(char)) return 0.85
  if (/[A-ZÄÖÜ]/.test(char)) return 0.66
  if (/[0-9]/.test(char)) return 0.56
  if (char === " ") return 0.28
  return 0.52
}

/** Estimated width in pixels of `text` at `fontSize`; close enough to size label boxes without measuring the DOM. */
export function estimateTextWidth(text: string, fontSize = 12) {
  let width = 0
  for (const char of text) width += charWidth(char)
  return Math.ceil(width * fontSize)
}

/**
 * Breaks `text` into lines no wider than `maxWidth`, at spaces; at most `maxLines`, the last cut with an ellipsis.
 * A single word wider than the line keeps its own line, cut.
 */
export function wrapText(text: string, maxWidth: number, fontSize = 12, maxLines = 3): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ""
  for (const word of words) {
    const next = line ? `${line} ${word}` : word
    if (!line || estimateTextWidth(next, fontSize) <= maxWidth) line = next
    else {
      lines.push(line)
      line = word
    }
  }
  if (line) lines.push(line)

  // cut until the text and an ellipsis fit
  const ellipsize = (value: string) => {
    let cut = value
    while (cut.length > 1 && estimateTextWidth(`${cut}…`, fontSize) > maxWidth) cut = cut.slice(0, -1)
    return `${cut.trimEnd()}…`
  }
  const fit = (value: string) => (estimateTextWidth(value, fontSize) > maxWidth ? ellipsize(value) : value)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines).map(fit)
    const last = kept[maxLines - 1]
    kept[maxLines - 1] = last.endsWith("…") ? last : ellipsize(last)
    return kept
  }
  return lines.map(fit)
}

/** True when `value` is an annotation the charts can draw; for checks of untyped input. */
export function isAnnotation(value: unknown): value is ChartAnnotation {
  if (!value || typeof value !== "object") return false
  const item = value as Record<string, unknown>
  const position = (v: unknown) => typeof v === "string" || (typeof v === "number" && Number.isFinite(v))
  if (item.type === "point") return position(item.x) && typeof item.label === "string"
  if (item.type === "range") return position(item.from) && position(item.to)
  if (item.type === "line") return position(item.value)
  return false
}
