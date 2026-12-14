"use client"

import * as React from "react"
import { getNiceTickValues, usePlotArea, useXAxisScale, useYAxisScale, ZIndexLayer } from "recharts"

import { useChartMessages } from "@/components/charts/chart-messages"
import { contextColor } from "@/components/charts/chart-style"
import {
  estimateTextWidth,
  overlapArea,
  placeCallouts,
  wrapText,
  type AnnotationValue,
  type CalloutInput,
  type CalloutPlacement,
  type ChartAnnotation,
  type Point,
  type PointAnnotation,
  type Rect,
} from "@/lib/core/annotations"
import {
  defaultInsights,
  explain,
  insightAnnotations,
  type ExplainKind,
  type ExplainProps,
  type InsightKind,
} from "@/lib/core/explain"

/** Annotations, highlight and automatic insights: the same props on every chart. */
export type ChartAnnotationProps = {
  /**
   * Notes in data coordinates: `{ type: "point", x: "Apr", label: "Launch" }` (a callout with a leader line),
   * `{ type: "line", value: 100, label: "Target" }` (a threshold; `axis: "index"` for an event),
   * `{ type: "range", from: "Mar", to: "May", label: "Campaign" }` (a band; `axis: "value"` for a zone).
   */
  annotations?: readonly ChartAnnotation[]
  /** Series keys (pie and radial: slice names) to keep in colour; every other one turns grey. */
  highlight?: string | readonly string[]
  /**
   * Label the most telling points by themselves: `true` for the chart's defaults, or a list of
   * "max", "min", "change" (biggest step), "cross" (where one series overtakes another). Off by default.
   */
  insights?: boolean | readonly InsightKind[]
}

type ConfigEntry = { label?: React.ReactNode; color?: string; theme?: Record<string, string>; icon?: React.ComponentType }

/**
 * The config with every key outside `highlight` in grey; without a highlight the config itself. `keys` are the
 * drawn keys (default: the keys of the config); pass them when some have no config entry, like slices of a pie.
 */
export function highlightConfig<TConfig extends Record<string, ConfigEntry>>(
  config: TConfig,
  highlight: string | readonly string[] | undefined,
  keys?: readonly string[]
): TConfig {
  const kept = highlight === undefined ? [] : typeof highlight === "string" ? [highlight] : highlight
  if (!kept.length) return config
  const next: Record<string, ConfigEntry> = { ...config }
  for (const key of keys ?? Object.keys(config)) {
    if (kept.includes(key)) continue
    const { theme: _theme, ...rest } = config[key] ?? {}
    next[key] = { ...rest, color: contextColor }
  }
  return next as TConfig
}

/** The text alternative a chart gets: its own `description`, else the explanation plus its annotations. */
export function useChartExplanation(
  kind: ExplainKind,
  data: readonly object[] | null | undefined,
  props: ExplainProps,
  {
    format,
    formatIndex,
    labels,
    annotations,
    insights,
  }: {
    format?: (value: number) => string
    formatIndex?: (value: string) => string
    /** Display names of series, slices or regions that the config does not hold. */
    labels?: Record<string, string>
    annotations?: readonly ChartAnnotation[]
    insights?: boolean | readonly InsightKind[]
  } = {}
) {
  const { locale = "en" } = useChartMessages()
  // cheap (one pass over the rows), so it runs on every render and always matches the data drawn
  const explanation = explain(data, kind, props, { locale, format, formatIndex, labels })
  const kinds = insights === true ? defaultInsights(kind) : insights || []
  const auto = kinds.length ? insightAnnotations(explanation, kind, kinds, { ...props, locale, format, formatIndex }) : []
  return {
    explanation,
    /** The explanation in plain language. */
    text: explanation.text,
    /** The labels of the annotations and insights as a sentence, for screen readers. */
    notes: annotationSentence([...(annotations ?? []), ...auto], locale),
    insights: auto,
  }
}

/** "Notes: Launch (Apr); Target (100)." for screen readers, who do not see the callouts. */
function annotationSentence(notes: readonly ChartAnnotation[], locale: string) {
  const parts = notes.flatMap((note) => {
    if (note.type === "point") return [`${note.label} (${note.x})`]
    if (note.type === "line") return note.label ? [note.label.includes(String(note.value)) ? note.label : `${note.label} (${note.value})`] : []
    return note.label ? [`${note.label} (${note.from}–${note.to})`] : []
  })
  if (!parts.length) return ""
  return `${locale === "de" ? "Anmerkungen" : "Notes"}: ${parts.join("; ")}.`
}

