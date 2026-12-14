/**
 * A line race as a pure function of a position on the time axis: at position 3.5 every line is drawn up to
 * half-way between step 3 and step 4, with a dot, its name and its value at the head. One zero-based value
 * scale and the whole time axis stay fixed, so the lines grow honestly; only the current leader is in colour.
 */
import { seriesColor, contextFill, type RaceSeries, type RaceStep } from "@/lib/core/motion/bar-race"
import type { Frame, Mark } from "@/lib/core/motion/frame"
import { defaultNumberFormat, labelsAreNumbers, niceMax, niceTicks, textWidth } from "@/lib/core/motion/scale"

export type LineRaceOptions = {
  width: number
  height: number
  /** "leader" colours only the line in front (default), "all" every series in its own colour. */
  highlight?: "leader" | "all"
  format?: (value: number) => string
  /** The end of the value scale; default the largest value of all steps, rounded up. */
  max?: number
  fontSize?: number
  strokeWidth?: number
  /** The big time label (default true). */
  timeLabel?: boolean
}

/** The value of a series at a fractional position, or undefined where it has no data. */
function valueAt(steps: readonly RaceStep[], key: string, position: number) {
  const low = Math.floor(position)
  const k = position - low
  const a = steps[low]?.values[key]
  if (!Number.isFinite(a)) return undefined
  if (k <= 0) return a as number
  const b = steps[low + 1]?.values[key]
  return Number.isFinite(b) ? (a as number) + ((b as number) - (a as number)) * k : undefined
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

/** The line race at a position between 0 and the last step. */
export function lineRaceFrame(steps: readonly RaceStep[], series: readonly RaceSeries[], options: LineRaceOptions, position: number): Frame {
  const { width, height } = options
  const format = options.format ?? defaultNumberFormat
  const fontSize = options.fontSize ?? 12
  const strokeWidth = options.strokeWidth ?? 2.5
  const last = Math.max(0, steps.length - 1)
  const p = Math.max(0, Math.min(last, Number.isFinite(position) ? position : 0))
  const values = steps.flatMap((step) => series.map((item) => step.values[item.key]).filter((value): value is number => Number.isFinite(value)))
  const max = options.max ?? niceMax(values)
  const ticks = niceTicks(0, max, Math.max(2, Math.round(height / 70)))

  const tickWidth = Math.max(...ticks.map((tick) => textWidth(format(tick), fontSize)), 10)
  const longestHead = Math.max(0, ...series.map((item) => textWidth(`${item.label ?? item.key} ${format(max)}`, fontSize)))
  const x0 = tickWidth + 10
  const x1 = Math.max(x0 + 20, width - Math.min(width * 0.38, longestHead + 16))
  const y0 = fontSize
  const y1 = Math.max(y0 + 20, height - fontSize * 2.2)
  const sx = (index: number) => (last ? x0 + (index / last) * (x1 - x0) : x0)
  const sy = (value: number) => y1 - (Math.max(0, value) / max) * (y1 - y0)

  const marks: Mark[] = []

  // the big time label behind everything
  if (options.timeLabel ?? true) {
    const labels = steps.map((step) => step.label)
    const numeric = labelsAreNumbers(labels)
    const timeSize = Math.max(20, Math.min(height * 0.16, width * 0.12, 110))
    const text = numeric && last ? String(Math.round(Number(labels[Math.floor(p)]) + (Number(labels[Math.min(last, Math.floor(p) + 1)]) - Number(labels[Math.floor(p)])) * (p - Math.floor(p)))) : (labels[Math.round(p)] ?? "")
    marks.push({ kind: "text", key: "time", x: x0 + 8, y: y0 + timeSize * 0.9, text, size: timeSize, weight: 700, fill: "muted-foreground", opacity: 0.35, tabular: true })
  }

  for (const tick of ticks) {
    marks.push(
      { kind: "path", key: `grid:${tick}`, points: [[x0, sy(tick)], [x1, sy(tick)]], stroke: "border", strokeWidth: 1 },
      { kind: "text", key: `tick:${tick}`, x: x0 - 8, y: sy(tick), baseline: "middle", text: format(tick), size: fontSize * 0.92, anchor: "end", fill: "muted-foreground", tabular: true }
    )
  }
  const every = Math.max(1, Math.ceil(steps.length / Math.max(2, Math.floor((x1 - x0) / 64))))
  steps.forEach((step, index) => {
    if (index % every && index !== last) return
    if (index !== last && last - index < every / 2) return
    marks.push({ kind: "text", key: `x:${index}`, x: sx(index), y: y1 + fontSize * 1.5, text: step.label, size: fontSize * 0.92, anchor: "middle", fill: "muted-foreground", tabular: true })
  })

  // the heads: where each line is now
  const heads = series
    .map((item, order) => ({ item, order, value: valueAt(steps, item.key, p) }))
    .filter((head): head is { item: RaceSeries; order: number; value: number } => head.value !== undefined)
  const leader = heads.reduce<(typeof heads)[number] | undefined>((best, head) => (!best || head.value > best.value ? head : best), undefined)
  const colorOf = (head: (typeof heads)[number]) =>
    options.highlight === "all" ? seriesColor(head.item, head.order) : head === leader ? (head.item.color ?? "chart-1") : contextFill
  const labelY = spreadLabels(heads.map((head) => sy(head.value)), fontSize * 1.25, y0, y1)

  // context first, the leader last, on top
  const drawOrder = [...heads.keys()].sort((a, b) => Number(heads[a] === leader) - Number(heads[b] === leader) || a - b)
  for (const index of drawOrder) {
    const head = heads[index]
    const color = colorOf(head)
    const points: [number, number][] = []
    for (let step = 0; step <= Math.floor(p); step++) {
      const value = steps[step].values[head.item.key]
      if (Number.isFinite(value)) points.push([sx(step), sy(value as number)])
    }
    if (p > Math.floor(p)) points.push([sx(p), sy(head.value)])
    const lead = head === leader
    marks.push(
      { kind: "path", key: `line:${head.item.key}`, points, stroke: color, strokeWidth: lead ? strokeWidth * 1.2 : strokeWidth },
      { kind: "circle", key: `head:${head.item.key}`, cx: sx(p), cy: sy(head.value), r: strokeWidth * 1.6, fill: color, stroke: "background", strokeWidth: 1.5 },
      {
        kind: "text",
        key: `label:${head.item.key}`,
        x: sx(p) + strokeWidth * 1.6 + 6,
        y: labelY[index],
        baseline: "middle",
        text: `${head.item.label ?? head.item.key} ${format(head.value)}`,
        size: fontSize,
        weight: lead ? 600 : 400,
        fill: lead ? "foreground" : "muted-foreground",
        halo: "background",
        tabular: true,
      }
    )
  }
  return { width, height, marks }
}
