"use client"

import * as React from "react"

import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts"

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  ChartFrame,
  chartFocusRing,
  chartLabel,
  cleanRows,
  hasGaps,
  hasNegatives,
  hasValues,
  shorten,
  type ChartFrameProps,
} from "@/components/charts/chart-frame"
import { useChartIssues } from "@/components/charts/chart-messages"
import { areaContract } from "@/lib/core/contracts/area"

type Key<TData> = Extract<keyof TData, string>

export type AreaChartProps<TData extends object> = {
  /** One object per position on the index axis. */
  data: TData[]
  /** Label and color per series key. */
  config: ChartConfig
  /** The key of the category or time field. */
  index: Key<TData>
  /** The keys to draw. Defaults to every key of `config`. */
  series?: Key<TData>[]
  /** "stacked" puts the areas on top of each other, "percent" also scales every position to 100%. */
  stack?: "none" | "stacked" | "percent"
  curve?: "linear" | "monotone" | "natural" | "step"
  /** Fade the fill out towards the bottom. */
  gradient?: boolean
  showDots?: boolean
  /** Width of the lines in pixels. */
  strokeWidth?: number
  /** Opacity of the fill, from 0 to 1. Not used with `gradient`. */
  fillOpacity?: number
  showGrid?: boolean
  showLegend?: boolean
  /** The axis with the categories. */
  showIndexAxis?: boolean
  /** The axis with the values. */
  showValueAxis?: boolean
  /** Formats values on the value axis, in labels and in the tooltip. */
  valueFormatter?: (value: number) => string
  /** Formats the ticks of the index axis. */
  indexFormatter?: (value: string) => string
  className?: string
} & ChartFrameProps

/** One tooltip row with a formatted value, in the look of the default row. */
function tooltipRow(
  config: ChartConfig,
  valueFormatter: (value: number) => string
) {
  return function row(
    value: unknown,
    name: unknown,
    item: { color?: string; payload?: { fill?: string } }
  ) {
    return (
      <>
        <span
          className="size-2.5 shrink-0 rounded-[2px]"
          style={{ background: item.color ?? item.payload?.fill }}
        />
        <span className="text-muted-foreground">
          {config[String(name)]?.label ?? String(name)}
        </span>
        <span className="ml-auto pl-4 font-mono font-medium tabular-nums">
          {valueFormatter(Number(value))}
        </span>
      </>
    )
  }
}

export function AreaChart<TData extends object>({
  data,
  config,
  index,
  series = Object.keys(config) as Key<TData>[],
  stack = "none",
  curve = "monotone",
  gradient = false,
  showDots = false,
  strokeWidth = 2,
  fillOpacity = 0.4,
  showGrid = true,
  showLegend = false,
  showIndexAxis = true,
  showValueAxis = false,
  valueFormatter,
  indexFormatter,
  className,
  ...frame
}: AreaChartProps<TData>) {
  const rows = React.useMemo(() => cleanRows(data, series), [data, series])
  const label = chartLabel("Area chart", series.map((key) => config[key]?.label ?? key))
  // a single point, or one between two gaps, draws no area, so the points get dots
  const dots = showDots || rows.length === 1 || hasGaps(rows, series)
  // gradients are looked up by id, so the ids must be unique per chart
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const percent = stack === "percent"

  const issues = useChartIssues(areaContract, { data, config, index, series, stack, curve, strokeWidth, fillOpacity })

  return (
    <ChartFrame
      issues={issues}
      kind="area"
      label={label}
      empty={!hasValues(rows, series)}
      legend={showLegend}
      className={className}
      {...frame}
    >
      <ChartContainer config={config} className={`${chartFocusRing} ${className ?? ""}`}>
        <RechartsAreaChart
          accessibilityLayer
          title={typeof frame.title === "string" ? frame.title : label}
          desc={frame.description}
          data={rows}
          stackOffset={percent ? "expand" : undefined}
          margin={{ top: 8, right: 12, left: 12 }}
        >
          {gradient ? (
            <defs>
              {series.map((key) => (
                <linearGradient key={key} id={`${id}-${key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={`var(--color-${key})`} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={`var(--color-${key})`} stopOpacity={0.1} />
                </linearGradient>
              ))}
            </defs>
          ) : null}
          {showGrid ? <CartesianGrid vertical={false} /> : null}
          <XAxis
            dataKey={index}
            hide={!showIndexAxis}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tickFormatter={indexFormatter ?? ((value: string) => shorten(value, 12))}
          />
          <YAxis
            hide={!showValueAxis}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            width={48}
            tickFormatter={
              percent
                ? (value: number) => `${Math.round(value * 100)}%`
                : valueFormatter
            }
          />
          {hasNegatives(rows, series) ? (
            <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeOpacity={0.6} />
          ) : null}
          <ChartTooltip
            content={
              <ChartTooltipContent
                indicator="line"
                formatter={
                  valueFormatter ? tooltipRow(config, valueFormatter) : undefined
                }
              />
            }
          />
          {showLegend ? <ChartLegend itemSorter={null} content={<ChartLegendContent />} /> : null}
          {series.map((key) => (
            <Area
              key={key}
              dataKey={key}
              type={curve}
              stackId={stack === "none" ? undefined : "stack"}
              stroke={`var(--color-${key})`}
              strokeWidth={strokeWidth}
              fill={gradient ? `url(#${id}-${key})` : `var(--color-${key})`}
              fillOpacity={gradient ? 1 : fillOpacity}
              dot={dots ? { r: 3, fillOpacity: 1 } : false}
            />
          ))}
        </RechartsAreaChart>
      </ChartContainer>
    </ChartFrame>
  )
}
