/**
 * A line race as a pure function of a position on the time axis: at position 3.5 every line is drawn up to
 * half-way between step 3 and step 4, with a dot, its name and its value at the head. The head moves along the
 * curve to the next point, so the line grows smoothly; labels glide when lines cross, the leader's colour passes
 * on gradually, and the value axis stays fixed, grows with the data or eases towards new highs.
 *
 * `lineRaceModel` lays a race out once for a size; `lineRaceState` is the state at a position (numbers only, so it
 * can be computed up front with `precompute`), `lineRaceStateFrame` draws it. `lineRaceFrame` does all three.
 */
import { seriesColor, contextFill, raceTimeLabel, type RaceSeries, type RaceStep } from "@/lib/core/motion/bar-race"
import { annotateFrame, type AnnotationPlace, type MotionAnnotation } from "@/lib/core/motion/annotations"
import { mixColor } from "@/lib/core/motion/color"
import { clamp01, lerp } from "@/lib/core/motion/ease"
import type { Frame, Mark } from "@/lib/core/motion/frame"
import { defaultNumberFormat, labelsAreNumbers, niceMax, niceTicks, textWidth } from "@/lib/core/motion/scale"
import { gridResolution, hermite, monotoneTangents, movingAverage, sampleGrid, smoothAt, type GridSignal } from "@/lib/core/motion/smooth"

/** "linear" joins the points with straight lines, "monotone" with a smooth curve that never overshoots, "step" holds each value until the next. */
export type LineRaceCurve = "linear" | "monotone" | "step"

/** "fixed" scales to the largest value of all steps, "grow" to the largest so far (in round steps), "ease" glides towards new highs. */
export type LineRaceDomain = "fixed" | "grow" | "ease"

export type LineRaceOptions = {
  width: number
  height: number
  /** "leader" colours only the line in front (default), "all" every series in its own colour. */
  highlight?: "leader" | "all"
  format?: (value: number) => string
  /** The end of the value scale; default the largest value of all steps, rounded up. Fixes the scale. */
  max?: number
  fontSize?: number
  strokeWidth?: number
  /** The big time label (default true). */
  timeLabel?: boolean
  /** The shape between two points (default "monotone"). */
  curve?: LineRaceCurve
  /** How the value axis follows the data (default "fixed"). */
  yDomain?: LineRaceDomain
  /** A centred moving average over this many points before drawing (default 1: none). */
  smoothing?: number
  /** Steps the value axis takes to reach a new high with `yDomain: "ease"` (default 2). */
  domainTransition?: number
  /** Steps labels and the leader's colour take to pass each other (default 0.6). */
  labelTransition?: number
  /** Room kept free above and below the race in px, for a title over it and a text under it (default 0). */
  insets?: { top?: number; bottom?: number }
}

/** Pushes labels apart so none overlap: sorted by position, each at least `gap` below the one above. */
export function spreadLabels(wanted: readonly number[], gap: number, low: number, high: number): number[] {
  const order = wanted.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y || a.index - b.index)
  const placed = order.map((item) => item.y)
  for (let index = 1; index < placed.length; index++) placed[index] = Math.max(placed[index], placed[index - 1] + gap)
  const overflow = placed.length ? placed[placed.length - 1] - high : 0
  if (overflow > 0) for (let index = 0; index < placed.length; index++) placed[index] -= overflow
  for (let index = 0; index < placed.length; index++) placed[index] = Math.max(low + index * gap, placed[index])
  const out = new Array<number>(wanted.length)
  order.forEach((item, index) => (out[item.index] = placed[index]))
  return out
}

/** One series as a curve: its points (steps with a value), tangents and a dense polyline in steps and values. */
type SeriesCurve = {
  xs: number[]
  ys: number[]
  tangents: number[]
  /** The tangent at each step (monotone curves), undefined where missing. */
  slopes: (number | undefined)[]
  /** The values per step after smoothing; undefined where missing. */
  values: (number | undefined)[]
  /** The polyline of the whole curve, in (step position, value). */
  dense: [number, number][]
  /** Running largest value up to each step (including). */
  prefixMax: number[]
}

export type LineRaceModel = {
  steps: readonly RaceStep[]
  series: readonly RaceSeries[]
  options: LineRaceOptions
  curves: SeriesCurve[]
  last: number
  /** The largest value of all steps, rounded up (or `max`). */
  max: number
  numeric: boolean
  layout: { x0: number; x1: number; y0: number; y1: number; fontSize: number; strokeWidth: number; format: (value: number) => string; tickCount: number }
  /** For `yDomain: "ease"`: the round high so far, on a fine grid. */
  domainTarget?: GridSignal
  /** Per series: how far the label sits from its head (px), on a fine grid. */
  labelOffsets: GridSignal[]
  /** Per series: 1 while it leads, on a fine grid. */
  leaders: GridSignal[]
}

