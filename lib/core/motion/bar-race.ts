/**
 * Bar races and size ladders as frames: one frame per state, so a timeline morphs from one to the next.
 * - `barRaceFrames`: values of several series over time, ranked at every step, the leader on top.
 * - `ladderFrames`: items revealed smallest first, the biggest last.
 * Both use one zero-based scale for every frame (bars stay comparable across time) and colour only the leader;
 * the rest stay grey.
 */
import type { MarkColor } from "@/lib/core/motion/color"
import type { Frame, Mark } from "@/lib/core/motion/frame"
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
  const fontSize = options.fontSize ?? 12
  const axis = options.axis ?? true
  const max = options.max ?? niceMax(values)
  const axisHeight = axis ? fontSize * 1.8 : 0
  const plotTop = axisHeight + 2
  const plotBottom = Math.max(plotTop + 10, height - 4)
  const band = (plotBottom - plotTop) / top
  const maxBarHeight = Number.isFinite(options.maxBarHeight) ? Math.max(1, options.maxBarHeight as number) : fontSize * 3
  const barHeight = Math.min(band * 0.74, maxBarHeight)
  const labelSize = Math.max(8, Math.min(fontSize, barHeight * 0.75))
  const longest = Math.max(0, ...labels.map((label) => textWidth(label, labelSize)))
  const labelWidth = Math.min(width * 0.34, longest + 10)
  const valueRoom = Math.min(width * 0.25, Math.max(...values.map((value) => textWidth(format(value), labelSize)), textWidth(format(max), labelSize)) + 10)
  const x0 = labelWidth
  const x1 = Math.max(x0 + 10, width - valueRoom)
  const timeSize = Math.max(20, Math.min(height * 0.16, width * 0.13, 120))
  return { width, height, format, top, fontSize, labelSize, axis, max, axisHeight, plotTop, plotBottom, band, barHeight, x0, x1, timeSize, showTime, radius: options.radius ?? 4 }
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
      { kind: "path", key: `grid:${tick}`, points: [[x, layout.axisHeight], [x, layout.plotBottom]], stroke: "border", strokeWidth: 1 },
      { kind: "text", key: `tick:${tick}`, x, y: layout.fontSize, text: layout.format(tick), size: layout.fontSize * 0.92, anchor: "middle", fill: "muted-foreground", tabular: true },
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
