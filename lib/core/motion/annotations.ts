/**
 * Timed annotations for animated charts: a label that shows from one step of the data to another (a note on a
 * bar race, an event line on a line race, a callout on a tile). They are marks of the frame like every other, so
 * they are a pure function of the position: scrubbing to a time shows the same note, and the frame export
 * writes them into every file.
 *
 * Times are positions on the data's steps (2.5 is half-way from step 2 to step 3), written as a step label
 * ("2008") or a number. The chart's timeline turns time into a position, so a note follows holds and easing.
 */
import { clamp01 } from "@/lib/core/motion/ease"
import type { MarkColor } from "@/lib/core/motion/color"
import type { Frame, Mark, TextMark } from "@/lib/core/motion/frame"
import { textWidth } from "@/lib/core/motion/scale"
import { wrapLines } from "@/lib/core/motion/tile-map"

export type MotionAnnotation = {
  /** The text. */
  label: string
  /** When it appears: a step label ("2008") or a position (a number that is not a step label). */
  from: number | string
  /** When it goes (default 2 steps after `from`); a time at or past the last step keeps it to the end. */
  to?: number | string
  /** An event line at this step on the time axis (line race); without it the note sits in the chart's corner. */
  at?: number | string
  /** The key of a series (bar race, line race) or a tile (map over time) the label points at. */
  target?: string
  /** Colour of the event line and the label's marker (default `foreground`). */
  color?: MarkColor
}

/** Where a chart puts its annotations. */
export type AnnotationPlace = {
  width: number
  height: number
  fontSize: number
  /** The corner for notes: their first baseline, the side they align to and how wide they may get. */
  note: { x: number; y: number; anchor: "start" | "end"; width: number }
  /** The x of a position on the time axis, and the top and bottom of the plot, for event lines. */
  event?: { x: (position: number) => number; top: number; bottom: number }
}

/** How long a label fades in and out, in steps. */
const FADE = 0.2

/** A step label or a number as a position on the steps: a label that names a step wins over the number as such. */
export function resolveStep(labels: readonly string[], value: number | string | undefined): number | undefined {
  if (value === undefined || value === null) return undefined
  const text = String(value).trim()
  const index = labels.indexOf(text)
  if (index >= 0) return index
  if (typeof value === "number" && Number.isFinite(value)) return value
  const number = Number(text)
  if (text !== "" && Number.isFinite(number)) {
    // a year between two labelled years ("1995" between 1990 and 2000): its place between them
    const numeric = labels.map(Number)
    if (numeric.length > 1 && numeric.every(Number.isFinite)) {
      for (let step = 0; step + 1 < numeric.length; step++) {
        const [a, b] = [numeric[step], numeric[step + 1]]
        if ((number - a) * (number - b) <= 0 && a !== b) return step + (number - a) / (b - a)
      }
    }
  }
  return undefined
}

export type AnnotationWindow = { from: number; to: number; at?: number }

/** The window of an annotation in positions; undefined when `from` names no step. */
export function annotationWindow(labels: readonly string[], annotation: MotionAnnotation): AnnotationWindow | undefined {
  const from = resolveStep(labels, annotation.from)
  if (from === undefined) return undefined
  const to = resolveStep(labels, annotation.to) ?? from + 2
  const at = resolveStep(labels, annotation.at)
  return { from, to: Math.max(from, to), at }
}

/**
 * How visible an annotation is at a position, 0..1: it fades in over a fifth of a step from `from`, out over a
 * fifth of a step before `to`; at the first step it is there at once, and with `to` at or past the last step it
 * stays to the end.
 */
export function annotationOpacity(window: AnnotationWindow, position: number, last: number): number {
  if (position < window.from - 1e-9) return 0
  const fadeIn = window.from <= 1e-9 ? 1 : clamp01((position - window.from) / FADE + 1e-9)
  const fadeOut = window.to >= last - 1e-9 ? 1 : clamp01((window.to - position) / FADE)
  return Math.min(fadeIn, fadeOut)
}

const findMark = (frame: Frame, key: string, kinds: readonly string[]) =>
  [key, ...kinds.map((kind) => `${kind}:${key}`)].map((candidate) => frame.marks.find((mark) => mark.key === candidate)).find(Boolean)

/**
 * The marks of the annotations at a position, laid out for a frame: notes stack in the chart's corner, event
 * lines stand on the time axis with their label at the top, labels with a `target` sit next to that bar, line
 * head or tile. Keys start with `annotation:`, so they morph and fade like the rest.
 */