type AxisId = string | number
type Row = Record<string, unknown>

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value)

export type CartesianAnnotationLayerProps = {
  annotations?: readonly ChartAnnotation[]
  /** Automatic callouts from `useChartExplanation`. */
  insights?: readonly PointAnnotation[]
  data: readonly object[]
  /** The category or time field; the x field of a scatter plot. */
  index: string
  /** The value fields in drawing order (stacks add up in this order). */
  series: readonly string[]
  /** "x" when the categories run along the bottom, "y" for horizontal bars. */
  indexAxis?: "x" | "y"
  /** Bars and areas stack: callouts sit on the top of the stack. "percent" for stacks drawn as shares. */
  stack?: "none" | "stacked" | "percent"
  /** Which series are stacked; all when `stack` is set and this is missing. */
  stacked?: readonly string[]
  /** Marks are bars: they cover their whole band from the baseline, so labels keep off them. */
  bars?: boolean
  /** The axis id of the value axis, and per series where a series uses another one (composed chart). */
  valueAxisId?: AxisId
  axisOf?: (series: string) => AxisId
  /** The id of the index axis. */
  indexAxisId?: AxisId
  /** Scatter plot: the y field. Points then need their own `y`. */
  scatterY?: string
  fontSize?: number
  /** Formats values of value lines that have no label. */
  format?: (value: number) => string
}

/** A text label of a line or band, placed by hand, kept clear of by the callouts. */
type FixedLabel = { x: number; y: number; anchor: "start" | "end"; text: string; rect: Rect }

const LINE_HEIGHT = 1.25

type CalloutBox = CalloutInput & { lines: string[]; auto: boolean }

/** Callouts as placed: leader line, ring on the point, label (the user's in bold, automatic ones muted). */
function Callouts({ placed, inputs, fontSize }: { placed: readonly CalloutPlacement[]; inputs: readonly CalloutBox[]; fontSize: number }) {
  return placed.map((callout) => {
    const input = inputs.find((item) => item.id === callout.id)!
    return (
      <g key={callout.id} data-annotation={input.auto ? "insight" : "point"}>
        {callout.leader ? <line {...callout.leader} stroke="var(--muted-foreground)" strokeWidth={1} /> : null}
        <circle cx={callout.anchor.x} cy={callout.anchor.y} r={4} fill="none" stroke="var(--foreground)" strokeWidth={1.5} />
        <text
          x={callout.x + 3}
          y={callout.y + 2 + fontSize}
          className={input.auto ? "fill-muted-foreground" : "fill-foreground"}
          fontWeight={input.auto ? 400 : 500}
          stroke="var(--background)"
          strokeWidth={3}
          paintOrder="stroke"
        >
          {input.lines.map((line, position) => (
            <tspan key={position} x={callout.x + 3} dy={position === 0 ? 0 : fontSize * LINE_HEIGHT}>
              {line}
            </tspan>
          ))}
        </text>
      </g>
    )
  })
}

/** The labels of lines and bands. */
function FixedLabels({ labels, fontSize }: { labels: readonly FixedLabel[]; fontSize: number }) {
  return labels.map((label, position) => (
    <text
      key={`fixed-${position}`}
      x={label.x}
      y={label.y}
      textAnchor={label.anchor}
      fontSize={fontSize}
      className="fill-muted-foreground"
      stroke="var(--background)"
      strokeWidth={3}
      paintOrder="stroke"
    >
      {label.text}
    </text>
  ))
}

/** Labels of lines and bands that meet (an event at the start of a band) step down a line, in order. */
function stepApart(fixed: FixedLabel[], small: number) {
  for (const [position, label] of fixed.entries()) {
    for (let tries = 0; tries < 3 && fixed.slice(0, position).some((other) => overlapArea({ ...label.rect, x: label.rect.x - 4, width: label.rect.width + 8 }, other.rect) > 0); tries += 1) {
      const step = small * LINE_HEIGHT
      label.y += step
      label.rect = { ...label.rect, y: label.rect.y + step }
    }
  }
}

