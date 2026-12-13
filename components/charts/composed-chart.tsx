"use client"

import * as React from "react"

import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart as RechartsComposedChart,
  Line,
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
}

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
}: ComposedChartProps<TData>) {
  const hasRightAxis = series.some((item) => item.axis === "right")
  const format = (key: string) =>
    series.find((item) => item.key === key)?.axis === "right"
      ? rightValueFormatter
      : valueFormatter

  return (
    <ChartContainer config={config} className={className}>
      <RechartsComposedChart
        accessibilityLayer
        data={data}
        margin={{ top: 8, right: 12, left: 12 }}
      >
        {showGrid ? <CartesianGrid vertical={false} /> : null}
        <XAxis
          dataKey={index}
          hide={!showIndexAxis}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={indexFormatter}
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
            <Line key={key} dataKey={key} yAxisId={axis} type={curve} stroke={color} strokeWidth={strokeWidth} dot={false} />
          )
        })}
      </RechartsComposedChart>
    </ChartContainer>
  )
}
