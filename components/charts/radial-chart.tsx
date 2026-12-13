"use client"

import * as React from "react"
import {
  Label,
  LabelList,
  PolarAngleAxis,
  PolarRadiusAxis,
  RadialBar,
  RadialBarChart,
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

export type RadialChartProps<TData extends object> = {
  /** One object per ring, from the inside out. */
  data: TData[]
  /** Label and color per ring: the keys are the values of the `nameKey` field. */
  config: ChartConfig
  /** The key of the field that names the ring. */
  nameKey: Key<TData>
  /** The key of the field that holds the value of the ring. */
  valueKey: Key<TData>
  /** The value of a full circle. Defaults to the largest value. */
  max?: number
  /** A big text in the middle, for example the main number. */
  centerValue?: string
  /** A small text below `centerValue`. */
  centerLabel?: string
  /** Show the faint full ring behind every bar. */
  showTrack?: boolean
  /** Write the name on every ring. */
  showLabels?: boolean
  showLegend?: boolean
  /** Formats values in the tooltip. */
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

export function RadialChart<TData extends object>({
  data,
  config,
  nameKey,
  valueKey,
  max,
  centerValue,
  centerLabel,
  showTrack = true,
  showLabels = false,
  showLegend = false,
  valueFormatter = (value) => value.toLocaleString(),
  className,
}: RadialChartProps<TData>) {
  // every ring takes the color of its name from the config
  const rings = React.useMemo(
    () =>
      data.map((row, position) => ({
        ...row,
        fill: colorOf(config, String(row[nameKey]), position),
      })),
    [data, config, nameKey]
  )
  const hasCenter = centerValue !== undefined || centerLabel !== undefined

  return (
    <ChartContainer config={config} className={className}>
      <RadialBarChart
        data={rings}
        innerRadius={hasCenter ? "45%" : "25%"}
        outerRadius="100%"
        startAngle={90}
        endAngle={-270}
      >
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              hideLabel
              nameKey={nameKey}
              formatter={(value, _name, item) => {
                const name = String(item.payload?.[nameKey])

                return (
                  <>
                    <span
                      className="size-2.5 shrink-0 rounded-[2px]"
                      style={{ background: item.payload?.fill }}
                    />
                    <span className="text-muted-foreground">
                      {config[name]?.label ?? name}
                    </span>
                    <span className="ml-auto pl-4 font-mono font-medium tabular-nums">
                      {valueFormatter(Number(value))}
                    </span>
                  </>
                )
              }}
            />
          }
        />
        {max !== undefined ? (
          <PolarAngleAxis type="number" domain={[0, max]} tick={false} />
        ) : null}
        <RadialBar dataKey={valueKey} background={showTrack} cornerRadius={8}>
          {showLabels ? (
            <LabelList
              dataKey={nameKey}
              position="insideStart"
              className="fill-white capitalize mix-blend-luminosity"
              fontSize={11}
            />
          ) : null}
        </RadialBar>
        {hasCenter ? (
          <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
            <Label
              content={({ viewBox }) => {
                if (!viewBox || !("cx" in viewBox)) return null
                const { cx, cy } = viewBox

                return (
                  <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                    <tspan x={cx} y={(cy ?? 0) - 6} className="fill-foreground text-2xl font-semibold">
                      {centerValue}
                    </tspan>
                    <tspan x={cx} y={(cy ?? 0) + 16} className="fill-muted-foreground">
                      {centerLabel}
                    </tspan>
                  </text>
                )
              }}
            />
          </PolarRadiusAxis>
        ) : null}
        {showLegend ? (
          <ChartLegend itemSorter={null} content={<ChartLegendContent nameKey={nameKey} />} />
        ) : null}
      </RadialBarChart>
    </ChartContainer>
  )
}
