"use client"

import * as React from "react"

import { Bar, BarChart as RechartsBarChart, CartesianGrid, Cell, LabelList, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import {
  ChartActiveRow,
  ChartFrame,
  chartFocusRing,
  useChartLabel,
  ChartLegendList,
  hasValues,
  selectOpacity,
  shorten,
  useChartSelect,
  type ChartFrameProps,
  type ChartSelectProps,
} from "@/components/charts/chart-frame"
import { CartesianAnnotationLayer, useChartExplanation, type ChartAnnotationProps } from "@/components/charts/chart-annotations"
import { useChartIssues } from "@/components/charts/chart-messages"
import { useChartSize } from "@/components/charts/chart-svg"
import {
  animationProps,
  axisProps,
  charsThatFit,
  chartMargin,
  containerProps,
  contextColor,
  gridProps,
  rowsPlotHeight,
  styleFormatter,
  useChartStyle,
  type ChartStyleProps,
} from "@/components/charts/chart-style"
import { divergingContract } from "@/lib/core/contracts/diverging"

type Key<TData> = Extract<keyof TData, string>

export type DivergingChartProps<TData extends object> = {
  /** One object per item or question. */
  data: TData[]
  /** Label and color per level (or of the one value field). Levels without a color get a diverging palette. */
  config: ChartConfig
  /** The key of the item field: one bar per item. */
  index: Key<TData>
  /**
   * The levels from most negative to most positive ("Strongly disagree" … "Strongly agree"), or one field with
   * values above and below zero. Defaults to every key of `config`.
   */
  series?: Key<TData>[]
  /** The level on the centre line, half on each side. Defaults to the middle one of an odd number of levels. */
  neutral?: Key<TData>
  /** Every row as shares of its total. Defaults to true with several levels. */
  percent?: boolean
  /** Colour of the bars below zero when there is only one value field. */
  negativeColor?: string
  /** Write the value inside every segment that is wide enough. */
  showLabels?: boolean
  showLegend?: boolean
  /** Corner radius of the outer ends. */
  radius?: number
  showGrid?: boolean
  /** The axis with the values. */
  showValueAxis?: boolean
  /** Formats values on the axis, in labels and in the tooltip. */
  valueFormatter?: (value: number) => string
  /** Formats the item names. */
  indexFormatter?: (value: string) => string
  className?: string
} & ChartFrameProps &
  ChartSelectProps &
  ChartStyleProps &
  /**
   * `highlight`: items (rows) to stand out, the others turn grey; with one item the explanation leads with it.
   * `annotations`: points on an item (`x` the item; at the end of its positive side, `series: "negative"` for the
   * other end), value lines and zones (in the units of the axis, so percent with several levels), lines and bands
   * across items (`axis: "index"`). `insights`: "max" (most positive) and "min" (most negative), both by default.
   */
  ChartAnnotationProps

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value)
/** Round ticks covering `[low, high]` and zero, about `count` of them. */
export function signedTicks(low: number, high: number, count = 4) {
  const span = Math.max(high, 0) - Math.min(low, 0)
  if (!(span > 0)) return [-1, 0, 1]
  const raw = span / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 2, 2.5, 5, 10].find((factor) => factor * power >= raw) ?? 10) * power
  const from = Math.floor(Math.min(low, 0) / step + 1e-9)
  const to = Math.ceil(Math.max(high, 0) / step - 1e-9)
  return Array.from({ length: to - from + 1 }, (_, i) => Number(((from + i) * step).toPrecision(12)))
}

type LabelProps = { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: unknown }

/** A value label just outside the outer end of a bar, whichever way the bar grows. */
function OuterLabel({ formatter, fontSize, ...props }: LabelProps & { formatter: (value: number) => string; fontSize: number }) {
  const [x, y, width, height] = [props.x, props.y, props.width, props.height].map(Number)
  if (!finite(props.value) || ![x, y, width, height].every(Number.isFinite)) return null
  const left = props.value < 0
  const edge = left ? Math.min(x, x + width) - 6 : Math.max(x, x + width) + 6
  return (
    <text x={edge} y={y + height / 2} dy="0.35em" textAnchor={left ? "end" : "start"} fontSize={fontSize} className="fill-foreground">
      {formatter(props.value)}
    </text>
  )
}

const NEUTRAL_LEFT = "__neutral_left"
const NEUTRAL_RIGHT = "__neutral_right"

