/**
 * Bar races and size ladders.
 * - `barRaceModel` + `barRaceFrameAt`: a continuous race at any position between two steps, values and ranks
 *   interpolated, bars overtaking smoothly; a timeline with or without holds maps time to the position.
 * - `barRaceFrames`: values of several series over time, ranked at every step, one frame per step to morph.
 * - `ladderFrames`: items revealed smallest first, the biggest last.
 * Both use one zero-based scale for every frame (bars stay comparable across time) and colour only the leader;
 * the rest stay grey.
 */
import { annotateFrame, type AnnotationPlace, type MotionAnnotation } from "@/lib/core/motion/annotations"
import { mixColor, type MarkColor } from "@/lib/core/motion/color"
import { backOut, clamp01 } from "@/lib/core/motion/ease"
import type { Frame, Mark } from "@/lib/core/motion/frame"
import { gridResolution, overshootAt, sampleGrid, smoothAt, type GridSignal } from "@/lib/core/motion/smooth"
import { defaultNumberFormat, labelsAreNumbers, niceMax, niceTicks, textWidth } from "@/lib/core/motion/scale"

export type RaceSeries = {
  key: string
  label?: string
  /** A theme token ("chart-2") or a CSS colour; default `chart-1` for the leader. */
  color?: MarkColor
}

export type RaceStep = {
  /** The time of this step: "2026", "May". */
  label: string
  /** The value of each series; missing or null leaves the series out at this step. */
  values: Record<string, number | null | undefined>
}

export type RankedBarsOptions = {
  width: number
  height: number
  /** How many bars at once (default 10). */
  top?: number
  /** "leader" colours only the first bar (default), "all" every series in its own colour. */
  highlight?: "leader" | "all"
  /** Format of the value labels and axis (default whole numbers, en-US). */
  format?: (value: number) => string
  /** The end of the one value scale; default the largest value of all steps, rounded up. */
  max?: number
  /** Size of labels in px (default 12). */
  fontSize?: number
  /** Corner radius of bars (default 4). */
  radius?: number
  /**
   * The thickest a bar gets in px (default 3 times `fontSize`). In tall layouts (9:16) the rows are high, and bars
   * filling 74 % of them would turn into blocks; capped bars stay centred in their rows.
   */
  maxBarHeight?: number
  /** The value axis on top with grid lines (default true). */
  axis?: boolean
  /** The big time label in the corner (default true for races). */
  timeLabel?: boolean
  /**
   * "fill" lets the rows take all the height there is: each row is the free height divided by the bars shown,
   * the bars fill most of it and names and values grow with the rows (bolder too), up to 3.2 times `fontSize`.
   * For tall frames (9:16) where the default leaves the lower half empty. Default "fit": rows capped by
   * `maxBarHeight`.
   */
  fit?: "fit" | "fill"
  /** Room kept free above and below the race in px, for a title over it and a text under it (default 0). */
  insets?: { top?: number; bottom?: number }
}

/** Grey for every bar but the leader: works on light and dark backgrounds. */
export const contextFill: MarkColor = "mix(muted-foreground 45%, background)"

export const seriesColor = (series: RaceSeries, index: number) => series.color ?? `chart-${(index % 5) + 1}`

type Entry = { key: string; label: string; value: number; color: MarkColor; rank: number; lead: boolean }

type Layout = ReturnType<typeof layoutOf>