/** The user's callouts first (always shown), then the automatic ones where they find a clean place. */
function placeAll(inputs: readonly CalloutBox[], bounds: Rect, obstacles: readonly Rect[]) {
  const userPlaced = placeCallouts(
    inputs.filter((input) => !input.auto),
    { bounds, obstacles }
  )
  const autoPlaced = placeCallouts(
    inputs.filter((input) => input.auto),
    {
      bounds,
      obstacles: [...obstacles, ...userPlaced.map((placed) => ({ x: placed.x, y: placed.y, width: placed.width, height: placed.height }))],
      dropOverlapping: true,
    }
  )
  return [...userPlaced, ...autoPlaced].filter((item) => !item.hidden)
}

/** A callout box for a note: its text wrapped to `maxWidth`, priority above every automatic one for the user's. */
function calloutBox(id: string, anchor: Point, note: PointAnnotation, auto: boolean, maxWidth: number, fontSize: number): CalloutBox {
  const lines = wrapText(note.label, maxWidth, fontSize, 3)
  return {
    id,
    anchor,
    width: Math.max(...lines.map((line) => estimateTextWidth(line, fontSize))) + 6,
    height: lines.length * fontSize * LINE_HEIGHT + 4,
    priority: auto ? (note.priority ?? 0) : 100 + (note.priority ?? 0),
    lines,
    auto,
  }
}

/**
 * Draws annotations inside a cartesian Recharts chart: bands behind the data, threshold and event lines above it,
 * and callouts with leader lines on top, placed by `placeCallouts` so they keep clear of each other and the data.
 * Lays itself out again whenever the chart changes size.
 */