/** How the levels split: the ones left of the centre (mildest first), the neutral one, the ones right (mildest first). */
export function divergingLevels(series: readonly string[], neutral?: string) {
  const middle = neutral && series.includes(neutral) ? neutral : series.length % 2 === 1 && series.length > 1 ? series[(series.length - 1) / 2] : undefined
  const at = middle ? series.indexOf(middle) : series.length / 2
  const negative = series.slice(0, Math.floor(at)).reverse()
  const positive = series.slice(middle ? at + 1 : Math.ceil(at))
  return { negative, neutral: middle, positive }
}

/**
 * The rows as the chart stacks them: shares of the row total with `percent`, the negative levels below zero and the
 * neutral level split in two halves around it. Keeps the original values under `__raw_<key>` for the tooltip.
 */
export function divergingRows<TData extends object>(data: readonly TData[], series: readonly string[], options: { neutral?: string; percent?: boolean } = {}) {
  const { negative, neutral, positive } = divergingLevels(series, options.neutral)
  return (Array.isArray(data) ? data : []).map((row) => {
    const r = row as Record<string, unknown>
    const total = series.reduce((sum, key) => sum + (finite(r[key]) ? Math.abs(r[key] as number) : 0), 0)
    const scale = (value: number) => (options.percent && total ? (value / total) * 100 : value)
    const out: Record<string, unknown> = { ...r }
    for (const key of series) out[`__raw_${key}`] = finite(r[key]) ? scale(Math.abs(r[key] as number)) : null
    for (const key of negative) out[key] = finite(r[key]) ? -scale(Math.abs(r[key] as number)) : null
    for (const key of positive) out[key] = finite(r[key]) ? scale(Math.abs(r[key] as number)) : null
    if (neutral) {
      const half = finite(r[neutral]) ? scale(Math.abs(r[neutral] as number)) / 2 : null
      out[NEUTRAL_LEFT] = half === null ? null : -half
      out[NEUTRAL_RIGHT] = half
    }
    return out
  })
}

/** A diverging palette from the theme: the second chart colour for the negative side, the first for the positive. */
function levelColor(side: "negative" | "positive", step: number, steps: number) {
  const strength = steps <= 1 ? 80 : Math.round(45 + (55 * step) / (steps - 1))
  return `color-mix(in oklab, var(${side === "negative" ? "--chart-2" : "--chart-1"}) ${strength}%, var(--background))`
}
const NEUTRAL_COLOR = "color-mix(in oklab, var(--muted-foreground) 35%, var(--background))"

type TooltipProps = {
  active?: boolean
  label?: React.ReactNode
  payload?: readonly { payload?: Record<string, unknown> }[]
}

type TooltipContext = {
  index: string
  config: ChartConfig
  series: readonly string[]
  single: boolean
  negativeColor: string
  colorOf: (key: string) => string
  valueFormatter: (value: number) => string
  indexFormatter?: (value: string) => string
}

