"use client"

import * as React from "react"

import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart as RechartsComposedChart,
  Line,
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
  hasNegatives,
  hasValues,
  shorten,
  type ChartFrameProps,
} from "@/components/charts/chart-frame"
import { useChartIssues } from "@/components/charts/chart-messages"
import { composedContract } from "@/lib/core/contracts/composed"

type Key<TData> = Extract<keyof TData, string>

export type ComposedSeries<TData extends object> = {
  key: Key<TData>
  type: "bar" | "line" | "area"
  /** The value axis this series is measured on. "right" adds a second axis. */
  axis?: "left" | "right"
  /** Series with the same stack are put on top of each other. */
  stack?: string
}

export type ComposedChartProps<TData extends object> = {
  /** One object per position on the index axis. */
  data: TData[]
  /** Label and color per series key. */
  config: ChartConfig
  /** The key of the category or time field. */
  index: Key<TData>
  /** What to draw, from back to front. */
  series: ComposedSeries<TData>[]
  curve?: "linear" | "monotone" | "natural" | "step"
  /** Width of the lines in pixels. */
  strokeWidth?: number
  showGrid?: boolean
  showLegend?: boolean
  showIndexAxis?: boolean
  showValueAxis?: boolean
  /** Formats values of the left axis; also used in the tooltip for its series. */
  valueFormatter?: (value: number) => string
  /** Formats values of the right axis. Defaults to `valueFormatter`. */
  rightValueFormatter?: (value: number) => string
  indexFormatter?: (value: string) => string
  className?: string
} & ChartFrameProps

export function ComposedChart<TData extends object>({
  data,
  config,
  index,
  series,
  curve = "monotone",
  strokeWidth = 2,
  showGrid = true,
  showLegend = false,
  showIndexAxis = true,
  showValueAxis = true,
  valueFormatter,
  rightValueFormatter = valueFormatter,
  indexFormatter,
  className,
  ...frame
}: ComposedChartProps<TData>) {
  const keys = React.useMemo(() => series.map((item) => item.key), [series])
  const rows = React.useMemo(() => cleanRows(data, keys), [data, keys])
  const label = chartLabel("Composed chart", keys.map((key) => config[key]?.label ?? key))
  const leftKeys = series.filter((item) => item.axis !== "right").map((item) => item.key)
  const hasRightAxis = series.some((item) => item.axis === "right")
  const format = (key: string) =>
    series.find((item) => item.key === key)?.axis === "right"
      ? rightValueFormatter
      : valueFormatter

  const issues = useChartIssues(composedContract, { data, config, index, series, curve, strokeWidth })

  return (
    <ChartFrame
      issues={issues}
      kind="composed"
      label={label}
      empty={!hasValues(rows, keys)}
      legend={showLegend}
      className={className}
      {...frame}
    >
      <ChartContainer config={config} className={`${chartFocusRing} ${className ?? ""}`}>
        <RechartsComposedChart
          accessibilityLayer
          title={typeof frame.title === "string" ? frame.title : label}
          desc={frame.description}
          data={rows}
          margin={{ top: 8, right: 12, left: 12 }}
        >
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
            yAxisId="left"
            hide={!showValueAxis}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            width={48}
            tickFormatter={valueFormatter}
          />
          {hasRightAxis ? (
            <YAxis
              yAxisId="right"
              orientation="right"
              hide={!showValueAxis}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              width={48}
              tickFormatter={rightValueFormatter}
            />
          ) : null}
          {hasNegatives(rows, leftKeys) ? (
            <ReferenceLine yAxisId="left" y={0} stroke="var(--muted-foreground)" strokeOpacity={0.6} />
          ) : null}
          <ChartTooltip
            content={
              <ChartTooltipContent
                formatter={(value, name, item) => (
                  <>
                    <span
                      className="size-2.5 shrink-0 rounded-[2px]"
                      style={{ background: item.color }}
                    />
                    <span className="text-muted-foreground">
                      {config[String(name)]?.label ?? String(name)}
                    </span>
                    <span className="ml-auto pl-4 font-mono font-medium tabular-nums">
                      {format(String(name))?.(Number(value)) ??
                        Number(value).toLocaleString()}
                    </span>
                  </>
                )}
              />
            }
          />
          {showLegend ? <ChartLegend itemSorter={null} content={<ChartLegendContent />} /> : null}
          {series.map(({ key, type, axis = "left", stack }) => {
            const color = `var(--color-${key})`

            if (type === "bar") {
              return (
                <Bar key={key} dataKey={key} yAxisId={axis} stackId={stack} fill={color} radius={stack ? 0 : 6} />
              )
            }
            if (type === "area") {
              return (
                <Area key={key} dataKey={key} yAxisId={axis} stackId={stack} type={curve} stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={0.3} />
              )
            }
            return (
              <Line key={key} dataKey={key} yAxisId={axis} type={curve} stroke={color} strokeWidth={strokeWidth} dot={rows.length === 1 ? { r: 3, fill: color } : false} />
            )
          })}
        </RechartsComposedChart>
      </ChartContainer>
    </ChartFrame>
  )
}