export function CartesianAnnotationLayer({
  annotations = [],
  insights = [],
  data,
  index,
  series,
  indexAxis = "x",
  stack = "none",
  stacked,
  bars = false,
  valueAxisId,
  axisOf,
  indexAxisId,
  scatterY,
  fontSize = 12,
  format = (value) => value.toLocaleString(),
}: CartesianAnnotationLayerProps) {
  const plot = usePlotArea()
  const horizontal = indexAxis === "y"
  const xScale = useXAxisScale(horizontal ? valueAxisId : indexAxisId)
  const yScale = useYAxisScale(horizontal ? indexAxisId : valueAxisId)
  const rightScale = useYAxisScale("right")
  if (!plot || !xScale || !yScale || (!annotations.length && !insights.length)) return null

  const rows = data as readonly Row[]
  const indexScale = horizontal ? yScale : xScale
  const valueScaleOf = (key?: string) => {
    if (horizontal) return xScale
    return key && axisOf?.(key) === "right" && rightScale ? rightScale : yScale
  }
  const stackKeys = stack === "none" ? [] : (stacked ?? series)

  // the drawn top of a series at a row: its value, or the sum up to it in a stack
  const drawnValue = (row: Row, key: string) => {
    const own = row[key]
    if (!isNumber(own)) return undefined
    if (!stackKeys.includes(key)) return own
    let sum = 0
    for (const other of stackKeys) {
      const value = row[other]
      if (isNumber(value)) sum += value
      if (other === key) break
    }
    if (stack !== "percent") return sum
    const total = stackKeys.reduce((all, other) => all + (isNumber(row[other]) ? (row[other] as number) : 0), 0)
    return total ? sum / total : undefined
  }

  // where a bar of a series starts: zero, or the top of the parts below it in a stack
  const drawnBase = (row: Row, key: string) => {
    if (!stackKeys.includes(key)) return 0
    const top = drawnValue(row, key) ?? 0
    const own = row[key] as number
    if (stack !== "percent") return top - own
    const total = stackKeys.reduce((all, other) => all + (isNumber(row[other]) ? (row[other] as number) : 0), 0)
    return total ? top - own / total : 0
  }

  const toPoint = (indexPx: number, valuePx: number) => (horizontal ? { x: valuePx, y: indexPx } : { x: indexPx, y: valuePx })
  const indexPx = (value: unknown, position: "start" | "middle" | "end" = "middle") =>
    indexScale(scatterY ? Number(value) : value, { position })
  const rowAt = (value: unknown) => rows.find((row) => String(row[index]) === String(value))

  const bounds: Rect = { x: plot.x + 2, y: plot.y + 2, width: Math.max(0, plot.width - 4), height: Math.max(0, plot.height - 4) }

  // what callouts should not cover: every drawn mark
  const obstacles: Rect[] = []
  if (scatterY) {
    for (const row of rows) {
      const x = indexPx(row[index])
      const y = yScale(row[scatterY])
      if (isNumber(x) && isNumber(y)) obstacles.push({ x: x - 4, y: y - 4, width: 8, height: 8 })
    }
  } else {
    for (const key of series) {
      const valueScale = valueScaleOf(key)
      let previous: { x: number; y: number } | undefined
      for (const row of rows) {
        const value = drawnValue(row, key)
        const at = indexPx(row[index])
        const px = isNumber(value) ? valueScale(value) : undefined
        if (!isNumber(at) || !isNumber(px)) {
          previous = undefined
          continue
        }
        if (bars) {
          const start = indexPx(row[index], "start")
          const end = indexPx(row[index], "end")
          const base = valueScale(drawnBase(row, key))
          if (isNumber(start) && isNumber(end) && isNumber(base)) {
            const low = Math.min(px, base)
            const size = Math.abs(px - base)
            obstacles.push(horizontal ? { x: low, y: start, width: size, height: end - start } : { x: start, y: low, width: end - start, height: size })
          }
          continue
        }
        const point = toPoint(at, px)
        obstacles.push({ x: point.x - 4, y: point.y - 4, width: 8, height: 8 })
        // the line between two points too, sampled
        if (previous) {
          for (const step of [0.25, 0.5, 0.75]) {
            const x = previous.x + (point.x - previous.x) * step
            const y = previous.y + (point.y - previous.y) * step
            obstacles.push({ x: x - 3, y: y - 3, width: 6, height: 6 })
          }
        }
        previous = point
      }
    }
  }

  const small = Math.max(10, fontSize - 1)
  const fixed: FixedLabel[] = []
  // lines across the plot: callouts keep their labels off them too
  const lineRects: Rect[] = []
  const bands: React.ReactNode[] = []
  const lines: React.ReactNode[] = []

  annotations.forEach((note, position) => {
    if (note.type === "range") {
      const onIndex = (note.axis ?? "index") === "index"
      const a = onIndex ? indexPx(note.from, "start") : valueScaleOf()(Number(note.from))
      const b = onIndex ? indexPx(note.to, "end") : valueScaleOf()(Number(note.to))
      if (!isNumber(a) || !isNumber(b)) return
      const low = Math.min(a, b)
      const size = Math.max(1, Math.abs(b - a))
      // index ranges run across the index axis; value ranges across the value axis
      const alongX = onIndex !== horizontal
      const rect = alongX
        ? { x: low, y: plot.y, width: size, height: plot.height }
        : { x: plot.x, y: low, width: plot.width, height: size }
      bands.push(
        <rect
          key={`range-${position}`}
          data-annotation="range"
          {...rect}
          fill="var(--foreground)"
          fillOpacity={0.06}
          stroke="var(--foreground)"
          strokeOpacity={0.12}
        />
      )
      if (note.label) {
        const text = wrapText(note.label, Math.max(40, alongX ? Math.max(rect.width - 6, 60) : plot.width * 0.5), small, 2)[0] ?? ""
        const width = estimateTextWidth(text, small)
        const x = Math.min(rect.x + 4, plot.x + plot.width - width - 2)
        const y = rect.y + small + 2
        fixed.push({ x, y, anchor: "start", text, rect: { x, y: y - small, width, height: small * LINE_HEIGHT } })
      }
    } else if (note.type === "line") {
      const onIndex = note.axis === "index"
      const at = onIndex ? indexPx(note.value) : valueScaleOf()(Number(note.value))
      if (!isNumber(at)) return
      const alongX = onIndex !== horizontal
      const coords = alongX
        ? { x1: at, x2: at, y1: plot.y, y2: plot.y + plot.height }
        : { x1: plot.x, x2: plot.x + plot.width, y1: at, y2: at }
      lineRects.push(alongX ? { x: at - 2, y: plot.y, width: 4, height: plot.height } : { x: plot.x, y: at - 2, width: plot.width, height: 4 })
      lines.push(
        <line
          key={`line-${position}`}
          data-annotation="line"
          {...coords}
          stroke="var(--foreground)"
          strokeOpacity={0.6}
          strokeWidth={1.25}
          strokeDasharray={note.stroke === "solid" ? undefined : "4 3"}
        />
      )
      const label = note.label ?? (onIndex ? String(note.value) : format(Number(note.value)))
      const text = wrapText(label, plot.width * 0.6, small, 1)[0] ?? ""
      const width = estimateTextWidth(text, small)
      if (alongX) {
        // an event: label at the top, right of the line, or left when there is no room
        const right = at + 4 + width <= plot.x + plot.width
        const x = right ? at + 4 : at - 4
        const y = plot.y + small + 2
        fixed.push({ x, y, anchor: right ? "start" : "end", text, rect: { x: right ? x : x - width, y: y - small, width, height: small * LINE_HEIGHT } })
      } else {
        // a threshold: label above the line (below near the top), at the end where it covers less of the data
        const above = at - small - 4 >= plot.y
        const y = above ? at - 4 : at + small + 2
        const right = { x: plot.x + plot.width - 4, anchor: "end" as const, rect: { x: plot.x + plot.width - 4 - width, y: y - small, width, height: small * LINE_HEIGHT } }
        const left = { x: plot.x + 4, anchor: "start" as const, rect: { x: plot.x + 4, y: y - small, width, height: small * LINE_HEIGHT } }
        const covered = (rect: Rect) => obstacles.reduce((sum, obstacle) => sum + overlapArea(rect, obstacle), 0)
        const side = covered(left.rect) < covered(right.rect) ? left : right
        fixed.push({ x: side.x, y, anchor: side.anchor, text, rect: side.rect })
      }
    }
  })

  stepApart(fixed, small)

  // callouts: the user's first, then the automatic ones, which give way when there is no room
  const points = [
    ...annotations.filter((note): note is PointAnnotation => note.type === "point").map((note) => ({ note, auto: false })),
    ...insights.map((note) => ({ note, auto: true })),
  ]
  const maxWidth = Math.max(60, Math.min(170, plot.width * 0.42))
  const inputs: (CalloutInput & { lines: string[]; auto: boolean })[] = []
  points.forEach(({ note, auto }, position) => {
    const key = note.series ?? series[0]
    let value: number | undefined = note.y
    if (value === undefined && !scatterY) {
      const row = rowAt(note.x)
      value = row && key ? drawnValue(row, key) : undefined
    } else if (value !== undefined && !scatterY && key && stackKeys.includes(key)) {
      // a given value inside a stack is placed as drawn: on top of the parts below it
      const row = rowAt(note.x)
      if (row) value = (drawnValue(row, key) ?? value) - (isNumber(row[key]) ? (row[key] as number) : 0) + value
    }
    const at = indexPx(note.x)
    const px = isNumber(value) ? valueScaleOf(key)(value) : undefined
    if (!isNumber(at) || !isNumber(px)) return
    const text = wrapText(note.label, maxWidth, fontSize, 3)
    const width = Math.max(...text.map((line) => estimateTextWidth(line, fontSize))) + 6
    inputs.push({
      id: `point-${position}`,
      anchor: toPoint(at, px),
      width,
      height: text.length * fontSize * LINE_HEIGHT + 4,
      priority: auto ? (note.priority ?? 0) : 100 + (note.priority ?? 0),
      lines: text,
      auto,
    })
  })

  const userPlaced = placeCallouts(
    inputs.filter((input) => !input.auto),
    { bounds, obstacles: [...obstacles, ...lineRects, ...fixed.map((label) => label.rect)] }
  )
  const autoPlaced = placeCallouts(
    inputs.filter((input) => input.auto),
    {
      bounds,
      obstacles: [
        ...obstacles,
        ...lineRects,
        ...fixed.map((label) => label.rect),
        ...userPlaced.map((placed) => ({ x: placed.x, y: placed.y, width: placed.width, height: placed.height })),
      ],
      dropOverlapping: true,
    }
  )
  const placed = [...userPlaced, ...autoPlaced].filter((item) => !item.hidden)

  return (
    <>
      {bands.length ? (
        <ZIndexLayer zIndex={50}>
          <g data-slot="chart-annotations-bands" aria-hidden>
            {bands}
          </g>
        </ZIndexLayer>
      ) : null}
      <ZIndexLayer zIndex={1050}>
        <g data-slot="chart-annotations" aria-hidden fontSize={fontSize}>
          {lines}
          <FixedLabels labels={fixed} fontSize={small} />
          <Callouts placed={placed} inputs={inputs} fontSize={fontSize} />
        </g>
      </ZIndexLayer>
    </>
  )
}

