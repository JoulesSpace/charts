"use client"

import * as React from "react"

import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart as RechartsRadarChart,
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

export type RadarChartProps<TData extends object> = {
  /** One object per axis of the radar. */
  data: TData[]
  /** Label and color per series key. */
  config: ChartConfig
  /** The key of the field that names the axes. */
  index: Key<TData>
  /** The keys to draw. Defaults to every key of `config`. */
  series?: Key<TData>[]
  /** The shape of the grid lines. */
  grid?: "polygon" | "circle" | "none"
  /** Fill the shapes. Without it only the outlines are drawn. */
  filled?: boolean
  showDots?: boolean
  /** Width of the lines in pixels. */
  strokeWidth?: number
  /** Opacity of the fill when `filled`, from 0 to 1. */
  fillOpacity?: number
  showLegend?: boolean
  /** Formats values in the tooltip. */
  valueFormatter?: (value: number) => string
  /** Formats the axis names. */
  indexFormatter?: (value: string) => string
  className?: string
}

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

export function RadarChart<TData extends object>({
  data,
  config,
  index,
  series = Object.keys(config) as Key<TData>[],
  grid = "polygon",
  filled = true,
  showDots = false,
  strokeWidth = 2,
  fillOpacity = 0.4,
  showLegend = false,
  valueFormatter,
  indexFormatter,
  className,
}: RadarChartProps<TData>) {
  return (
    <ChartContainer config={config} className={className}>
      <RechartsRadarChart data={data}>
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              indicator="line"
              formatter={
                valueFormatter ? tooltipRow(config, valueFormatter) : undefined
              }
            />
          }
        />
        <PolarAngleAxis dataKey={index} tickFormatter={indexFormatter} />
        {grid === "none" ? null : <PolarGrid gridType={grid} />}
        {series.map((key) => (
          <Radar
            key={key}
            dataKey={key}
            stroke={`var(--color-${key})`}
            strokeWidth={strokeWidth}
            fill={`var(--color-${key})`}
            fillOpacity={filled ? fillOpacity : 0}
            dot={showDots ? { r: 3, fillOpacity: 1 } : false}
          />
        ))}
        {showLegend ? <ChartLegend itemSorter={null} content={<ChartLegendContent />} /> : null}
      </RechartsRadarChart>
    </ChartContainer>
  )
}
