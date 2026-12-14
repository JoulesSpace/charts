/**
 * Helpers for smooth, continuous races, all pure: the state at a position is a function of that position alone.
 * - Signals sampled on a fine grid of positions and smoothed with a triangle kernel, so a value that jumps
 *   (a rank, a label order, the leader) glides instead, and still lands exactly on the data at the end.
 * - Monotone cubic curves through data points (no overshoot between points, no kinks at them).
 * - Moving averages, and keyframes computed up front at a frame rate.
 */
import { clamp01, lerp } from "@/lib/core/motion/ease"
import { frameTimes } from "@/lib/core/motion/timeline"

// ---- signals on a grid ---------------------------------------------------------------------------------------------

/** A signal sampled at `perStep` points per step of the data, from position 0 to `last`. */
export type GridSignal = { perStep: number; samples: Float64Array }

/** The grid resolution for `count` signals over `last` steps: fine for short races, coarser for very long ones. */
export function gridResolution(last: number, count: number, budget = 2_000_000) {
  const steps = Math.max(1, last)
  return Math.max(4, Math.min(32, Math.floor(budget / (steps * Math.max(1, count)))))
}

/** Samples `value(position)` at every grid point from 0 to `last`. */
export function sampleGrid(last: number, perStep: number, value: (position: number) => number): GridSignal {
  const count = Math.max(1, Math.round(Math.max(0, last) * perStep) + 1)
  const samples = new Float64Array(count)
  for (let index = 0; index < count; index++) samples[index] = value(index / perStep)
  return { perStep, samples }
}

/** The signal at a position, linearly between its two nearest grid points. */
export function gridAt(signal: GridSignal, position: number) {
  const { samples, perStep } = signal
  const x = Math.max(0, Math.min(samples.length - 1, position * perStep))
  const low = Math.floor(x)
  const high = Math.min(samples.length - 1, low + 1)
  return lerp(samples[low], samples[high], x - low)
}

/**
 * The signal smoothed over `width` steps around a position, with a triangle kernel: a jump becomes an S-shaped
 * glide of about `width` steps centred on the jump. Continuous in the position, deterministic. Towards the last
 * position the kernel narrows, so the end shows the exact data (the end state of a race is never half-way).
 */
export function smoothAt(signal: GridSignal, position: number, width: number) {
  const { samples, perStep } = signal
  const last = samples.length - 1
  const x = Math.max(0, Math.min(last, position * perStep))
  const half = Math.min((Math.max(0, width) / 2) * perStep, last - x)
  if (half <= 1 || last <= 0) return gridAt(signal, position)
  let sum = 0
  let weights = 0
  for (let index = Math.ceil(x - half); index <= Math.floor(x + half); index++) {
    const weight = 1 - Math.abs(index - x) / half
    if (weight <= 0) continue
    // before the first position the signal stays at its first value
    sum += weight * samples[Math.max(0, index)]
    weights += weight
  }
  return weights > 0 ? sum / weights : gridAt(signal, position)
}

/**
 * The signal smoothed and pushed a little past each change before it settles: `overshoot` 0.3 runs about 10 %
 * past the target. A smoothed signal plus `overshoot` times its lead over a later-starting copy of itself.
 */
export function overshootAt(signal: GridSignal, position: number, width: number, overshoot: number) {
  const now = smoothAt(signal, position, width)
  if (!(overshoot > 0) || !(width > 0)) return now
  const later = smoothAt(signal, position - width / 2, width)
  return now + overshoot * (now - later)
}

// ---- curves --------------------------------------------------------------------------------------------------------

/**
 * Tangents of a monotone cubic through the points (Fritsch-Carlson): the curve never overshoots between two
 * points, and flat stretches stay flat. `xs` must increase.
 */
export function monotoneTangents(xs: readonly number[], ys: readonly number[]): number[] {
  const n = xs.length
  if (n < 2) return new Array(n).fill(0)
  const slopes = xs.slice(1).map((x, index) => (ys[index + 1] - ys[index]) / (x - xs[index]))
  const tangents = new Array<number>(n)
  tangents[0] = slopes[0]
  tangents[n - 1] = slopes[n - 2]
  for (let index = 1; index < n - 1; index++) {
    const a = slopes[index - 1]
    const b = slopes[index]
    if (a * b <= 0) tangents[index] = 0
    else {
      // weighted harmonic mean, as in Fritsch-Butland: stays monotone with unequal spacing
      const h0 = xs[index] - xs[index - 1]
      const h1 = xs[index + 1] - xs[index]
      const w1 = 2 * h1 + h0
      const w2 = h1 + 2 * h0
      tangents[index] = (w1 + w2) / (w1 / a + w2 / b)
    }
  }
  return tangents
}

/** A cubic Hermite segment from (x0, y0) to (x1, y1) with tangents m0 and m1, at x. */
export function hermite(x0: number, y0: number, m0: number, x1: number, y1: number, m1: number, x: number) {
  const h = x1 - x0
  if (h <= 0) return y1
  const t = (x - x0) / h
  const t2 = t * t
  const t3 = t2 * t
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1
}

/** A centred moving average over `window` points (odd; even rounds up); missing values stay missing. */
export function movingAverage(values: readonly (number | undefined)[], window: number): (number | undefined)[] {
  const half = Math.floor(Math.max(1, Math.round(window)) / 2)
  if (half < 1) return [...values]
  return values.map((value, index) => {
    if (value === undefined) return undefined
    let sum = 0
    let count = 0
    for (let other = index - half; other <= index + half; other++) {
      const item = values[other]
      if (item !== undefined) {
        sum += item
        count++
      }
    }
    return sum / count
  })
}

// ---- keyframes -----------------------------------------------------------------------------------------------------

/** A state function computed up front at a frame rate, with the stored states and their times. */
export type Keyframes<T> = ((seconds: number) => T) & { fps: number; times: number[]; states: T[] }

/**
 * Computes `state(seconds)` once per frame at `fps` up front (frame i at i / fps, as `exportFrames` samples), so
 * a player or an export only looks it up. At a frame time it returns exactly the state computed for it, so
 * precomputed and computed-on-the-fly frames are the same; between two frames it interpolates with `between`
 * (default: the nearer frame).
 */
export function precompute<T>(state: (seconds: number) => T, duration: number, fps = 60, between?: (a: T, b: T, t: number) => T): Keyframes<T> {
  const rate = Math.max(1, fps)
  const times = frameTimes(duration, rate)
  const states = times.map((time) => state(time))
  const lookup = (seconds: number) => {
    const x = Math.max(0, Math.min(times.length - 1, (Number.isFinite(seconds) ? seconds : 0) * rate))
    const low = Math.floor(x + 1e-9)
    const k = x - low
    if (k < 1e-6 || low >= states.length - 1) return states[Math.min(low, states.length - 1)]
    if (k > 1 - 1e-6) return states[low + 1]
    return between ? between(states[low], states[low + 1], k) : states[k < 0.5 ? low : low + 1]
  }
  return Object.assign(lookup, { fps: rate, times, states })
}