/** The state of a line race at a position: numbers only, so it can be stored and interpolated. */
export type LineRaceState = {
  position: number
  /** The top of the value axis. */
  domain: number
  /** Per series, in the order of `series`: the value at the head (undefined: not drawn), label place, lead 0..1. */
  heads: { value: number | undefined; labelY: number; lead: number }[]
}

const sub = { linear: 1, monotone: 12, step: 1 } as const

function seriesCurve(steps: readonly RaceStep[], key: string, curve: LineRaceCurve, smoothing: number): SeriesCurve {
  const raw = steps.map((step) => {
    const value = step.values[key]
    return Number.isFinite(value) ? (value as number) : undefined
  })
  const values = smoothing > 1 ? movingAverage(raw, smoothing) : raw
  const xs: number[] = []
  const ys: number[] = []
  values.forEach((value, index) => {
    if (value !== undefined) {
      xs.push(index)
      ys.push(value)
    }
  })
  const tangents = curve === "monotone" ? monotoneTangents(xs, ys) : new Array<number>(xs.length).fill(0)
  const dense: [number, number][] = xs.length ? [[xs[0], ys[0]]] : []
  for (let j = 0; j + 1 < xs.length; j++) {
    const adjacent = xs[j + 1] - xs[j] === 1
    if (curve === "step" && adjacent) {
      dense.push([xs[j + 1], ys[j]], [xs[j + 1], ys[j + 1]])
    } else if (curve === "monotone" && adjacent) {
      for (let k = 1; k <= sub.monotone; k++) {
        const x = xs[j] + k / sub.monotone
        dense.push([x, k === sub.monotone ? ys[j + 1] : hermite(xs[j], ys[j], tangents[j], xs[j + 1], ys[j + 1], tangents[j + 1], x)])
      }
    } else dense.push([xs[j + 1], ys[j + 1]])
  }
  const prefixMax: number[] = []
  let high = -Infinity
  values.forEach((value, index) => {
    if (value !== undefined) high = Math.max(high, value)
    prefixMax[index] = high
  })
  const slopes: (number | undefined)[] = new Array(values.length).fill(undefined)
  xs.forEach((x, j) => (slopes[x] = tangents[j]))
  return { xs, ys, tangents, slopes, values, dense, prefixMax }
}

/** The value of a curve at a position, or undefined where the line has no data (as before: both ends needed). */
function curveAt(curve: SeriesCurve, shape: LineRaceCurve, position: number): number | undefined {
  const low = Math.floor(position)
  const k = position - low
  const a = curve.values[low]
  if (a === undefined) return undefined
  if (k <= 1e-12) return a
  const b = curve.values[low + 1]
  if (b === undefined) return undefined
  if (shape === "step") return a
  if (shape === "linear") return a + (b - a) * k
  return hermite(low, a, curve.slopes[low] ?? 0, low + 1, b, curve.slopes[low + 1] ?? 0, position)
}

/** Round ticks for a domain; with `fade`, ticks of the finer and the coarser step cross-fade as the domain grows. */
function domainTicks(domain: number, count: number, fade: boolean): { value: number; opacity: number }[] {
  if (!fade) return niceTicks(0, domain, count).map((value) => ({ value, opacity: 1 }))
  const raw = domain / Math.max(1, count)
  if (!(raw > 0)) return [{ value: 0, opacity: 1 }]
  const power = 10 ** Math.floor(Math.log10(raw))
  const ladder = [0.5, 1, 2, 2.5, 5, 10].map((factor) => factor * power)
  const coarse = ladder.find((step) => step >= raw - 1e-12) ?? 10 * power
  const fine = ladder[ladder.indexOf(coarse) - 1] ?? coarse / 2
  const share = coarse > fine ? clamp01((raw - fine) / (coarse - fine)) : 1
  const multiple = (value: number, step: number) => Math.abs(value / step - Math.round(value / step)) < 1e-6
  const values = new Set<number>()
  for (const step of [fine, coarse]) for (let index = 0; index * step <= domain + 1e-9; index++) values.add(+(index * step).toFixed(10))
  return [...values]
    .sort((a, b) => a - b)
    .map((value) => {
      const inFine = multiple(value, fine)
      const inCoarse = multiple(value, coarse)
      const base = inFine && inCoarse ? 1 : inFine ? clamp01(1 - share * 2) : clamp01(share * 2)
      // a tick reached by the growing axis fades in from the top instead of popping up
      const top = value > 0 ? clamp01((domain - value) / (domain * 0.12)) : 1
      return { value, opacity: base * top }
    })
    .filter((tick) => tick.opacity > 0.001)
}