/** The tooltip: every level once, in its order, with its share (the neutral level whole, not in halves). */
function DivergingTooltip({ active, label: title, payload, context }: TooltipProps & { context: TooltipContext }) {
  const { index, config, series, single, negativeColor, colorOf, valueFormatter, indexFormatter } = context
  const row = payload?.[0]?.payload
  if (!active || !row) return null
  const name = String(row[index] ?? title ?? "")
  return (
    <div className="grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
      <div className="font-medium">{config[name]?.label ?? (indexFormatter ? indexFormatter(name) : name)}</div>
      <div className="grid gap-1.5">
        {series.map((key) => {
          const raw = single ? row[key] : row[`__raw_${key}`]
          return (
            <div key={key} className="flex w-full items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: single && finite(raw) && raw < 0 ? negativeColor : colorOf(key) }} />
              <span className="text-muted-foreground">{config[key]?.label ?? key}</span>
              <span className="ml-auto pl-4 font-mono font-medium tabular-nums">{finite(raw) ? valueFormatter(raw) : "-"}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/**
 * Bars that grow both ways from a centre line. With several levels it is a Likert chart: the negative answers go
 * left, the positive right, the neutral one straddles the line. With one field it colours values by sign.
 */
export function DivergingChart<TData extends object>({
  data,
  config,
  index,
  series = Object.keys(config) as Key<TData>[],
  neutral,
  percent: ownPercent,
  negativeColor = "var(--chart-2)",
  showLabels = false,
  showLegend: ownLegend,
  radius: ownRadius,
  showGrid: ownGrid,
  showValueAxis: ownValueAxis,
  valueFormatter: ownFormatter,
  indexFormatter,
  className,
  preset,
  tone,
  onSelect,
  selected,
  annotations,
  highlight,
  insights,
  ...frame
}: DivergingChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const single = series.length === 1
  const percent = ownPercent ?? !single
  const radius = ownRadius ?? Math.min(style.radius, 4)
  const showGrid = ownGrid ?? style.grid !== "none"
  const showLegend = (ownLegend ?? style.legend !== "none") && !single
  const showValueAxis = ownValueAxis ?? true
  const base = ownFormatter ?? styleFormatter(style) ?? ((value: number) => (percent ? `${Math.round(value)}%` : value.toLocaleString()))
  const container = containerProps(style)
  const levels = divergingLevels(series, neutral)
  const rows = React.useMemo(() => divergingRows(data, series, { neutral, percent }), [data, series, neutral, percent])
  const label = useChartLabel("Diverging bar chart", series.map((key) => config[key]?.label ?? key))
  const fullIndex = indexFormatter ?? ((value: string) => value)
  // the names take at most a third of a narrow chart
  const [measureRef, size] = useChartSize<HTMLDivElement>()
  const indexWidth = Math.min(160, size.width ? Math.max(48, size.width * 0.34) : 160, Math.max(40, ...rows.map((row) => Math.min(16, String(fullIndex(String(row[index] ?? ""))).length) * 7 + 20)))
  // every row keeps its name: cut to the room there is (the tooltip shows it whole), and the plot grows with the rows
  const formatIndex = (value: string) => shorten(fullIndex(value), Math.min(16, charsThatFit(indexWidth - 12, style.fontSize)))
  const minPlot = rowsPlotHeight(rows.length, style.fontSize) + (ownValueAxis ?? true ? style.fontSize + 16 : 8)
  const select = useChartSelect(onSelect, index)
  const muted = Boolean(selected?.length)

  const explained = useChartExplanation(
    "diverging",
    data,
    { config, index, series, neutral, focus: highlight },
    { format: (value) => base(single ? value : Math.abs(value)), formatIndex: indexFormatter, annotations, insights }
  )
  const highlighted = new Set((highlight === undefined ? [] : typeof highlight === "string" ? [highlight] : highlight).map(String))
  const greyRow = (row: Record<string, unknown>) => highlighted.size > 0 && !highlighted.has(String(row[index]))
  const issues = useChartIssues(divergingContract, { data, config, index, series, neutral, percent, radius })

  // colours: the config's, else the diverging palette by distance from the centre
  const colorOf = (key: string) => {
    const entry = config[key] as { color?: string; theme?: object } | undefined
    if (entry?.color) return entry.color
    if (entry?.theme) return `var(--color-${key})`
    if (single) return "var(--chart-1)"
    if (key === levels.neutral) return NEUTRAL_COLOR
    const n = levels.negative.indexOf(key)
    if (n >= 0) return levelColor("negative", n, levels.negative.length)
    return levelColor("positive", levels.positive.indexOf(key), levels.positive.length)
  }
  // stacking order: from the centre outwards on both sides
  const stack = single
    ? series.map((key) => ({ key: key as string, level: key as string, side: 0 }))
    : [
        ...(levels.neutral ? [{ key: NEUTRAL_LEFT, level: levels.neutral, side: -1 }] : []),
        ...levels.negative.map((key) => ({ key, level: key, side: -1 })),
        ...(levels.neutral ? [{ key: NEUTRAL_RIGHT, level: levels.neutral, side: 1 }] : []),
        ...levels.positive.map((key) => ({ key, level: key, side: 1 })),
      ]
  const outerLeft = levels.negative.at(-1) ?? (levels.neutral ? NEUTRAL_LEFT : undefined)
  const outerRight = levels.positive.at(-1) ?? (levels.neutral ? NEUTRAL_RIGHT : undefined)
  const shown: ChartConfig = Object.fromEntries(stack.map(({ key, level }) => [key, { label: config[level]?.label ?? level, color: colorOf(level) }]))

  // both sides on one scale: as far left as right
  const sums = rows.map((row) => {
    let low = 0
    let high = 0
    for (const { key } of stack) {
      const value = row[key]
      if (finite(value)) value < 0 ? (low += value) : (high += value)
    }
    return [low, high]
  })
  const largest = Math.max(0, ...sums.flatMap(([low, high]) => [-low, high]))
  // the two ends of every row, where callouts point
  const sideRows = rows.map((row, position) => ({ [index]: row[index], positive: sums[position][1], negative: sums[position][0] }))
  // both sides on one symmetric scale for a scale of answers; zero and the data for one signed field
  const half = signedTicks(-largest, largest, 4).filter((tick) => tick >= 0)
  const ticks = single ? signedTicks(Math.min(0, ...sums.map(([low]) => low)), Math.max(0, ...sums.map(([, high]) => high))) : [...half.slice(1).reverse().map((tick) => -tick), ...half]
  const domain: [number, number] = [ticks[0], ticks[ticks.length - 1]]
  const valueFormatter = (value: number) => base(single ? value : Math.abs(value))

  return (
    <ChartFrame
      issues={issues}
      kind="diverging"
      explanation={explained}
      label={label}
      empty={!hasValues(rows, stack.map((item) => item.key))}
      legend={showLegend}
      legendBelow
      skeletonMinHeight={minPlot}
      className={className}
      titleSize={style.titleSize}
      {...frame}
    >
      <div ref={measureRef} className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-1">
        <ChartContainer
          config={shown}
          className={`${chartFocusRing} ${container.tabular} ${className ?? ""}`}
          style={{ width: "100%", minHeight: minPlot, ...container.style }}
          data-chart-preset={container["data-chart-preset"]}
          data-chart-tone={container["data-chart-tone"]}
          onKeyDown={select.active ? select.onKeyDown : undefined}
        >
          <RechartsBarChart
            accessibilityLayer
            aria-label={typeof frame.title === "string" ? frame.title : label}
            desc={frame.description}
            data={rows}
            layout="vertical"
            stackOffset="sign"
            barCategoryGap="20%"
            margin={{ ...chartMargin(style, { right: showLabels && single ? 44 : 12 }), left: chartMargin(style).left + (showLabels && single ? 36 : 0) }}
            onClick={onSelect ? (state) => state?.activeLabel != null && onSelect(String(state.activeLabel)) : undefined}
            style={onSelect ? { cursor: "pointer" } : undefined}
          >
            {select.active ? <ChartActiveRow rowRef={select.rowRef} /> : null}
            {showGrid ? <CartesianGrid {...gridProps(style, "x")} /> : null}
            <XAxis type="number" hide={!showValueAxis} domain={domain} ticks={ticks} {...axisProps(style, "value")} tickFormatter={valueFormatter} />
            <YAxis dataKey={index} type="category" width={indexWidth} interval={0} {...axisProps(style, "index")} tickFormatter={formatIndex} />
            <ReferenceLine x={0} stroke="var(--muted-foreground)" strokeOpacity={0.7} />
            <ChartTooltip cursor={false} content={<DivergingTooltip context={{ index, config, series, single, negativeColor, colorOf, valueFormatter, indexFormatter }} />} />
            {stack.map(({ key }) => (
              <Bar
                key={key}
                dataKey={key}
                stackId={single ? undefined : "diverging"}
                fill={shown[key]?.color}
                {...animationProps(style)}
                radius={single ? radius : key === outerLeft || key === outerRight ? [0, radius, radius, 0] : 0}
              >
                {single || muted || highlighted.size
                  ? rows.map((row, position) => (
                      <Cell
                        key={position}
                        fill={greyRow(row) ? contextColor : single && finite(row[key]) && (row[key] as number) < 0 ? negativeColor : shown[key]?.color}
                        fillOpacity={selectOpacity(selected, row[index])}
                      />
                    ))
                  : null}
                {showLabels && single ? <LabelList dataKey={key} content={<OuterLabel formatter={valueFormatter} fontSize={style.fontSize} />} /> : null}
                {showLabels && !single && key !== NEUTRAL_RIGHT ? (
                  <LabelList
                    dataKey={key === NEUTRAL_LEFT ? `__raw_${levels.neutral}` : key}
                    position={key === NEUTRAL_LEFT ? "insideRight" : "center"}
                    className="fill-foreground"
                    fontSize={style.fontSize}
                    formatter={(value: unknown) =>
                      // a segment too narrow for its number stays unlabelled
                      finite(value) && Math.abs(value) >= (largest || 1) * 0.08 ? valueFormatter(value) : ""
                    }
                  />
                ) : null}
              </Bar>
            ))}
            <CartesianAnnotationLayer
              annotations={single ? annotations : annotations?.map((note) => (note.type === "point" && note.series !== "negative" ? { ...note, series: "positive" } : note))}
              insights={explained.insights}
              data={single ? rows : sideRows}
              index={index}
              series={single ? series : ["positive", "negative"]}
              indexAxis="y"
              bars
              fontSize={style.fontSize}
              format={valueFormatter}
            />
          </RechartsBarChart>
        </ChartContainer>
        {showLegend ? (
          <ChartLegendList
            className="text-xs"
            config={Object.fromEntries(series.map((key) => [key, { label: config[key]?.label ?? key }]))}
            payload={series.map((key) => ({ value: key, dataKey: key, color: colorOf(key) }))}
          />
        ) : null}
      </div>
    </ChartFrame>
  )
}
