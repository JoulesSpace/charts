/**
 * A timeline: a list of states shown one after another, each held for a while, with a transition between two
 * neighbours. Time is an input, never a clock: `sampleTimeline(timeline, seconds)` always gives the same answer
 * for the same seconds, so a player, a scroll position, a test or a video exporter can ask for any moment.
 */
import { clamp01, easingOf, type Easing, type EasingName } from "@/lib/core/motion/ease"

export type SegmentKind = "intro" | "hold" | "transition" | "outro"

/** A stretch of the timeline: from `start` to `end` in seconds, showing state `from` moving to state `to`. */
export type Segment = { kind: SegmentKind; start: number; end: number; from: number; to: number }

export type Timeline = {
  /** Length in seconds. */
  duration: number
  /** Number of states. */
  count: number
  segments: Segment[]
}

export type TimelineOptions = {
  /** Number of states. */
  count: number
  /** Seconds each state stays (default 1). */
  hold?: number
  /** Seconds of each transition between two states (default 0.8); 0 cuts from one state to the next. */
  transition?: number
  /** Seconds before the first state starts its hold, showing the first state (default 0). */
  intro?: number
  /** Seconds the last state stays in addition to its hold (default 1). */
  outro?: number
  /** Per state its own hold in seconds; missing entries take `hold`. */
  holds?: readonly (number | undefined)[]
  /** Per transition (into state i + 1) its own length; missing entries take `transition`. */
  transitions?: readonly (number | undefined)[]
}

/** Rounded to microseconds, so sums of many segments do not drift between machines. */
const micro = (value: number) => Math.round(value * 1e6) / 1e6

const seconds = (value: number | undefined, fallback: number) =>
  Number.isFinite(value) ? Math.max(0, value as number) : fallback

/** Lays out the segments of a timeline. */
export function buildTimeline(options: TimelineOptions): Timeline {
  const count = Math.max(1, Math.floor(Number.isFinite(options.count) ? options.count : 1))
  const hold = seconds(options.hold, 1)
  const transition = seconds(options.transition, 0.8)
  const segments: Segment[] = []
  let time = 0
  const push = (kind: SegmentKind, length: number, from: number, to: number) => {
    if (length <= 0) return
    segments.push({ kind, start: micro(time), end: micro(time + length), from, to })
    time = micro(time + length)
  }

  push("intro", seconds(options.intro, 0), 0, 0)
  for (let index = 0; index < count; index++) {
    push("hold", seconds(options.holds?.[index], hold), index, index)
    if (index < count - 1) push("transition", seconds(options.transitions?.[index], transition), index, index + 1)
  }
  push("outro", seconds(options.outro, 1), count - 1, count - 1)
  if (!segments.length) segments.push({ kind: "hold", start: 0, end: 0, from: 0, to: 0 })
  return { duration: time, count, segments }
}

export type TimelineSample = {
  /** The time sampled, clamped to 0..duration. */
  time: number
  kind: SegmentKind
  /** The state moving away and the state arriving; equal outside transitions. */
  from: number
  to: number
  /** Share of the current segment, 0..1, not eased. */
  progress: number
  /** Eased share of a transition (0 = `from`, 1 = `to`); 0 outside transitions. May overshoot with springy easings. */
  t: number
  /** The state a reader has in mind: `from` until the middle of a transition, `to` after it. */
  index: number
}

/** The segment at a time: the first one that ends after it, so a state starts exactly at its segment's start. */
function segmentAt(timeline: Timeline, time: number) {
  const { segments } = timeline
  let low = 0
  let high = segments.length - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (time < segments[middle].end) high = middle
    else low = middle + 1
  }
  return segments[low]
}

/** Where the timeline is at `seconds`: which states, how far between them. Pure and deterministic. */
export function sampleTimeline(timeline: Timeline, seconds: number, easing?: EasingName | Easing): TimelineSample {
  const time = Math.max(0, Math.min(timeline.duration, Number.isFinite(seconds) ? seconds : 0))
  const segment = segmentAt(timeline, time)
  const length = segment.end - segment.start
  const progress = length > 0 ? clamp01((time - segment.start) / length) : 1
  const moving = segment.kind === "transition"
  const t = moving ? (progress >= 1 ? 1 : easingOf(easing)(progress)) : 0
  return {
    time,
    kind: segment.kind,
    from: segment.from,
    to: segment.to,
    progress,
    t,
    index: moving && progress >= 0.5 ? segment.to : segment.from,
  }
}

/** The continuous position at `seconds`: 2.4 is 40 % of the way from state 2 to state 3. */
export function positionAt(timeline: Timeline, seconds: number, easing?: EasingName | Easing) {
  const sample = sampleTimeline(timeline, seconds, easing)
  return sample.from + (sample.to - sample.from) * sample.t
}

/** The time in seconds at which state `index` starts its hold (after the transition into it). */
export function timeOfState(timeline: Timeline, index: number) {
  const segment = timeline.segments.find((item) => item.kind === "hold" && item.from === index)
  return segment ? segment.start : index <= 0 ? 0 : timeline.duration
}

/**
 * The times of every frame at a frame rate: frame i is at i / fps, the last one at the end. Computed from the
 * index, never added up, so frame 1800 is exactly at 60 s.
 */
export function frameTimes(duration: number, fps = 30): number[] {
  const rate = Math.max(1, fps)
  const count = Math.max(1, Math.round(Math.max(0, duration) * rate) + 1)
  return Array.from({ length: count }, (_, index) => Math.min(duration, index / rate))
}
