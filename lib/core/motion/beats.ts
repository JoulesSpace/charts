/**
 * Beats: when things happen in an animated chart, in seconds on its timeline. A step is reached, the bars
 * settle, one bar overtakes another, the lead changes, a note appears or goes, the animation ends. Editors put
 * markers there and snap clips to them; the chart's player shows them on its scrubber.
 *
 * Beats come from the same code that draws the frames: the timeline's segments, its easing (inverted, not
 * re-derived) and the race's own value and lead functions, so a beat's time is the moment the frame shows it.
 */
import { annotationWindow, type MotionAnnotation } from "@/lib/core/motion/annotations"
import { raceValueAt, type BarRaceModel, type RaceStep } from "@/lib/core/motion/bar-race"
import { easingOf, type Easing, type EasingName } from "@/lib/core/motion/ease"
import { lineRaceState, type LineRaceModel } from "@/lib/core/motion/line-race"
import { positionAt, type Timeline } from "@/lib/core/motion/timeline"

export type BeatKind = "step-start" | "bar-lands" | "overtake" | "leader-change" | "annotation-start" | "annotation-end" | "end"

export type MotionBeat = {
  /** Seconds on the timeline, like every time in the motion core. */
  time: number
  kind: BeatKind
  /** The series, item or annotation it is about ("overtake": the one that passes). */
  key?: string
  /** A short text: the step label, "Riverton passes Lakeside", the note. */
  label?: string
  /** The step of the data it belongs to (the step reached, or the step before an overtake). */
  step?: number
  /** The position on the steps at that time. */
  position: number
}

const order: Record<BeatKind, number> = { "annotation-end": 0, "step-start": 1, "bar-lands": 2, overtake: 3, "leader-change": 4, "annotation-start": 5, end: 6 }

/** Rounded to microseconds, as the timeline rounds its segments. */
const micro = (value: number) => Math.round(value * 1e6) / 1e6

/** Beats sorted by time, then by kind (an annotation ends before the next starts at the same time). */
export function sortBeats(beats: MotionBeat[]): MotionBeat[] {
  return beats.sort((a, b) => a.time - b.time || order[a.kind] - order[b.kind] || (a.key ?? "").localeCompare(b.key ?? ""))
}

/**
 * The time at which the timeline first reaches a position: the end of the move into a step (or the start of its
 * hold), and inside a move the moment its eased progress gets there. The inverse of `positionAt`.
 */
export function timeAtPosition(timeline: Timeline, position: number, easing?: EasingName | Easing): number {
  const last = timeline.count - 1
  const p = Math.max(0, Math.min(last, position))
  if (p <= 0) return 0
  const low = Math.floor(p)
  const share = p - low
  const ease = easingOf(easing)
  for (const segment of timeline.segments) {
    if (segment.kind === "hold" && segment.from === p) return segment.start
    if (segment.kind !== "transition") continue
    if (segment.to === p) return segment.end
    if (segment.from !== low || share <= 0) continue
    // the first progress at which the eased share reaches `share` (bisection; springs may pass it earlier)
    let a = 0
    let b = 1
    for (let index = 0; index < 50; index++) {
      const middle = (a + b) / 2
      if (ease(middle) >= share) b = middle
      else a = middle
    }
    return micro(segment.start + b * (segment.end - segment.start))
  }
  // no move into this step (a cut): the moment the next state shows
  const next = timeline.segments.find((segment) => segment.from >= Math.ceil(p) || segment.to >= Math.ceil(p))
  return next ? next.start : timeline.duration
}

/** The time each step is reached, one per step. */
export function stepTimes(timeline: Timeline): number[] {
  return Array.from({ length: timeline.count }, (_, index) => timeAtPosition(timeline, index))
}

/** The beat nearest to a time within `tolerance` seconds (default 0.15), or the time itself. */
export function snapToBeat(time: number, beats: readonly Pick<MotionBeat, "time">[], tolerance = 0.15): number {
  let best = time
  let distance = tolerance
  for (const beat of beats) {
    const gap = Math.abs(beat.time - time)
    // the earlier beat wins a tie
    if (gap < distance || (gap === distance && best === time)) {
      distance = gap
      best = beat.time
    }
  }
  return best
}

type BeatOptions = {
  /** The easing of the position, as the chart uses it (`positionAt(timeline, t, easing)`). */
  easing?: EasingName | Easing
  annotations?: readonly MotionAnnotation[]
}

/** Step starts, settling bars (where the timeline holds), annotations and the end: the beats every chart has. */
function commonBeats(steps: readonly { label: string }[], timeline: Timeline, options: BeatOptions): MotionBeat[] {
  const beats: MotionBeat[] = []
  const labels = steps.map((step) => step.label)
  steps.forEach((step, index) => {
    const time = timeAtPosition(timeline, index, options.easing)
    beats.push({ time, kind: "step-start", label: step.label, step: index, position: index })
    const hold = timeline.segments.find((segment) => segment.kind === "hold" && segment.from === index)
    if (hold && hold.end > hold.start) beats.push({ time, kind: "bar-lands", label: step.label, step: index, position: index })
  })
  options.annotations?.forEach((annotation, index) => {
    const window = annotationWindow(labels, annotation)
    if (!window || !annotation.label) return
    const last = steps.length - 1
    beats.push({ time: timeAtPosition(timeline, window.from, options.easing), kind: "annotation-start", key: `annotation:${index}`, label: annotation.label, position: Math.min(last, window.from) })
    if (window.to < last) beats.push({ time: timeAtPosition(timeline, window.to, options.easing), kind: "annotation-end", key: `annotation:${index}`, label: annotation.label, position: window.to })
  })
  beats.push({ time: timeline.duration, kind: "end", position: positionAt(timeline, timeline.duration, options.easing) })
  return beats
}

