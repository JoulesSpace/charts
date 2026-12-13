"use client"

import * as React from "react"

import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  ErrorBar,
  LabelList,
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

export type BarChartProps<TData extends object> = {
  /** One object per position on the index axis. */
  data: TData[]
  /** Label and color per series key. */
  config: ChartConfig
  /** The key of the category or time field. */
  index: Key<TData>
  /** The keys to draw. Defaults to every key of `config`. */
  series?: Key<TData>[]
  /** "vertical" bars rise from the bottom, "horizontal" bars grow to the right. */
  orientation?: "vertical" | "horizontal"
  /** Put the series on top of each other instead of side by side. */
  stacked?: boolean
  /** Write the value next to every bar. */
  showLabels?: boolean
  /**
   * Error bars: for a series key, the key of the field that holds its error. The field is a number
   * (plus and minus the same amount) or a `[below, above]` pair. Ignored when `stacked`.
   */
  errors?: Partial<Record<Key<TData>, Key<TData>>>
  /** Corner radius of the bars. */
  radius?: number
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

export function BarChart<TData extends object>({
  data,
  config,
  index,
  series = Object.keys(config) as Key<TData>[],
  orientation = "vertical",
  stacked = false,
  showLabels = false,
  errors,
  radius = 6,
  showGrid = true,
  showLegend = false,
  showIndexAxis = true,
  showValueAxis = false,
  valueFormatter,
  indexFormatter,
  className,
}: BarChartProps<TData>) {
  const horizontal = orientation === "horizontal"

  const indexAxis = {
    dataKey: index,
    type: "category" as const,
    hide: !showIndexAxis,
    tickLine: false,
    axisLine: false,
    tickMargin: 8,
    tickFormatter: indexFormatter,
  }
  const valueAxis = {
    type: "number" as const,
    hide: !showValueAxis,
    tickLine: false,
    axisLine: false,
    tickMargin: 8,
    tickFormatter: valueFormatter,
  }

  return (
    <ChartContainer config={config} className={className}>
      <RechartsBarChart
        accessibilityLayer
        data={data}
        // Recharts names the layout after the direction of the index axis
        layout={horizontal ? "vertical" : "horizontal"}
        margin={{
          top: showLabels && !horizontal ? 20 : 8,
          right: showLabels && horizontal ? 40 : 12,
          left: 12,
        }}
      >
        {showGrid ? (
          <CartesianGrid vertical={horizontal} horizontal={!horizontal} />
        ) : null}
        {horizontal ? (
          <>
            <XAxis {...valueAxis} />
            <YAxis {...indexAxis} width={80} />
          </>
        ) : (
          <>
            <XAxis {...indexAxis} />
            <YAxis {...valueAxis} width={48} />
          </>
        )}
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={
                valueFormatter ? tooltipRow(config, valueFormatter) : undefined
              }
            />
          }
        />
        {showLegend ? <ChartLegend itemSorter={null} content={<ChartLegendContent />} /> : null}
        {series.map((key, position) => {
          const last = position === series.length - 1
          const errorKey = stacked ? undefined : errors?.[key]

          return (
            <Bar
              key={key}
              dataKey={key}
              stackId={stacked ? "stack" : undefined}
              fill={`var(--color-${key})`}
              // in a stack only the outer end of the last bar is rounded
              radius={
                !stacked
                  ? radius
                  : !last
                    ? 0
                    : horizontal
                      ? [0, radius, radius, 0]
                      : [radius, radius, 0, 0]
              }
            >
              {showLabels && (!stacked || last) ? (
                <LabelList
                  dataKey={key}
                  position={horizontal ? "right" : "top"}
                  offset={errorKey ? 14 : 8}
                  className="fill-foreground"
                  fontSize={12}
                  formatter={
                    valueFormatter
                      ? (value: unknown) => valueFormatter(Number(value))
                      : undefined
                  }
                />
              ) : null}
              {errorKey ? (
                <ErrorBar
                  dataKey={errorKey}
                  direction={horizontal ? "x" : "y"}
                  width={6}
                  strokeWidth={1.5}
                  stroke="var(--foreground)"
                />
              ) : null}
            </Bar>
          )
        })}
      </RechartsBarChart>
    </ChartContainer>
  )
}
