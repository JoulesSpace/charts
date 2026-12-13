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
}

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
}: PieChartProps<TData>) {
  // every slice takes the color of its name from the config; names without one get a chart token
  const slices = React.useMemo(
    () =>
      data.map((row, position) => ({
        ...row,
        fill: colorOf(config, String(row[nameKey]), position),
      })),
    [data, config, nameKey]
  )
  const total = React.useMemo(
    () => data.reduce((sum, row) => sum + Number(row[valueKey]), 0),
    [data, valueKey]
  )

  return (
    <ChartContainer config={config} className={className}>
      <RechartsPieChart>
        <ChartTooltip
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
  )
}
