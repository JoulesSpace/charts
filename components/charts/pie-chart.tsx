"use client"

import * as React from "react"
import { Label, Pie, PieChart as RechartsPieChart } from "recharts"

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
  hasValues,
  useKeyboardTooltip,
  type ChartFrameProps,
} from "@/components/charts/chart-frame"
import { useChartIssues } from "@/components/charts/chart-messages"
import { pieContract } from "@/lib/core/contracts/pie"

type Key<TData> = Extract<keyof TData, string>

export type PieChartProps<TData extends object> = {
  /** One object per slice. */
  data: TData[]
  /** Label and color per slice: the keys are the values of the `nameKey` field. */
  config: ChartConfig
  /** The key of the field that names the slice. */
  nameKey: Key<TData>
  /** The key of the field that holds the size of the slice. */
  valueKey: Key<TData>
  /** Cut out the middle. */
  donut?: boolean
  /** In a donut: write the total in the middle, with this text below it. */
  centerLabel?: string
  /** Write the value next to every slice. */
  showLabels?: boolean
  showLegend?: boolean
  /** Formats values in labels, in the middle and in the tooltip. */
  valueFormatter?: (value: number) => string
  className?: string
} & ChartFrameProps

/** The color of a name: from the config, else one of the five chart tokens by position. */
function colorOf(config: ChartConfig, name: string, position: number) {
  const entry = config[name] as { color?: string; theme?: object } | undefined
  if (entry?.color) return entry.color
  if (entry?.theme) return `var(--color-${name})`
  return `var(--chart-${(position % 5) + 1})`
}

export function PieChart<TData extends object>({
  data,
  config,
  nameKey,
  valueKey,
  donut = false,
  centerLabel,
  showLabels = false,
  showLegend = false,
  valueFormatter = (value) => value.toLocaleString(),
  className,
  ...frame
}: PieChartProps<TData>) {
  // every slice takes the color of its name from the config; names without one get a chart token.
  // A slice needs a size above zero: negative, zero and missing values are left out.
  const slices = React.useMemo(
    () =>
      (Array.isArray(data) ? data : [])
        .map((row, position) => ({
          ...row,
          fill: colorOf(config, String(row[nameKey]), position),
        }))
        .filter((row) => {
          const value = (row as Record<string, unknown>)[valueKey]
          return typeof value === "number" && Number.isFinite(value) && value > 0
        }),
    [data, config, nameKey, valueKey]
  )
  const total = React.useMemo(
    () => slices.reduce((sum, row) => sum + Number(row[valueKey]), 0),
    [slices, valueKey]
  )
  const { keyboard, tooltip } = useKeyboardTooltip(slices.length)
  const label = chartLabel(
    "Pie chart",
    slices.map((row) => config[String(row[nameKey])]?.label ?? String(row[nameKey]))
  )

  const issues = useChartIssues(pieContract, { data, config, nameKey, valueKey })

  return (
    <ChartFrame
      issues={issues}
      kind={donut ? "donut" : "pie"}
      label={label}
      empty={!hasValues(slices, [valueKey])}
      legend={showLegend}
      className={className}
      {...frame}
    >
      <ChartContainer config={config} className={`${chartFocusRing} ${className ?? ""}`} {...keyboard}>
        <RechartsPieChart
          accessibilityLayer
          title={typeof frame.title === "string" ? frame.title : label}
          desc={frame.description}
        >
          <ChartTooltip
            {...tooltip}
            cursor={false}
            content={
              <ChartTooltipContent
                hideLabel
                nameKey={nameKey}
                formatter={(value, name, item) => (
                  <>
                    <span
                      className="size-2.5 shrink-0 rounded-[2px]"
                      style={{ background: item.payload?.fill }}
                    />
                    <span className="text-muted-foreground">
                      {config[String(name)]?.label ?? String(name)}
                    </span>
                    <span className="ml-auto pl-4 font-mono font-medium tabular-nums">
                      {valueFormatter(Number(value))}
                    </span>
                  </>
                )}
              />
            }
          />
          <Pie
            data={slices}
            dataKey={valueKey}
            nameKey={nameKey}
            // one tab stop for the whole chart: the surface, not the pie inside it
            rootTabIndex={-1}
            innerRadius={donut ? "60%" : 0}
            stroke="var(--background)"
            strokeWidth={2}
            label={
              showLabels
                ? ({ value }: { value?: unknown }) => valueFormatter(Number(value))
                : false
            }
            labelLine={false}
          >
            {donut && centerLabel ? (
              <Label
                content={({ viewBox }) => {
                  if (!viewBox || !("cx" in viewBox)) return null
                  const { cx, cy } = viewBox

                  return (
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                      <tspan x={cx} y={(cy ?? 0) - 6} className="fill-foreground text-2xl font-semibold">
                        {valueFormatter(total)}
                      </tspan>
                      <tspan x={cx} y={(cy ?? 0) + 16} className="fill-muted-foreground">
                        {centerLabel}
                      </tspan>
                    </text>
                  )
                }}
              />
            ) : null}
          </Pie>
          {showLegend ? (
            <ChartLegend itemSorter={null} content={<ChartLegendContent nameKey={nameKey} />} />
          ) : null}
        </RechartsPieChart>
      </ChartContainer>
    </ChartFrame>
  )
}