export function annotationMarks(annotations: readonly MotionAnnotation[], labels: readonly string[], position: number, frame: Frame, place: AnnotationPlace): Mark[] {
  const marks: Mark[] = []
  const last = Math.max(0, labels.length - 1)
  const size = place.fontSize
  const line = size * 1.3
  let noteY = place.note.y
  annotations.forEach((annotation, index) => {
    const window = annotationWindow(labels, annotation)
    if (!window || !annotation.label) return
    const opacity = annotationOpacity(window, position, last)
    if (opacity <= 0.001) return
    const key = `annotation:${index}`
    const color = annotation.color ?? "foreground"
    const text = (x: number, y: number, value: string, anchor: TextMark["anchor"], suffix = ""): TextMark => ({
      kind: "text",
      key: `${key}${suffix}`,
      x,
      y,
      text: value,
      size,
      weight: 600,
      anchor,
      fill: "foreground",
      halo: "background",
      opacity,
    })

    // an event line on the time axis
    const at = window.at
    if (at !== undefined && place.event) {
      const x = place.event.x(Math.max(0, Math.min(last, at)))
      // the line only shows once the race has reached its step
      const reached = clamp01((position - at) / FADE + 1) * opacity
      if (reached <= 0.001) return
      marks.push({ kind: "path", key: `${key}:line`, points: [[x, place.event.top], [x, place.event.bottom]], stroke: color, strokeWidth: 1.25, dash: "4 3", opacity: reached })
      const room = place.width - x - 6
      const anchor = room < Math.min(textWidth(annotation.label, size), place.width * 0.3) ? "end" : "start"
      const lines = wrapLines(annotation.label, size, Math.max(40, anchor === "start" ? room : x - 6), 2)
      lines.forEach((value, row) => marks.push({ ...text(anchor === "start" ? x + 5 : x - 5, place.event!.top + size + row * line, value, anchor, row ? `:${row}` : ""), opacity: reached }))
      return
    }

    // a label next to a bar, a line head or a tile
    if (annotation.target) {
      const mark = findMark(frame, annotation.target, ["bar", "head", "tile"])
      if (mark?.kind === "rect" && mark.key.startsWith("tile")) {
        const cx = mark.x + mark.width / 2
        const lines = wrapLines(annotation.label, size, Math.max(60, place.width * 0.4), 2)
        const top = mark.y - 6 - (lines.length - 1) * line
        marks.push({ kind: "rect", key: `${key}:ring`, x: mark.x - 2, y: mark.y - 2, width: mark.width + 4, height: mark.height + 4, radius: (mark.radius ?? 0) + 2, fill: "transparent", stroke: color, strokeWidth: 2, opacity })
        lines.forEach((value, row) => {
          const half = textWidth(value, size) / 2
          const x = Math.max(half + 2, Math.min(place.width - half - 2, cx))
          marks.push(text(x, Math.max(size, top + row * line), value, "middle", row ? `:${row}` : ""))
        })
        return
      }
      if (mark?.kind === "rect") {
        // after the value label of the bar; on a narrow chart, a ring around the bar and the text as a note
        const value = frame.marks.find((item) => item.key === `value:${annotation.target}`)
        const middle = mark.y + mark.height / 2
        const after = value?.kind === "text" ? value.x + textWidth(value.text, value.size) + 10 : mark.x + mark.width + 8
        const shown = opacity * clamp01(mark.opacity ?? 1)
        if (after + textWidth(annotation.label, size) <= place.width - 4) {
          marks.push({ ...text(after, middle, annotation.label, "start"), baseline: "middle", opacity: shown })
          return
        }
        marks.push({ kind: "rect", key: `${key}:ring`, x: mark.x - 2, y: mark.y - 2, width: mark.width + 4, height: mark.height + 4, radius: (mark.radius ?? 0) + 2, fill: "transparent", stroke: color, strokeWidth: 2, opacity: shown })
      }
      if (mark?.kind === "circle") {
        // above the head, to its left: the names at the heads keep the right side
        const left = mark.cx - 8 - textWidth(annotation.label, size) >= 4
        marks.push(
          { kind: "circle", key: `${key}:ring`, cx: mark.cx, cy: mark.cy, r: mark.r + 4, fill: "transparent", stroke: color, strokeWidth: 1.5, opacity },
          text(left ? mark.cx - 8 : mark.cx + 8, Math.max(size, mark.cy - mark.r - 8), annotation.label, left ? "end" : "start")
        )
        return
      }
    }

    // a note in the chart's corner, wrapped, stacked under the notes before it
    const lines = wrapLines(annotation.label, size, Math.max(60, place.note.width), 3)
    lines.forEach((value, row) => marks.push(text(place.note.x, noteY + row * line, value, place.note.anchor, row ? `:${row}` : "")))
    noteY += lines.length * line + size * 0.4
  })
  return marks
}

/** A frame with the annotations at a position drawn on top. */
export function annotateFrame(frame: Frame, annotations: readonly MotionAnnotation[] | undefined, labels: readonly string[], position: number, place: AnnotationPlace): Frame {
  if (!annotations?.length) return frame
  return { ...frame, marks: [...frame.marks, ...annotationMarks(annotations, labels, position, frame, place)] }
}

/** The labels of the annotations showing at a position (more than half visible), for the text alternative. */
export function activeAnnotations(annotations: readonly MotionAnnotation[] | undefined, labels: readonly string[], position: number): string[] {
  const last = Math.max(0, labels.length - 1)
  return (annotations ?? []).flatMap((annotation) => {
    const window = annotationWindow(labels, annotation)
    return window && annotation.label && annotationOpacity(window, position, last) > 0.5 ? [annotation.label] : []
  })
}