function layoutOf(options: RankedBarsOptions, labels: string[], values: number[], showTime: boolean, most: number) {
  const { width, height } = options
  const format = options.format ?? defaultNumberFormat
  // no empty rows below: with fewer bars than `top`, the bars take the room
  const top = Math.max(1, Math.min(Math.floor(options.top ?? 10), most))
  const fill = options.fit === "fill"
  const insetTop = Math.max(0, options.insets?.top ?? 0)
  const insetBottom = Math.max(0, options.insets?.bottom ?? 0)
  const axis = options.axis ?? true
  const max = options.max ?? niceMax(values)
  // filled rows: the row height first (from a first guess of the axis), then type that grows with it
  const baseSize = options.fontSize ?? 12
  const guessBand = (height - insetTop - insetBottom - (axis ? baseSize * 1.8 : 0) - 6) / top
  const fontSize = fill ? Math.max(baseSize, Math.min(baseSize * 2.2, guessBand * 0.32, width / 28)) : baseSize
  const axisHeight = axis ? fontSize * 1.8 : 0
  const plotTop = insetTop + axisHeight + 2
  const plotBottom = Math.max(plotTop + 10, height - 4 - insetBottom)
  const band = (plotBottom - plotTop) / top
  const maxBarHeight = Number.isFinite(options.maxBarHeight) ? Math.max(1, options.maxBarHeight as number) : fill ? Infinity : fontSize * 3
  const barHeight = Math.min(band * (fill ? 0.72 : 0.74), maxBarHeight)
  // filled type grows with the rows, but the longest name keeps within 30 % and the widest value within 22 % of
  // the width, so a narrow frame never cuts them
  const perPx = (text: string) => textWidth(text, 100) / 100
  const widestName = Math.max(1e-9, ...labels.map(perPx))
  const widestValue = Math.max(1e-9, ...values.map((value) => perPx(format(value))), perPx(format(max)))
  const roomSize = Math.min((width * 0.3 - 10) / widestName, (width * 0.22 - 10) / widestValue)
  const labelSize = fill
    ? Math.max(Math.min(baseSize, roomSize), Math.min(baseSize * 3.2, barHeight * 0.46, roomSize))
    : Math.max(8, Math.min(fontSize, barHeight * 0.75))
  const longest = Math.max(0, ...labels.map((label) => textWidth(label, labelSize)))
  const labelWidth = Math.min(width * 0.34, longest + 10)
  const valueRoom = Math.min(width * 0.25, Math.max(...values.map((value) => textWidth(format(value), labelSize)), textWidth(format(max), labelSize)) + 10)
  const x0 = labelWidth
  const x1 = Math.max(x0 + 10, width - valueRoom)
  const timeSize = Math.max(20, Math.min(height * 0.16, width * 0.13, 120))
  return { width, height, format, top, fontSize, labelSize, axis, max, axisHeight, plotTop, plotBottom, band, barHeight, x0, x1, timeSize, showTime, radius: options.radius ?? 4, fill, insetTop }
}

const scaleX = (layout: Layout, value: number) =>
  layout.x0 + (Math.max(0, Math.min(value, layout.max * 1.5)) / layout.max) * (layout.x1 - layout.x0)

/**
 * The ticks of the value axis: at least 90 px apart and wide enough for their labels, so large numbers or large
 * fonts never print over each other. Fewer ticks are tried until the labels fit.
 */
function axisTicks(layout: Layout): number[] {
  const span = layout.x1 - layout.x0
  const tickSize = layout.fontSize * 0.92
  for (let count = Math.max(2, Math.round(span / 90)); count >= 1; count--) {
    const ticks = niceTicks(0, layout.max, count)
    if (ticks.length < 2) return ticks
    const gap = ((ticks[1] - ticks[0]) / layout.max) * span
    const widest = Math.max(...ticks.map((tick) => textWidth(layout.format(tick), tickSize)))
    if (gap >= widest + tickSize) return ticks
  }
  return [0, layout.max]
}

/** Grid lines and tick labels of the value axis: the same in every frame. */
function axisMarks(layout: Layout): Mark[] {
  if (!layout.axis) return []
  return axisTicks(layout).flatMap<Mark>((tick) => {
    const x = scaleX(layout, tick)
    return [
      { kind: "path", key: `grid:${tick}`, points: [[x, layout.insetTop + layout.axisHeight], [x, layout.plotBottom]], stroke: "border", strokeWidth: 1 },
      { kind: "text", key: `tick:${tick}`, x, y: layout.insetTop + layout.fontSize, text: layout.format(tick), size: layout.fontSize * 0.92, anchor: "middle", fill: "muted-foreground", tabular: true },
    ]
  })
}