/** Lays out a line race once for a size: curves, scale, and the label and leader signals on a fine grid. */
export function lineRaceModel(steps: readonly RaceStep[], series: readonly RaceSeries[], options: LineRaceOptions): LineRaceModel {
  const { width, height } = options
  const format = options.format ?? defaultNumberFormat
  const fontSize = options.fontSize ?? 12
  const strokeWidth = options.strokeWidth ?? 2.5
  const shape = options.curve ?? "monotone"
  const last = Math.max(0, steps.length - 1)
  const curves = series.map((item) => seriesCurve(steps, item.key, shape, Math.max(1, options.smoothing ?? 1)))
  const values = curves.flatMap((curve) => curve.ys)
  const max = options.max ?? niceMax(values)
  const tickCount = Math.max(2, Math.round(height / 70))
  const ticks = niceTicks(0, max, tickCount)
  const tickWidth = Math.max(...ticks.map((tick) => textWidth(format(tick), fontSize)), 10)
  const longestHead = Math.max(0, ...series.map((item) => textWidth(`${item.label ?? item.key} ${format(max)}`, fontSize)))
  const x0 = tickWidth + 10
  const x1 = Math.max(x0 + 20, width - Math.min(width * 0.38, longestHead + 16))
  const y0 = Math.max(0, options.insets?.top ?? 0) + fontSize
  const y1 = Math.max(y0 + 20, height - fontSize * 2.2 - Math.max(0, options.insets?.bottom ?? 0))
  const model: LineRaceModel = {
    steps,
    series,
    options,
    curves,
    last,
    max,
    numeric: labelsAreNumbers(steps.map((step) => step.label)),
    layout: { x0, x1, y0, y1, fontSize, strokeWidth, format, tickCount },
    labelOffsets: [],
    leaders: [],
  }
  const perStep = gridResolution(last, series.length + 1, 1_000_000)
  if ((options.yDomain ?? "fixed") !== "fixed" && options.max === undefined) {
    model.domainTarget = sampleGrid(last, perStep, (p) => domainTargetAt(model, p))
  }
  // labels and the leader at every grid point, smoothed later so they glide when lines cross
  const offsets = series.map(() => new Float64Array(Math.round(last * perStep) + 1))
  const leaders = series.map(() => new Float64Array(Math.round(last * perStep) + 1))
  for (let index = 0; index < offsets[0]?.length; index++) {
    const p = index / perStep
    const domain = domainAt(model, p, true)
    const heads = curves.map((curve) => curveAt(curve, shape, p))
    // ties (all lines at 0 at the start) are ordered by where the lines go next, so nothing swaps right away
    const later = curves.map((curve) => curveAt(curve, shape, Math.min(last, p + 0.5)) ?? 0)
    const shown = heads.map((value, order) => ({ value, order })).filter((head): head is { value: number; order: number } => head.value !== undefined)
    const wanted = shown.map((head) => scaleY(model, domain, head.value))
    const order = shown.map((head, rank) => wanted[rank] - later[head.order] * 1e-9)
    const placed = spreadLabels(order, fontSize * 1.25, y0, y1)
    shown.forEach((head, rank) => (offsets[head.order][index] = placed[rank] - wanted[rank]))
    const leader = shown.reduce<(typeof shown)[number] | undefined>(
      (best, head) => (!best || head.value > best.value || (head.value === best.value && later[head.order] > later[best.order]) ? head : best),
      undefined
    )
    if (leader) leaders[leader.order][index] = 1
  }
  model.labelOffsets = offsets.map((samples) => ({ perStep, samples }))
  model.leaders = leaders.map((samples) => ({ perStep, samples }))
  return model
}

/** The largest value drawn so far, at a position: continuous, as the heads move. */
function runningMax(model: LineRaceModel, p: number) {
  const low = Math.floor(p)
  const shape = model.options.curve ?? "monotone"
  let high = 0
  model.curves.forEach((curve) => {
    const before = curve.prefixMax[low]
    if (Number.isFinite(before)) high = Math.max(high, before)
    const head = curveAt(curve, shape, p)
    if (head !== undefined) high = Math.max(high, head)
  })
  return high
}

