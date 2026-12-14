/**
 * Frames of keyed marks and the morph between two of them. A frame is everything one picture of a chart holds,
 * in pixels: rectangles, lines, circles and text, each with a stable `key`. `interpolateFrame(a, b, t)` moves
 * marks with the same key, lets new marks enter and old ones leave, and counts numbers up; same inputs, same
 * output, so frames can be rendered one by one for a player or a video.
 */
import { clamp01, easingOf, lerp, staggered, type Easing, type EasingName } from "@/lib/core/motion/ease"
import { mixColor, type MarkColor } from "@/lib/core/motion/color"
import { sampleTimeline, type Timeline } from "@/lib/core/motion/timeline"

type MarkBase<TShape> = {
  /** Stable identity across frames: marks with the same key morph into each other. */
  key: string
  /** 0..1, default 1. */
  opacity?: number
  /** What the mark looks like just before it appears (default: invisible in place). */
  enter?: Partial<Omit<TShape, "kind">> & { opacity?: number }
  /** What it looks like when it has left (default: invisible in place). */
  exit?: Partial<Omit<TShape, "kind">> & { opacity?: number }
}

type RectShape = {
  kind: "rect"
  x: number
  y: number
  width: number
  height: number
  /** Corner radius, clamped to half the shorter side. */
  radius?: number
  fill: MarkColor
  stroke?: MarkColor
  strokeWidth?: number
}

export type RectMark = RectShape & MarkBase<RectShape>

type CircleShape = {
  kind: "circle"
  cx: number
  cy: number
  r: number
  fill: MarkColor
  stroke?: MarkColor
  strokeWidth?: number
}

export type CircleMark = CircleShape & MarkBase<CircleShape>

type PathShape = {
  kind: "path"
  /** A polyline through these points. */
  points: [number, number][]
  stroke: MarkColor
  strokeWidth: number
  /** Share of the line drawn from its start, 0..1 (default 1): a line drawing in. */
  drawn?: number
  dash?: string
}

export type PathMark = PathShape & MarkBase<PathShape>

type TextShape = {
  kind: "text"
  x: number
  /** The baseline, or the middle of the text with `baseline: "middle"`. */
  y: number
  text: string
  /** A number the text shows: morphs count it up or down, the text is `format(value)` at every frame. */
  value?: number
  format?: (value: number) => string
  size: number
  weight?: number
  anchor?: "start" | "middle" | "end"
  baseline?: "alphabetic" | "middle"
  fill: MarkColor
  /** An outline in this colour behind the glyphs, so text stays legible on marks. */
  halo?: MarkColor
  /** Digits of equal width. */
  tabular?: boolean
}

export type TextMark = TextShape & MarkBase<TextShape>

export type Mark = RectMark | CircleMark | PathMark | TextMark

export type Frame = {
  width: number
  height: number
  marks: Mark[]
}

export type MorphOptions = {
  /** Easing of the morph (default linear: the timeline usually eases already). */
  easing?: EasingName | Easing
  /** 1 moves every mark together (default); towards 0 marks start one after another. */
  stagger?: number
}

// ---- matching ------------------------------------------------------------------------------------------------------

export type KeyMatch<T> = { update: [T, T][]; enter: T[]; exit: T[] }

/** Pairs of marks with the same key and kind; marks only in `b` enter, marks only in `a` exit. */
export function matchByKey<T extends { key: string; kind?: string }>(a: readonly T[], b: readonly T[]): KeyMatch<T> {
  const before = new Map(a.map((mark) => [mark.key, mark]))
  const update: [T, T][] = []
  const enter: T[] = []
  for (const mark of b) {
    const previous = before.get(mark.key)
    if (previous && previous.kind === mark.kind) update.push([previous, mark])
    else enter.push(mark)
  }
  const after = new Set(update.map(([, mark]) => mark.key))
  return { update, enter, exit: a.filter((mark) => !after.has(mark.key)) }
}

// ---- interpolation -------------------------------------------------------------------------------------------------

const opacityOf = (mark: { opacity?: number }) => mark.opacity ?? 1

/** Points resampled to `count` points along their index, so lines of other lengths can morph. */
export function resample(points: readonly [number, number][], count: number): [number, number][] {
  if (!points.length || count <= 0) return []
  if (points.length === count) return points.map((point) => [point[0], point[1]])
  if (points.length === 1) return Array.from({ length: count }, () => [points[0][0], points[0][1]])
  return Array.from({ length: count }, (_, index) => {
    const position = count === 1 ? 0 : (index / (count - 1)) * (points.length - 1)
    const low = Math.floor(position)
    const high = Math.min(points.length - 1, low + 1)
    const k = position - low
    return [lerp(points[low][0], points[high][0], k), lerp(points[low][1], points[high][1], k)]
  })
}