function timeMark(layout: Layout, label: string, numeric: boolean): Mark[] {
  if (!layout.showTime) return []
  return [
    {
      kind: "text",
      key: "time",
      x: layout.width - 6,
      y: layout.plotBottom - layout.timeSize * 0.18,
      text: label,
      value: numeric ? Number(label) : undefined,
      format: numeric ? (value: number) => String(Math.round(value)) : undefined,
      size: layout.timeSize,
      weight: 700,
      anchor: "end",
      fill: "muted-foreground",
      opacity: 0.45,
      tabular: true,
    },
  ]
}

function barMarks(layout: Layout, entries: Entry[], from: "below" | "above"): Mark[] {
  const marks: Mark[] = []
  const offscreen = from === "below" ? layout.plotBottom + layout.band * 0.2 : layout.plotTop - layout.band
  // the leader last, so it is drawn on top while bars pass each other
  for (const entry of [...entries].sort((a, b) => Number(a.lead) - Number(b.lead) || b.rank - a.rank)) {
    const y = layout.plotTop + entry.rank * layout.band + (layout.band - layout.barHeight) / 2
    const middle = y + layout.barHeight / 2
    const end = scaleX(layout, entry.value)
    const away = offscreen + (layout.band - layout.barHeight) / 2
    const fill = entry.color
    marks.push(
      {
        kind: "rect",
        key: `bar:${entry.key}`,
        x: layout.x0,
        y,
        width: end - layout.x0,
        height: layout.barHeight,
        radius: layout.radius,
        fill,
        enter: { y: away, opacity: 0 },
        exit: { y: away, opacity: 0 },
      },
      {
        kind: "text",
        key: `name:${entry.key}`,
        x: layout.x0 - 8,
        y: middle,
        baseline: "middle",
        text: entry.label,
        size: layout.labelSize,
        weight: entry.lead ? 600 : 400,
        anchor: "end",
        fill: entry.lead ? "foreground" : "muted-foreground",
        enter: { y: away + layout.barHeight / 2, opacity: 0 },
        exit: { y: away + layout.barHeight / 2, opacity: 0 },
      },
      {
        kind: "text",
        key: `value:${entry.key}`,
        x: end + 6,
        y: middle,
        baseline: "middle",
        text: layout.format(entry.value),
        value: entry.value,
        format: layout.format,
        size: layout.labelSize,
        weight: entry.lead ? 600 : 400,
        fill: entry.lead ? "foreground" : "muted-foreground",
        tabular: true,
        enter: { y: away + layout.barHeight / 2, opacity: 0 },
        exit: { y: away + layout.barHeight / 2, opacity: 0 },
      }
    )
  }
  return marks
}

/**
 * One frame per step of a ranked bar race: the `top` largest values as bars, largest first, all on one scale from
 * zero to the largest value of every step. Ties keep the order of `series`.
 */
export function barRaceFrames(steps: readonly RaceStep[], series: readonly RaceSeries[], options: RankedBarsOptions): Frame[] {
  const values = steps.flatMap((step) => series.map((item) => step.values[item.key]).filter((value): value is number => Number.isFinite(value)))
  const layout = layoutOf(
    options,
    series.map((item) => item.label ?? item.key),
    values,
    options.timeLabel ?? true,
    Math.max(1, ...steps.map((step) => series.filter((item) => Number.isFinite(step.values[item.key])).length))
  )
  const numeric = labelsAreNumbers(steps.map((step) => step.label))
  const axis = axisMarks(layout)

  return steps.map((step) => {
    const ranked = series
      .map((item, order) => ({ item, order, value: step.values[item.key] }))
      .filter((entry): entry is { item: RaceSeries; order: number; value: number } => Number.isFinite(entry.value))
      .sort((a, b) => b.value - a.value || a.order - b.order)
      .slice(0, layout.top)
    const entries: Entry[] = ranked.map(({ item, order, value }, rank) => ({
      key: item.key,
      label: item.label ?? item.key,
      value,
      rank,
      lead: rank === 0,
      color: options.highlight === "all" ? seriesColor(item, order) : rank === 0 ? (item.color ?? "chart-1") : contextFill,
    }))
    return { width: layout.width, height: layout.height, marks: [...timeMark(layout, step.label, numeric), ...axis, ...barMarks(layout, entries, "below")] }
  })
}