export type PolarAnnotationLayerProps = {
  annotations?: readonly ChartAnnotation[]
  insights?: readonly PointAnnotation[]
  data: readonly object[]
  /** The slice name (pie) or category (radar) field. */
  index: string
  /** Pie: the value field. Radar: the series. */
  series: readonly string[]
  shape: "pie" | "radar"
  /** Pie: the inner radius as a share of the outer one (donut). */
  innerRadius?: number
  fontSize?: number
}

const RADIAN = Math.PI / 180
const polar = (cx: number, cy: number, radius: number, angle: number) => ({
  x: cx + Math.cos(-angle * RADIAN) * radius,
  y: cy + Math.sin(-angle * RADIAN) * radius,
})

/**
 * Callouts on a pie (on a slice, by name) or a radar (on a series' point at a category), with leader lines, placed
 * around the chart so they keep clear of each other. Other annotation types have no place on a circle and are skipped.
 */
export function PolarAnnotationLayer({
  annotations = [],
  insights = [],
  data,
  index,
  series,
  shape,
  innerRadius = 0,
  fontSize = 12,
}: PolarAnnotationLayerProps) {
  const plot = usePlotArea()
  const points = [
    ...annotations.filter((note): note is PointAnnotation => note.type === "point").map((note) => ({ note, auto: false })),
    ...insights.map((note) => ({ note, auto: true })),
  ]
  if (!plot || !points.length) return null

  const rows = data as readonly Row[]
  const cx = plot.x + plot.width / 2
  const cy = plot.y + plot.height / 2
  // both charts use Recharts' default outer radius: 80 % of half the shorter side
  const outer = (Math.min(plot.width, plot.height) / 2) * 0.8

  const anchorOf = (note: PointAnnotation) => {
    if (shape === "pie") {
      const valueKey = series[0]
      const slices = rows.filter((row) => isNumber(row[valueKey]) && (row[valueKey] as number) > 0)
      const total = slices.reduce((sum, row) => sum + (row[valueKey] as number), 0)
      let before = 0
      for (const row of slices) {
        const value = row[valueKey] as number
        if (String(row[index]) === String(note.x)) {
          const angle = ((before + value / 2) / total) * 360
          // on the slice, between the inner and the outer edge, nearer the outer
          return polar(cx, cy, outer * (innerRadius + (1 - innerRadius) * 0.75), angle)
        }
        before += value
      }
      return undefined
    }
    const position = rows.findIndex((row) => String(row[index]) === String(note.x))
    const key = note.series ?? series[0]
    const value = note.y ?? (position >= 0 ? rows[position][key] : undefined)
    if (position < 0 || !isNumber(value)) return undefined
    // the radius axis as Recharts draws it: nice ticks from 0 to the largest value
    const values = rows.flatMap((row) => series.map((other) => row[other])).filter(isNumber)
    const ticks = getNiceTickValues([Math.min(0, ...values), Math.max(...values)], 5, false)
    const [min, max] = [ticks[0], ticks[ticks.length - 1]]
    const radius = max === min ? 0 : ((value - min) / (max - min)) * outer
    return polar(cx, cy, radius, 90 - (position * 360) / rows.length)
  }

  const maxWidth = Math.max(60, Math.min(150, plot.width * 0.38))
  const inputs: (CalloutInput & { lines: string[]; auto: boolean })[] = []
  points.forEach(({ note, auto }, position) => {
    const anchor = anchorOf(note)
    if (!anchor) return
    const lines = wrapText(note.label, maxWidth, fontSize, 3)
    inputs.push({
      id: `polar-${position}`,
      anchor,
      width: Math.max(...lines.map((line) => estimateTextWidth(line, fontSize))) + 6,
      height: lines.length * fontSize * LINE_HEIGHT + 4,
      priority: auto ? (note.priority ?? 0) : 100 + (note.priority ?? 0),
      lines,
      auto,
    })
  })
  // labels go outside the circle where they can: the disc itself is the obstacle
  const disc: Rect = { x: cx - outer * 0.7, y: cy - outer * 0.7, width: outer * 1.4, height: outer * 1.4 }
  const bounds: Rect = { x: plot.x, y: plot.y, width: plot.width, height: plot.height }
  const placed = placeCallouts(inputs, {
    bounds,
    obstacles: [disc],
    distances: [outer * 0.35, outer * 0.5, outer * 0.7, outer * 0.9],
    dropOverlapping: inputs.every((input) => input.auto),
  }).filter((item) => !item.hidden)

  return (
    <ZIndexLayer zIndex={1050}>
      <g data-slot="chart-annotations" aria-hidden fontSize={fontSize}>
        <Callouts placed={placed} inputs={inputs} fontSize={fontSize} />
      </g>
    </ZIndexLayer>
  )
}

