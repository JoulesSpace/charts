"use client"

import * as React from "react"

import {
  Area,
  CartesianGrid,
  ComposedChart,
  ErrorBar,
  LabelList,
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

export type LineChartProps<TData extends object> = {
  /** One object per position on the index axis. */
  data: TData[]
  /** Label and color per series key. */
  config: ChartConfig
  /** The key of the category or time field. */
  index: Key<TData>
  /** The keys to draw. Defaults to every key of `config`. */
  series?: Key<TData>[]
  curve?: "linear" | "monotone" | "natural" | "step"
  showDots?: boolean
  /** Width of the lines in pixels. */
  strokeWidth?: number
  /** Write the value above every point. */
  showLabels?: boolean
  /**
   * Uncertainty: for a series key, the key of the field that holds its error. The field is a number
   * (plus and minus the same amount) or a `[below, above]` pair.
   */
  errors?: Partial<Record<Key<TData>, Key<TData>>>
  /** Draw the errors as whiskers on every point or as a shaded band around the line. */
  errorStyle?: "bars" | "band"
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

/** The lower and upper edge of the error band at one position. */
function band(row: object, key: string, errorKey: string) {
  const fields = row as Record<string, unknown>
  const value = Number(fields[key])
  const error = fields[errorKey]
  const [below, above] = Array.isArray(error)
    ? [Number(error[0]), Number(error[1])]
    : [Number(error), Number(error)]

  return [value - below, value + above]
}

export function LineChart<TData extends object>({
  data,
  config,
  index,
  series = Object.keys(config) as Key<TData>[],
  curve = "monotone",
  showDots = false,
  strokeWidth = 2,
  showLabels = false,
  errors,
  errorStyle = "bars",
  showGrid = true,
  showLegend = false,
  showIndexAxis = true,
  showValueAxis = false,
  valueFormatter,
  indexFormatter,
  className,
}: LineChartProps<TData>) {
  return (
    <ChartContainer config={config} className={className}>
      {/* a composed chart, so the error band can sit behind the lines as an area */}
      <ComposedChart
        accessibilityLayer
        data={data}
        margin={{ top: showLabels ? 20 : 8, right: 12, left: 12 }}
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
          hide={!showValueAxis}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          width={48}
          tickFormatter={valueFormatter}
        />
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
        {errorStyle === "band"
          ? series.map((key) => {
              const errorKey = errors?.[key]
              if (!errorKey) return null

              return (
                <Area
                  key={`${key}-band`}
                  dataKey={(row: TData) => band(row, key, errorKey)}
                  type={curve}
                  stroke="none"
                  fill={`var(--color-${key})`}
                  fillOpacity={0.2}
                  activeDot={false}
                  legendType="none"
                  tooltipType="none"
                />
              )
            })
          : null}
        {series.map((key) => {
          const errorKey = errors?.[key]

          return (
            <Line
              key={key}
              dataKey={key}
              type={curve}
              stroke={`var(--color-${key})`}
              strokeWidth={strokeWidth}
              dot={showDots ? { r: 3, fill: `var(--color-${key})` } : false}
            >
              {showLabels ? (
                <LabelList
                  dataKey={key}
                  position="top"
                  offset={10}
                  className="fill-foreground"
                  fontSize={12}
                  formatter={
                    valueFormatter
                      ? (value: unknown) => valueFormatter(Number(value))
                      : undefined
                  }
                />
              ) : null}
              {errorKey && errorStyle === "bars" ? (
                <ErrorBar
                  dataKey={errorKey}
                  direction="y"
                  width={6}
                  strokeWidth={1.5}
                  stroke={`var(--color-${key})`}
                />
              ) : null}
            </Line>
          )
        })}
      </ComposedChart>
    </ChartContainer>
  )
}