export type LadderItem = { key: string; label?: string; value: number; color?: MarkColor }

/**
 * One frame per item of a size ladder: frame i shows the i + 1 smallest items, smallest on top, the newest (and
 * biggest so far) at the bottom in colour. With more items than `top`, the oldest scroll away upwards.
 */
export function ladderFrames(items: readonly LadderItem[], options: RankedBarsOptions): Frame[] {
  const sorted = items
    .filter((item) => Number.isFinite(item.value))
    .map((item, order) => ({ item, order }))
    .sort((a, b) => a.item.value - b.item.value || a.order - b.order)
    .map(({ item }) => item)
  const layout = layoutOf(
    options,
    sorted.map((item) => item.label ?? item.key),
    sorted.map((item) => item.value),
    options.timeLabel ?? false,
    Math.max(1, sorted.length)
  )
  const axis = axisMarks(layout)

  return sorted.map((newest, step) => {
    const first = Math.max(0, step + 1 - layout.top)
    const entries: Entry[] = sorted.slice(first, step + 1).map((item, index) => ({
      key: item.key,
      label: item.label ?? item.key,
      value: item.value,
      rank: index,
      lead: item === newest,
      color:
        options.highlight === "all"
          ? seriesColor(item, sorted.indexOf(item))
          : item === newest
            ? (item.color ?? "chart-1")
            : contextFill,
    }))
    const marks = barMarks(layout, entries, "above")
    // a new item grows from zero in place instead of sliding in
    for (const mark of marks) {
      if (mark.key === `bar:${newest.key}` && mark.kind === "rect") mark.enter = { width: 0, opacity: 1 }
      if (mark.key === `value:${newest.key}` && mark.kind === "text") mark.enter = { x: layout.x0 + 6, value: 0, opacity: 0 }
      if (mark.key === `name:${newest.key}` && mark.kind === "text") mark.enter = { opacity: 0 }
    }
    return { width: layout.width, height: layout.height, marks: [...timeMark(layout, newest.label ?? newest.key, false), ...axis, ...marks] }
  })
}

// ---- continuous races ----------------------------------------------------------------------------------------------

export type BarRaceMotion = {
  /**
   * How many steps a swap of two bars takes, centred on the moment their values cross (default 0.5). 0 swaps at
   * once; 1 takes as long as one step of the data.
   */
  rankTransition?: number
  /** How far a bar runs past its new place before it settles, 0..1 (default 0): 0.3 is about 10 %. */
  rankOvershoot?: number
  /**
   * Ranks exactly on the data at every step (default false): swaps happen between two steps and never across
   * one. Use it with holds, so a held step never shows bars half-way between two places.
   */
  rankSnap?: boolean
}

export type BarRaceModel = {
  steps: readonly RaceStep[]
  series: readonly RaceSeries[]
  options: RankedBarsOptions & BarRaceMotion
  layout: Layout
  axis: Mark[]
  numeric: boolean
  /** The rank of every series on a fine grid of positions (`top` when out of the race). */
  ranks: GridSignal[]
  /** The rank of every series at every step, for `rankSnap`. */
  stepRanks: number[][]
}

/** The value of a series at a position: linear between two steps; one side missing takes the other. */
export function raceValueAt(steps: readonly RaceStep[], key: string, position: number): number | undefined {
  const last = steps.length - 1
  if (last < 0) return undefined
  const p = Math.max(0, Math.min(last, position))
  const low = Math.floor(p)
  const k = p - low
  const a = steps[low]?.values[key]
  const b = steps[Math.min(last, low + 1)]?.values[key]
  const hasA = Number.isFinite(a)
  const hasB = Number.isFinite(b)
  if (hasA && hasB) return (a as number) + ((b as number) - (a as number)) * k
  if (hasA) return a as number
  return hasB && k > 0 ? (b as number) : undefined
}

