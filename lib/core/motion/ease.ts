/**
 * Easing and spring helpers for deterministic animation. Every function is pure: the same input gives the same
 * output, with no clock and no randomness, so any frame of an animation can be computed on its own.
 */

/** Maps the share of a move (0 to 1) to the share of the way covered; may leave 0..1 to overshoot. */
export type Easing = (t: number) => number

export const clamp = (value: number, low: number, high: number) => (value < low ? low : value > high ? high : value)

/** `value` between 0 and 1; anything that is not a finite number becomes 0. */
export const clamp01 = (value: number) => (Number.isFinite(value) ? clamp(value, 0, 1) : 0)

export const lerp = (from: number, to: number, t: number) => from + (to - from) * t

/** An ease-out that runs past the end by about `overshoot` x 10 % and settles back. */
export function backOut(overshoot = 1.70158): Easing {
  const c3 = overshoot + 1
  return (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + c3 * (t - 1) ** 3 + overshoot * (t - 1) ** 2)
}

/**
 * The CSS `cubic-bezier(x1, y1, x2, y2)` timing curve: solves x(s) = t by Newton steps with a bisection fallback,
 * then returns y(s).
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): Easing {
  const cx = 3 * x1
  const bx = 3 * (x2 - x1) - cx
  const ax = 1 - cx - bx
  const cy = 3 * y1
  const by = 3 * (y2 - y1) - cy
  const ay = 1 - cy - by
  const x = (s: number) => ((ax * s + bx) * s + cx) * s
  const y = (s: number) => ((ay * s + by) * s + cy) * s
  const dx = (s: number) => (3 * ax * s + 2 * bx) * s + cx

  return (t) => {
    if (t <= 0) return 0
    if (t >= 1) return 1
    let s = t
    for (let step = 0; step < 8; step++) {
      const error = x(s) - t
      if (Math.abs(error) < 1e-7) return y(s)
      const slope = dx(s)
      if (Math.abs(slope) < 1e-6) break
      s -= error / slope
    }
    let low = 0
    let high = 1
    s = t
    for (let step = 0; step < 60; step++) {
      const value = x(s)
      if (Math.abs(value - t) < 1e-7) break
      if (value < t) low = s
      else high = s
      s = (low + high) / 2
    }
    return y(s)
  }
}

export type SpringOptions = {
  /** Stiffness of the spring (default 100): higher is faster. */
  stiffness?: number
  /** Damping (default 10): lower overshoots more, 2 x sqrt(stiffness x mass) is critically damped. */
  damping?: number
  /** Mass (default 1). */
  mass?: number
}

/** The position of a damped spring released from rest at 0 towards 1, after `seconds`. */
export function springPosition(seconds: number, { stiffness = 100, damping = 10, mass = 1 }: SpringOptions = {}) {
  if (seconds <= 0) return 0
  const w0 = Math.sqrt(stiffness / mass)
  const zeta = damping / (2 * Math.sqrt(stiffness * mass))
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta)
    return 1 - Math.exp(-zeta * w0 * seconds) * (Math.cos(wd * seconds) + ((zeta * w0) / wd) * Math.sin(wd * seconds))
  }
  if (zeta === 1) return 1 - Math.exp(-w0 * seconds) * (1 + w0 * seconds)
  const wh = w0 * Math.sqrt(zeta * zeta - 1)
  return 1 - Math.exp(-zeta * w0 * seconds) * (Math.cosh(wh * seconds) + ((zeta * w0) / wh) * Math.sinh(wh * seconds))
}

const settleTimes = new Map<string, number>()

/** Seconds until a spring stays within `threshold` of its target (searched at 1/240 s steps, at most 30 s). */
export function springSettleTime(options: SpringOptions = {}, threshold = 0.001) {
  const id = `${options.stiffness ?? 100}|${options.damping ?? 10}|${options.mass ?? 1}|${threshold}`
  const known = settleTimes.get(id)
  if (known !== undefined) return known
  const step = 1 / 240
  let last = 0
  for (let index = 0; index <= 30 * 240; index++) {
    if (Math.abs(springPosition(index * step, options) - 1) >= threshold) last = index * step
  }
  const settle = Math.max(step, last + step)
  settleTimes.set(id, settle)
  return settle
}

/**
 * A spring as an easing over the length of a move: the spring's motion until it settles is stretched or squeezed
 * to 0..1, so it ends exactly at 1 when the move ends. Underdamped springs overshoot.
 */
export function spring(options: SpringOptions = {}): Easing {
  const settle = springSettleTime(options)
  return (t) => (t <= 0 ? 0 : t >= 1 ? 1 : springPosition(t * settle, options))
}

/** Named easings. */
export const easings = {
  linear: (t: number) => t,
  /** The CSS `ease` curve: a quick start and a soft landing, the classic stepped feel. */
  ease: cubicBezier(0.25, 0.1, 0.25, 1),
  "cubic-in": (t: number) => t * t * t,
  "cubic-out": (t: number) => 1 - (1 - t) ** 3,
  "cubic-in-out": (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  "back-out": backOut(),
  spring: spring({ stiffness: 170, damping: 16 }),
} satisfies Record<string, Easing>

export type EasingName = keyof typeof easings

export const easingNames = Object.keys(easings) as EasingName[]

/** An easing from its name or itself; linear when nothing is given. */
export const easingOf = (easing: EasingName | Easing | undefined): Easing =>
  typeof easing === "function" ? easing : easings[easing ?? "linear"]

/**
 * The progress of item `index` of `count` when items start one after another: `overlap` 1 moves all at once, 0
 * one strictly after the other, in between they overlap.
 */
export function staggered(t: number, index: number, count: number, overlap = 1) {
  if (overlap >= 1 || count <= 1) return clamp01(t)
  const length = 1 / count + (1 - 1 / count) * Math.max(0, overlap)
  const start = (clamp(index, 0, count - 1) * (1 - length)) / (count - 1)
  return clamp01((t - start) / length)
}