/**
 * The round top of the value axis for a position: the largest value up to the next step, rounded up, so the head
 * never leaves the plot while it moves towards that step.
 */
function domainTargetAt(model: LineRaceModel, p: number) {
  const next = Math.min(model.last, Math.floor(p) + 1)
  let high = 0
  for (const curve of model.curves) {
    const value = curve.prefixMax[next]
    if (Number.isFinite(value)) high = Math.max(high, value)
  }
  return niceMax([high])
}

/** The top of the value axis at a position. `target` skips the easing (for the label grid). */
function domainAt(model: LineRaceModel, p: number, target = false) {
  const mode = model.options.yDomain ?? "fixed"
  if (mode === "fixed" || model.options.max !== undefined) return model.max
  if (mode === "grow" || target || !model.domainTarget) return domainTargetAt(model, p)
  const high = runningMax(model, p)
  // eased towards the next round high, starting a little before the data reaches it; never below the data
  return Math.max(smoothAt(model.domainTarget, p, Math.max(0, model.options.domainTransition ?? 2)), high, 1e-9)
}

const scaleY = (model: LineRaceModel, domain: number, value: number) =>
  model.layout.y1 - (Math.max(0, value) / domain) * (model.layout.y1 - model.layout.y0)

/** The state of the race at a position between 0 and the last step. Pure. */
export function lineRaceState(model: LineRaceModel, position: number): LineRaceState {
  const p = Math.max(0, Math.min(model.last, Number.isFinite(position) ? position : 0))
  const shape = model.options.curve ?? "monotone"
  const domain = domainAt(model, p)
  const width = Math.max(0, model.options.labelTransition ?? 0.6)
  return {
    position: p,
    domain,
    heads: model.curves.map((curve, order) => {
      const value = curveAt(curve, shape, p)
      const offset = model.labelOffsets[order] ? smoothAt(model.labelOffsets[order], p, width) : 0
      return {
        value,
        labelY: value === undefined ? 0 : scaleY(model, domain, value) + offset,
        lead: model.leaders[order] ? clamp01(smoothAt(model.leaders[order], p, width)) : 0,
      }
    }),
  }
}

/** The state between two states, for keyframes computed up front. */
export function lerpLineRaceState(a: LineRaceState, b: LineRaceState, t: number): LineRaceState {
  return {
    position: lerp(a.position, b.position, t),
    domain: lerp(a.domain, b.domain, t),
    heads: b.heads.map((head, index) => {
      const from = a.heads[index]
      if (!from || from.value === undefined || head.value === undefined) return t < 0.5 && from ? from : head
      return { value: lerp(from.value, head.value, t), labelY: lerp(from.labelY, head.labelY, t), lead: lerp(from.lead, head.lead, t) }
    }),
  }
}