/** The rank of each series (0 = leader) by its value at a position; `top` for missing ones and ranks below. */
function ranksAt(steps: readonly RaceStep[], series: readonly RaceSeries[], top: number, position: number, exact: boolean) {
  const value = (key: string) => {
    if (!exact) return raceValueAt(steps, key, position)
    const v = steps[Math.round(position)]?.values[key]
    return Number.isFinite(v) ? (v as number) : undefined
  }
  // equal values are ordered by where they go next, so a tie (all at 0 at the start) does not swap right away
  const later = (key: string) => (exact ? 0 : (raceValueAt(steps, key, position + 0.5) ?? 0))
  const order = series
    .map((item, index) => ({ index, value: value(item.key), next: later(item.key) }))
    .filter((entry): entry is { index: number; value: number; next: number } => entry.value !== undefined)
    .sort((a, b) => b.value - a.value || b.next - a.next || a.index - b.index)
  const ranks = new Array<number>(series.length).fill(top)
  order.forEach((entry, rank) => (ranks[entry.index] = Math.min(top, rank)))
  return ranks
}

/**
 * Lays out a continuous bar race once, for `barRaceFrameAt`: the scale, the axis and the rank of every series on
 * a fine grid of positions. Values and ranks then interpolate at any position, with no pause at the steps.
 */
export function barRaceModel(steps: readonly RaceStep[], series: readonly RaceSeries[], options: RankedBarsOptions & BarRaceMotion): BarRaceModel {
  const values = steps.flatMap((step) => series.map((item) => step.values[item.key]).filter((value): value is number => Number.isFinite(value)))
  const layout = layoutOf(
    options,
    series.map((item) => item.label ?? item.key),
    values,
    options.timeLabel ?? true,
    Math.max(1, ...steps.map((step) => series.filter((item) => Number.isFinite(step.values[item.key])).length))
  )
  const last = Math.max(0, steps.length - 1)
  const perStep = gridResolution(last, series.length)
  const grid = sampleGrid(last, perStep, () => 0)
  const rows = Array.from(grid.samples, (_, index) => ranksAt(steps, series, layout.top, index / perStep, false))
  const ranks = series.map((_, order) => ({ perStep, samples: Float64Array.from(rows, (row) => row[order]) }))
  const stepRanks = steps.map((_, index) => ranksAt(steps, series, layout.top, index, true))
  return { steps, series, options, layout, axis: axisMarks(layout), numeric: labelsAreNumbers(steps.map((step) => step.label)), ranks, stepRanks }
}

/** The shown rank of series `order` at a position: smoothed, or between the two steps with `rankSnap`. */
function shownRank(model: BarRaceModel, order: number, p: number) {
  const width = Math.max(0, model.options.rankTransition ?? 0.5)
  const overshoot = Math.max(0, model.options.rankOvershoot ?? 0)
  if (!model.options.rankSnap) {
    return { rank: overshootAt(model.ranks[order], p, width, overshoot), plain: smoothAt(model.ranks[order], p, width) }
  }
  const last = model.steps.length - 1
  const low = Math.min(Math.max(0, last - 1), Math.floor(p))
  const from = model.stepRanks[low]?.[order] ?? model.layout.top
  const to = model.stepRanks[Math.min(last, low + 1)]?.[order] ?? from
  const span = Math.min(1, Math.max(1e-6, width))
  const share = clamp01((p - low - (1 - span) / 2) / span)
  const eased = overshoot > 0 ? backOut((1.70158 * overshoot) / 0.3)(share) : share
  return { rank: from + (to - from) * eased, plain: from + (to - from) * share }
}

/** The time label at a position: a year counts along (rounded), other labels show the nearest step. */
export function raceTimeLabel(steps: readonly RaceStep[], position: number, numeric = labelsAreNumbers(steps.map((step) => step.label))) {
  const last = steps.length - 1
  if (last < 0) return ""
  const p = Math.max(0, Math.min(last, position))
  if (!numeric) return steps[Math.round(p)].label
  const low = Math.floor(p)
  const a = Number(steps[low].label)
  const b = Number(steps[Math.min(last, low + 1)].label)
  return String(Math.round(a + (b - a) * (p - low)))
}