export type SvgAnnotationLayerProps = {
  annotations?: readonly ChartAnnotation[]
  /** Automatic callouts from `useChartExplanation`. */
  insights?: readonly PointAnnotation[]
  /** Where callouts, lines and bands go: the plot, without the labels around it. */
  bounds: Rect
  /** What callouts keep clear of: marks and labels. */
  obstacles?: readonly Rect[]
  /** The pixel a point annotation points at, or `undefined` to leave it out. */
  pointAt: (note: PointAnnotation) => Point | undefined
  /** The pixel of a value on the value axis, for value lines and zones. Leave out where they have no place. */
  valueAt?: (value: number) => number | undefined
  /** "y" when values grow upwards (slope), "x" when they grow to the right (dumbbell). Default "y". */
  valueAxis?: "x" | "y"
  /** The pixels a row or category takes on the index axis, for index lines and bands. Leave out where they have no place. */
  indexAt?: (value: AnnotationValue) => { start: number; end: number } | undefined
  fontSize?: number
  /** Formats values of value lines that have no label. */
  format?: (value: number) => string
}

/**
 * Annotations on a chart drawn as plain SVG (pictogram, slope, dumbbell): the chart says where a note points and
 * where a value or row lies, the layer draws bands, lines and callouts, with the same look and placement as on
 * the Recharts charts. Render it last inside the chart's `<svg>`.
 */