/** Draws a state of the race. */
export function lineRaceStateFrame(model: LineRaceModel, state: LineRaceState, annotations?: readonly MotionAnnotation[]): Frame {
  const { steps, series, options, last } = model
  const { x0, x1, y0, y1, fontSize, strokeWidth, format, tickCount } = model.layout
  const { width, height } = options
  const p = state.position
  const sx = (index: number) => (last ? x0 + (index / last) * (x1 - x0) : x0)
  const sy = (value: number) => scaleY(model, state.domain, value)
  const marks: Mark[] = []

  // the big time label behind everything
  if (options.timeLabel ?? true) {
    const timeSize = timeSizeOf(options)
    marks.push({ kind: "text", key: "time", x: x0 + 8, y: y0 + timeSize * 0.9, text: raceTimeLabel(steps, p, model.numeric), size: timeSize, weight: 700, fill: "muted-foreground", opacity: 0.35, tabular: true })
  }

  const fade = (options.yDomain ?? "fixed") === "ease" && options.max === undefined
  for (const tick of domainTicks(state.domain, tickCount, fade)) {
    const opacity = tick.opacity < 0.999 ? tick.opacity : undefined
    marks.push(
      { kind: "path", key: `grid:${tick.value}`, points: [[x0, sy(tick.value)], [x1, sy(tick.value)]], stroke: "border", strokeWidth: 1, opacity },
      { kind: "text", key: `tick:${tick.value}`, x: x0 - 8, y: sy(tick.value), baseline: "middle", text: format(tick.value), size: fontSize * 0.92, anchor: "end", fill: "muted-foreground", tabular: true, opacity }
    )
  }
  const every = Math.max(1, Math.ceil(steps.length / Math.max(2, Math.floor((x1 - x0) / 64))))
  steps.forEach((step, index) => {
    if (index % every && index !== last) return
    if (index !== last && last - index < every / 2) return
    marks.push({ kind: "text", key: `x:${index}`, x: sx(index), y: y1 + fontSize * 1.5, text: step.label, size: fontSize * 0.92, anchor: "middle", fill: "muted-foreground", tabular: true })
  })

  // context first, the leader last, on top
  const shown = series.map((item, order) => ({ item, order, head: state.heads[order] })).filter((entry) => entry.head && entry.head.value !== undefined)
  shown.sort((a, b) => Number(a.head.lead > 0.5) - Number(b.head.lead > 0.5) || a.head.lead - b.head.lead || a.order - b.order)
  for (const { item, order, head } of shown) {
    const value = head.value as number
    const color = options.highlight === "all" ? seriesColor(item, order) : mixColor(contextFill, item.color ?? "chart-1", head.lead)
    const points: [number, number][] = []
    for (const [x, y] of model.curves[order].dense) {
      if (x > p + 1e-9) break
      points.push([sx(x), sy(y)])
    }
    const tail = points[points.length - 1]
    const headX = sx(p)
    const headY = sy(value)
    if (!tail || Math.abs(tail[0] - headX) > 1e-6 || Math.abs(tail[1] - headY) > 1e-6) points.push([headX, headY])
    const strong = head.lead > 0.5
    marks.push(
      { kind: "path", key: `line:${item.key}`, points, stroke: color, strokeWidth: strokeWidth * (1 + 0.2 * head.lead) },
      { kind: "circle", key: `head:${item.key}`, cx: headX, cy: headY, r: strokeWidth * 1.6, fill: color, stroke: "background", strokeWidth: 1.5 },
      {
        kind: "text",
        key: `label:${item.key}`,
        x: headX + strokeWidth * 1.6 + 6,
        y: Math.max(y0, Math.min(y1 + fontSize, head.labelY)),
        baseline: "middle",
        text: `${item.label ?? item.key} ${format(value)}`,
        size: fontSize,
        weight: strong ? 600 : 400,
        fill: mixColor("muted-foreground", "foreground", head.lead),
        halo: "background",
        tabular: true,
      }
    )
  }
  const frame = { width, height, marks }
  return annotations?.length ? annotateFrame(frame, annotations, steps.map((step) => step.label), p, lineRaceAnnotationPlace(model)) : frame
}

/** The big time label's size: one place, for the frame and the notes under it. */
const timeSizeOf = (options: LineRaceOptions) => Math.max(20, Math.min(options.height * 0.16, options.width * 0.12, 110))

/**
 * Where a line race puts its annotations: notes under the big time label at the top left, event lines on the
 * time axis from the top of the plot to its bottom, labels with a `target` next to that line's head.
 */
export function lineRaceAnnotationPlace(model: LineRaceModel): AnnotationPlace {
  const { x0, x1, y0, y1, fontSize } = model.layout
  const { width, height } = model.options
  const show = model.options.timeLabel ?? true
  return {
    width,
    height,
    fontSize,
    note: { x: x0 + 8, y: y0 + (show ? timeSizeOf(model.options) * 0.9 + fontSize * 1.6 : fontSize), anchor: "start", width: (x1 - x0) * 0.5 },
    event: { x: (position) => (model.last ? x0 + (position / model.last) * (x1 - x0) : x0), top: y0, bottom: y1 },
  }
}

let lastModel: { steps: readonly RaceStep[]; series: readonly RaceSeries[]; options: LineRaceOptions; model: LineRaceModel } | undefined

const sameOptions = (a: LineRaceOptions, b: LineRaceOptions) => {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof LineRaceOptions>
  return [...keys].every((key) => a[key] === b[key])
}

/**
 * The line race at a position between 0 and the last step. The layout of the last call is kept, so calling it
 * for every frame with the same data and options lays the race out once.
 */
export function lineRaceFrame(steps: readonly RaceStep[], series: readonly RaceSeries[], options: LineRaceOptions, position: number): Frame {
  const known = lastModel && lastModel.steps === steps && lastModel.series === series && sameOptions(lastModel.options, options)
  const model = known && lastModel ? lastModel.model : lineRaceModel(steps, series, options)
  if (!known) lastModel = { steps, series, options: { ...options }, model }
  return lineRaceStateFrame(model, lineRaceState(model, position))
}