/**
 * The bar race at a continuous position (2.4 is 40 % of the way from step 2 to step 3): values interpolate, bars
 * overtake each other smoothly when their values cross, value labels count, the leader's colour passes on as it
 * is overtaken. A pure function of the position: no holds, no clock.
 */
export function barRaceFrameAt(model: BarRaceModel, position: number, annotations?: readonly MotionAnnotation[]): Frame {
  const { steps, series, layout, options } = model
  const last = Math.max(0, steps.length - 1)
  const p = Math.max(0, Math.min(last, Number.isFinite(position) ? position : 0))
  const top = layout.top
  const entries = series.map((item, order) => {
    const { rank, plain } = shownRank(model, order, p)
    const lead = clamp01(1 - plain)
    const value = Math.max(0, raceValueAt(steps, item.key, p) ?? 0)
    return { item, order, rank, plain, lead, value }
  })
  const marks: Mark[] = []
  if (layout.showTime) {
    marks.push({ ...timeMark(layout, steps[Math.round(p)]?.label ?? "", false)[0], text: raceTimeLabel(steps, p, model.numeric) } as Mark)
  }
  marks.push(...model.axis)
  // the bars further down first, the leader last, so it is drawn on top while bars pass each other
  const order = [...entries].sort((a, b) => Number(a.lead > 0.5) - Number(b.lead > 0.5) || b.plain - a.plain || b.order - a.order)
  for (const entry of order) {
    const opacity = clamp01((top - 0.5 - entry.rank) * 2)
    if (opacity <= 0.001) continue
    const y = layout.plotTop + entry.rank * layout.band + (layout.band - layout.barHeight) / 2
    const middle = y + layout.barHeight / 2
    const end = scaleX(layout, entry.value)
    const leader = entry.item.color ?? "chart-1"
    const fill = options.highlight === "all" ? seriesColor(entry.item, entry.order) : mixColor(contextFill, leader, entry.lead)
    const strong = entry.lead > 0.5
    const label = entry.item.label ?? entry.item.key
    marks.push(
      { kind: "rect", key: `bar:${entry.item.key}`, x: layout.x0, y, width: end - layout.x0, height: layout.barHeight, radius: layout.radius, fill, opacity },
      {
        kind: "text",
        key: `name:${entry.item.key}`,
        x: layout.x0 - 8,
        y: middle,
        baseline: "middle",
        text: label,
        size: layout.labelSize,
        weight: layout.fill ? (strong ? 700 : 600) : strong ? 600 : 400,
        anchor: "end",
        fill: mixColor("muted-foreground", "foreground", entry.lead),
        opacity,
      },
      {
        kind: "text",
        key: `value:${entry.item.key}`,
        x: end + 6,
        y: middle,
        baseline: "middle",
        text: layout.format(entry.value),
        value: entry.value,
        format: layout.format,
        size: layout.labelSize,
        weight: layout.fill ? 700 : strong ? 600 : 400,
        fill: mixColor("muted-foreground", "foreground", entry.lead),
        tabular: true,
        opacity,
      }
    )
  }
  const frame = { width: layout.width, height: layout.height, marks }
  return annotations?.length ? annotateFrame(frame, annotations, steps.map((step) => step.label), p, barRaceAnnotationPlace(model)) : frame
}

/**
 * Where a bar race puts its annotations: notes at the bottom right, above the big time label and over the short
 * bars at the bottom (with a halo, so they stay legible on a bar); labels with a `target` next to that bar.
 */
export function barRaceAnnotationPlace(model: BarRaceModel): AnnotationPlace {
  const { layout } = model
  const size = Math.max(layout.fontSize, layout.labelSize * 0.8)
  const lines = 3
  return {
    width: layout.width,
    height: layout.height,
    fontSize: size,
    note: {
      x: layout.width - 6,
      y: Math.max(layout.plotTop + size, layout.plotBottom - layout.timeSize * 1.05 - (lines - 1) * size * 1.3),
      anchor: "end",
      width: Math.min(layout.width * 0.5, 320 * (size / 12)),
    },
  }
}
