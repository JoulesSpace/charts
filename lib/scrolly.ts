// Scrollytelling maths, pure (no React, no DOM), so it can be tested and reused for an own layout.
// - scrollState: from the measured step boxes and a reading line, which step is active, how far each step is
//   read (0..1) and how far the whole story is. A step reaches from its own top to the top of the next step, so
//   the progress keeps moving through the gap between two steps.
// - stepHash / parseStepHash: deep links per step ("#step-3", counted from 1, with an optional prefix).
// - wheelStyle: the slide-like look of a step by its distance from the reading line.

/** One step box in the coordinates of the scroll viewport (0 is its top edge). */
export type StepBox = { top: number; bottom: number }

export type ScrollState = {
  /** The active step: the last one whose top has passed the reading line (0 before the first). */
  index: number
  /** How far each step is read, 0..1. */
  progress: number[]
  /** How far the whole story is read, 0..1. */
  overall: number
}

export const clamp01 = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0)

const between = (from: number, to: number, value: number) =>
  from === to ? (value >= to ? 1 : 0) : clamp01((value - from) / (to - from))

/** The state of a story for step boxes and a reading line, both in viewport pixels. */
export function scrollState(steps: readonly StepBox[], line: number): ScrollState {
  const count = steps.length
  if (!count) return { index: 0, progress: [], overall: 0 }
  const ends = steps.map((step, position) => (position < count - 1 ? steps[position + 1].top : step.bottom))
  const progress = steps.map((step, position) => between(step.top, Math.max(step.top, ends[position]), line))
  let index = 0
  steps.forEach((step, position) => {
    if (step.top <= line) index = position
  })
  const overall = between(steps[0].top, Math.max(steps[0].top, ends[count - 1]), line)
  return { index, progress, overall }
}

/** The continuous reading position in steps: 2.4 is 40 % into the third step. */
export function readingPosition(state: ScrollState): number {
  return state.index + (state.progress[state.index] ?? 0)
}

/** The id and deep link of a step: `stepHash(2)` is "step-3", with prefix "solar-" it is "solar-step-3". */
export function stepHash(index: number, prefix = ""): string {
  return `${prefix}step-${index + 1}`
}

/** The step of a hash ("#step-3" is 2), or null when it is not a step of this story. */
export function parseStepHash(hash: string, count: number, prefix = ""): number | null {
  let text = hash.startsWith("#") ? hash.slice(1) : hash
  try {
    text = decodeURIComponent(text)
  } catch {
    return null
  }
  if (!text.startsWith(`${prefix}step-`)) return null
  const rest = text.slice(prefix.length + 5)
  if (!/^\d+$/.test(rest)) return null
  const index = Number(rest) - 1
  return index >= 0 && index < count ? index : null
}

/**
 * The slide-like look of a step at `distance` steps from the reading line (0 is on it): the step on the line is
 * fully there, its neighbours tilt back and fade, steps further away are gone (only visually).
 */
export function wheelStyle(distance: number): { rotate: number; scale: number; opacity: number } {
  const away = Math.abs(distance)
  return {
    rotate: Math.max(-50, Math.min(50, -distance * 30)),
    scale: 1 - Math.min(0.12, away * 0.06),
    opacity: clamp01(1 - (away - 0.5) * 1.5),
  }
}