export function SvgAnnotationLayer({
  annotations = [],
  insights = [],
  bounds,
  obstacles = [],
  pointAt,
  valueAt,
  valueAxis = "y",
  indexAt,
  fontSize = 12,
  format = (value) => value.toLocaleString(),
}: SvgAnnotationLayerProps) {
  if (!annotations.length && !insights.length) return null
  const small = Math.max(10, fontSize - 1)
  const fixed: FixedLabel[] = []
  const lineRects: Rect[] = []
  const bands: React.ReactNode[] = []
  const lines: React.ReactNode[] = []
  const right = bounds.x + bounds.width

  annotations.forEach((note, position) => {
    if (note.type === "point") return
    const onIndex = note.type === "range" ? (note.axis ?? "index") === "index" : note.axis === "index"
    // values run along `valueAxis`, rows along the other one
    const alongX = onIndex ? valueAxis === "y" : valueAxis === "x"
    const span = (value: AnnotationValue) => {
      if (onIndex) return indexAt?.(value)
      const at = valueAt?.(Number(value))
      return at === undefined || !Number.isFinite(at) ? undefined : { start: at, end: at }
    }
    if (note.type === "range") {
      const a = span(note.from)
      const b = span(note.to)
      if (!a || !b) return
      const low = Math.min(a.start, b.start, a.end, b.end)
      const size = Math.max(1, Math.max(a.start, b.start, a.end, b.end) - low)
      const rect = alongX ? { x: low, y: bounds.y, width: size, height: bounds.height } : { x: bounds.x, y: low, width: bounds.width, height: size }
      bands.push(
        <rect key={`range-${position}`} data-annotation="range" {...rect} fill="var(--foreground)" fillOpacity={0.06} stroke="var(--foreground)" strokeOpacity={0.12} />
      )
      if (note.label) {
        const text = wrapText(note.label, Math.max(40, alongX ? Math.max(rect.width - 6, 60) : bounds.width * 0.5), small, 1)[0] ?? ""
        const width = estimateTextWidth(text, small)
        const x = Math.min(rect.x + 4, right - width - 2)
        const y = rect.y + small + 2
        fixed.push({ x, y, anchor: "start", text, rect: { x, y: y - small, width, height: small * LINE_HEIGHT } })
      }
      return
    }
    const found = span(note.value)
    if (!found) return
    const at = (found.start + found.end) / 2
    const coords = alongX ? { x1: at, x2: at, y1: bounds.y, y2: bounds.y + bounds.height } : { x1: bounds.x, x2: right, y1: at, y2: at }
    lineRects.push(alongX ? { x: at - 2, y: bounds.y, width: 4, height: bounds.height } : { x: bounds.x, y: at - 2, width: bounds.width, height: 4 })
    lines.push(
      <line
        key={`line-${position}`}
        data-annotation="line"
        {...coords}
        stroke="var(--foreground)"
        strokeOpacity={0.6}
        strokeWidth={1.25}
        strokeDasharray={note.stroke === "solid" ? undefined : "4 3"}
      />
    )
    const label = note.label ?? (onIndex ? String(note.value) : format(Number(note.value)))
    const text = wrapText(label, bounds.width * 0.6, small, 1)[0] ?? ""
    const width = estimateTextWidth(text, small)
    if (alongX) {
      const fits = at + 4 + width <= right
      const x = fits ? at + 4 : at - 4
      const y = bounds.y + small + 2
      fixed.push({ x, y, anchor: fits ? "start" : "end", text, rect: { x: fits ? x : x - width, y: y - small, width, height: small * LINE_HEIGHT } })
    } else {
      const above = at - small - 4 >= bounds.y
      const y = above ? at - 4 : at + small + 2
      fixed.push({ x: right - 4, y, anchor: "end", text, rect: { x: right - 4 - width, y: y - small, width, height: small * LINE_HEIGHT } })
    }
  })
  stepApart(fixed, small)

  const maxWidth = Math.max(60, Math.min(170, bounds.width * 0.42))
  const inputs: CalloutBox[] = []
  const points = [
    ...annotations.filter((note): note is PointAnnotation => note.type === "point").map((note) => ({ note, auto: false })),
    ...insights.map((note) => ({ note, auto: true })),
  ]
  points.forEach(({ note, auto }, position) => {
    const anchor = pointAt(note)
    if (!anchor || !Number.isFinite(anchor.x) || !Number.isFinite(anchor.y)) return
    inputs.push(calloutBox(`svg-${position}`, anchor, note, auto, maxWidth, fontSize))
  })
  const placed = placeAll(inputs, bounds, [...obstacles, ...lineRects, ...fixed.map((label) => label.rect)])

  return (
    <>
      {bands.length ? (
        <g data-slot="chart-annotations-bands" aria-hidden pointerEvents="none">
          {bands}
        </g>
      ) : null}
      <g data-slot="chart-annotations" aria-hidden fontSize={fontSize} pointerEvents="none">
        {lines}
        <FixedLabels labels={fixed} fontSize={small} />
        <Callouts placed={placed} inputs={inputs} fontSize={fontSize} />
      </g>
    </>
  )
}