/** The leader among values (largest first; ties by series order), or undefined. */
function leaderOf(steps: readonly RaceStep[], keys: readonly string[], position: number) {
  let best: string | undefined
  let high = -Infinity
  for (const key of keys) {
    const value = raceValueAt(steps, key, position)
    if (value !== undefined && value > high) {
      high = value
      best = key
    }
  }
  return best
}

/**
 * The beats of a bar race: every step, the bars settling where the timeline holds, every overtake among the bars
 * on screen (the moment the two values are equal, where the bars pass each other), every change of the leader,
 * the annotations and the end.
 */
export function barRaceBeats(model: BarRaceModel, timeline: Timeline, options: BeatOptions = {}): MotionBeat[] {
  const { steps, series } = model
  const beats = commonBeats(steps, timeline, options)
  const keys = series.map((item) => item.key)
  const name = (key: string) => series.find((item) => item.key === key)?.label ?? key
  const top = model.layout.top
  for (let step = 0; step + 1 < steps.length; step++) {
    for (let a = 0; a < keys.length; a++) {
      for (let b = a + 1; b < keys.length; b++) {
        const [a0, a1, b0, b1] = [steps[step].values[keys[a]], steps[step + 1].values[keys[a]], steps[step].values[keys[b]], steps[step + 1].values[keys[b]]]
        if (![a0, a1, b0, b1].every(Number.isFinite)) continue
        const d0 = (a0 as number) - (b0 as number)
        const d1 = (a1 as number) - (b1 as number)
        if (d0 === 0 || d1 === 0 || Math.sign(d0) === Math.sign(d1)) continue
        const position = step + d0 / (d0 - d1)
        // only bars on screen: one of the two is within the top at that moment
        const value = raceValueAt(steps, keys[a], position) as number
        const above = keys.filter((key) => (raceValueAt(steps, key, position) ?? -Infinity) > value + 1e-9).length
        if (above >= top) continue
        const passer = d1 > 0 ? keys[a] : keys[b]
        const passed = passer === keys[a] ? keys[b] : keys[a]
        const time = timeAtPosition(timeline, position, options.easing)
        beats.push({ time, kind: "overtake", key: passer, label: `${name(passer)} > ${name(passed)}`, step, position })
        const before = leaderOf(steps, keys, position - 1e-6)
        const after = leaderOf(steps, keys, position + 1e-6)
        if (before !== after && after === passer) beats.push({ time, kind: "leader-change", key: passer, label: name(passer), step, position })
      }
    }
  }
  return sortBeats(beats)
}

/** The beats of a size ladder: each bar enters at its step and lands (has grown to its value) when the move ends. */
export function ladderBeats(items: readonly { key: string; label?: string }[], timeline: Timeline): MotionBeat[] {
  const beats: MotionBeat[] = []
  items.forEach((item, index) => {
    const time = timeAtPosition(timeline, index)
    const move = timeline.segments.find((segment) => segment.kind === "transition" && segment.to === index)
    beats.push({ time: move ? move.start : time, kind: "step-start", key: item.key, label: item.label ?? item.key, step: index, position: Math.max(0, index - 1) })
    beats.push({ time, kind: "bar-lands", key: item.key, label: item.label ?? item.key, step: index, position: index })
  })
  beats.push({ time: timeline.duration, kind: "end", position: timeline.count - 1 })
  return sortBeats(beats)
}

/**
 * The beats of a line race: every step, every change of the line in front (when its colour has passed half-way,
 * as the frame draws it), the annotations and the end.
 */
export function lineRaceBeats(model: LineRaceModel, timeline: Timeline, options: BeatOptions = {}): MotionBeat[] {
  const beats = commonBeats(model.steps, timeline, options)
  const leader = (p: number) => {
    const heads = lineRaceState(model, p).heads
    let best = -1
    heads.forEach((head, index) => {
      if (head.value !== undefined && head.lead > 0.5 && (best < 0 || head.lead > heads[best].lead)) best = index
    })
    return best
  }
  const grid = 16
  let previous = leader(0)
  for (let index = 1; index <= model.last * grid; index++) {
    const p = index / grid
    const now = leader(p)
    if (now === previous) continue
    // the moment between the two grid points where the lead passes
    let a = (index - 1) / grid
    let b = p
    for (let round = 0; round < 30; round++) {
      const middle = (a + b) / 2
      if (leader(middle) === previous) a = middle
      else b = middle
    }
    if (now >= 0) {
      const item = model.series[now]
      beats.push({ time: timeAtPosition(timeline, b, options.easing), kind: "leader-change", key: item.key, label: item.label ?? item.key, step: Math.floor(b), position: b })
    }
    previous = now
  }
  return sortBeats(beats)
}

/** The beats of a map over time: every step, each new note of the data, the annotations and the end. */
export function tileMapBeats(steps: readonly { label: string; note?: string }[], timeline: Timeline, options: BeatOptions = {}): MotionBeat[] {
  const beats = commonBeats(steps, timeline, options)
  steps.forEach((step, index) => {
    if (step.note && step.note !== steps[index - 1]?.note) {
      beats.push({ time: timeAtPosition(timeline, index, options.easing), kind: "annotation-start", key: `note:${index}`, label: step.note, step: index, position: index })
    }
  })
  return sortBeats(beats)
}