/** The mark between `a` and `b` (same kind) at t; t may overshoot for springy easings. */
export function lerpMark<T extends Mark>(a: T, b: T, t: number): T {
  const k = clamp01(t)
  const opacity = clamp01(lerp(opacityOf(a), opacityOf(b), t))
  switch (b.kind) {
    case "rect": {
      const x = a as RectMark
      return {
        ...b,
        x: lerp(x.x, b.x, t),
        y: lerp(x.y, b.y, t),
        width: Math.max(0, lerp(x.width, b.width, t)),
        height: Math.max(0, lerp(x.height, b.height, t)),
        radius: Math.max(0, lerp(x.radius ?? 0, b.radius ?? 0, k)),
        fill: mixColor(x.fill, b.fill, k),
        stroke: b.stroke && x.stroke ? mixColor(x.stroke, b.stroke, k) : b.stroke,
        strokeWidth: lerp(x.strokeWidth ?? b.strokeWidth ?? 0, b.strokeWidth ?? 0, k),
        opacity,
      } as T
    }
    case "circle": {
      const x = a as CircleMark
      return {
        ...b,
        cx: lerp(x.cx, b.cx, t),
        cy: lerp(x.cy, b.cy, t),
        r: Math.max(0, lerp(x.r, b.r, t)),
        fill: mixColor(x.fill, b.fill, k),
        stroke: b.stroke && x.stroke ? mixColor(x.stroke, b.stroke, k) : b.stroke,
        opacity,
      } as T
    }
    case "path": {
      const x = a as PathMark
      const count = Math.max(x.points.length, b.points.length)
      const from = resample(x.points, count)
      const to = resample(b.points, count)
      return {
        ...b,
        points: from.map((point, index) => [lerp(point[0], to[index][0], t), lerp(point[1], to[index][1], t)]),
        stroke: mixColor(x.stroke, b.stroke, k),
        strokeWidth: Math.max(0, lerp(x.strokeWidth, b.strokeWidth, k)),
        drawn: clamp01(lerp(x.drawn ?? 1, b.drawn ?? 1, k)),
        opacity,
      } as T
    }
    default: {
      const x = a as TextMark
      const counting = x.value !== undefined && b.value !== undefined
      const value = counting ? lerp(x.value as number, b.value as number, k) : b.value
      const format = b.format ?? x.format
      return {
        ...b,
        x: lerp(x.x, b.x, t),
        y: lerp(x.y, b.y, t),
        size: lerp(x.size, b.size, k),
        fill: mixColor(x.fill, b.fill, k),
        value,
        text: counting && format ? format(value as number) : k < 0.5 ? x.text : b.text,
        opacity,
      } as T
    }
  }
}

/** A mark as it looks before it enters or after it leaves: its `enter` / `exit` values, invisible by default. */
function edgeOf<T extends Mark>(mark: T, side: "enter" | "exit"): T {
  return { ...mark, opacity: 0, ...mark[side] } as T
}

/** The frame between `a` and `b` at t (0..1). Exits are drawn first, under the rest; then `b`'s marks in order. */
export function interpolateFrame(a: Frame, b: Frame, t: number, options: MorphOptions = {}): Frame {
  if (t <= 0) return a
  if (t >= 1) return b
  const ease = easingOf(options.easing)
  const overlap = options.stagger ?? 1
  const eased = ease(t)
  const match = matchByKey(a.marks, b.marks)
  const updates = new Map(match.update.map(([from, to]) => [to.key, from]))
  const moving = b.marks.length
  const marks: Mark[] = match.exit.map((mark) => lerpMark(mark, edgeOf(mark, "exit"), eased))
  b.marks.forEach((mark, index) => {
    const local = overlap >= 1 ? eased : ease(staggered(t, index, moving, overlap))
    const from = updates.get(mark.key) ?? edgeOf(mark, "enter")
    marks.push(lerpMark(from, mark, local))
  })
  return { width: lerp(a.width, b.width, eased), height: lerp(a.height, b.height, eased), marks }
}

/** The frame of a list of frames at a continuous position: 2.4 is 40 % of the way from frame 2 to frame 3. */
export function frameAtPosition(frames: readonly Frame[], position: number, options: MorphOptions = {}): Frame {
  if (!frames.length) return { width: 0, height: 0, marks: [] }
  const last = frames.length - 1
  const p = Math.max(0, Math.min(last, Number.isFinite(position) ? position : 0))
  const index = Math.min(last, Math.floor(p))
  const t = p - index
  if (t <= 0 || index >= last) return frames[index]
  return interpolateFrame(frames[index], frames[index + 1], t, options)
}

/**
 * The frame of a list of states (one per timeline state) at `seconds`: holds show their state, transitions morph
 * with the easing of `options` applied to the linear progress, so springy easings can overshoot.
 */
export function timelineFrame(
  frames: readonly Frame[],
  timeline: Timeline,
  seconds: number,
  options: MorphOptions = {}
): Frame {
  if (!frames.length) return { width: 0, height: 0, marks: [] }
  const sample = sampleTimeline(timeline, seconds)
  const from = frames[Math.min(sample.from, frames.length - 1)]
  if (sample.kind !== "transition") return from
  return interpolateFrame(from, frames[Math.min(sample.to, frames.length - 1)], sample.progress, options)
}