/**
 * The explanation as a visible line under a chart, "How to read this: ...". Charts show it with `showExplanation`;
 * on its own it explains any data with the same texts, for example next to a table.
 */
export function ChartExplanation({
  text,
  data,
  chart,
  className,
  label,
  ...props
}: {
  /** A ready text, for example from `explain()`. Without it the text is generated from `data` and `chart`. */
  text?: string
  data?: readonly object[]
  /** The chart the data belongs to, such as "line" or "bar". */
  chart?: ExplainKind
  /** The lead-in; default "How to read this:" (German "So liest man das:"). `null` for none. */
  label?: React.ReactNode
  className?: string
} & ExplainProps & { format?: (value: number) => string; formatIndex?: (value: string) => string }) {
  const { locale = "en" } = useChartMessages()
  const { format, formatIndex, ...explainProps } = props
  const generated = text ?? (chart ? explain(data, chart, explainProps, { locale, format, formatIndex }).text : "")
  if (!generated) return null
  const lead = label === undefined ? (locale === "de" ? "So liest man das:" : "How to read this:") : label
  return (
    <p data-slot="chart-explanation" className={className ?? "text-sm leading-relaxed text-muted-foreground"}>
      {lead ? <span className="font-medium text-foreground">{lead} </span> : null}
      {generated}
    </p>
  )
}
