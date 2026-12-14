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
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  ChartFrame,
  chartFocusRing,
  useChartLabel,
  ChartLegendList,
  hasValues,
  type ChartFrameProps,
} from "@/components/charts/chart-frame"
import { highlightConfig, useChartExplanation, type ChartAnnotationProps } from "@/components/charts/chart-annotations"
import { useChartIssues } from "@/components/charts/chart-messages"
import { radialContract } from "@/lib/core/contracts/radial"
import {
  animationProps,
  containerProps,
  showLegendFor,
  styledConfig,
  styleFormatter,
  useChartStyle,
  type ChartStyleProps,
} from "@/components/charts/chart-style"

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
} & ChartFrameProps &
  ChartStyleProps &
  ChartAnnotationProps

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
  showLegend: ownLegend,
  valueFormatter: ownFormatter,
  className,
  preset,
  tone,
  annotations,
  highlight,
  insights,
  ...frame
}: RadialChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const valueFormatter = ownFormatter ?? styleFormatter(style) ?? ((value: number) => value.toLocaleString())
  const legendPosition = style.legend === "top" ? "top" : "bottom"
  const container = containerProps(style)
  // with a highlight palette the first ring keeps its colour and the others turn grey
  const shown = React.useMemo(
    () => {
      const names = (Array.isArray(data) ? data : []).map((row) => String(row[nameKey]))
      return highlightConfig(styledConfig(config, names, style), highlight, names)
    },
    [config, data, nameKey, style, highlight]
  )
  // every ring takes the color of its name from the config; a ring needs a value of zero or more
  const rings = React.useMemo(
    () =>
      (Array.isArray(data) ? data : [])
        .map((row, position) => ({
          ...row,
          fill: colorOf(shown, String(row[nameKey]), position),
        }))
        .filter((row) => {
          const value = (row as Record<string, unknown>)[valueKey]
          return typeof value === "number" && Number.isFinite(value) && value >= 0
        }),
    [data, shown, nameKey, valueKey]
  )
  const explained = useChartExplanation("radial", Array.isArray(data) ? data : [], { config, nameKey, valueKey, max, focus: highlight }, { format: valueFormatter, annotations })
  const label = useChartLabel(
    "Radial chart",
    rings.map((row) => config[String(row[nameKey])]?.label ?? String(row[nameKey]))
  )
  const hasCenter = centerValue !== undefined || centerLabel !== undefined
  const showLegend = showLegendFor(style, ownLegend, rings.length)

  const issues = useChartIssues(radialContract, { data, config, nameKey, valueKey, max })

  return (
    <ChartFrame
      issues={issues}
      kind="radial"
      label={label}
      empty={!hasValues(rings, [valueKey])}
      legend={showLegend}
      className={className}
      titleSize={style.titleSize}
      explanation={explained}
      {...frame}
    >
      <ChartContainer
        config={shown}
        className={`${chartFocusRing} ${container.tabular} ${className ?? ""}`}
        style={container.style}
        data-chart-preset={container["data-chart-preset"]}
        data-chart-tone={container["data-chart-tone"]}
      >
        <RadialBarChart
          accessibilityLayer
          aria-label={typeof frame.title === "string" ? frame.title : label}
          desc={frame.description}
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
                        {shown[name]?.label ?? name}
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
          <RadialBar
            dataKey={valueKey}
            background={showTrack}
            cornerRadius={style.radius + 2}
            {...animationProps(style)}
          >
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
            <ChartLegend
              itemSorter={null}
              verticalAlign={legendPosition}
              content={<ChartLegendList config={config} nameKey={nameKey} verticalAlign={legendPosition} />}
            />
          ) : null}
        </RadialBarChart>
      </ChartContainer>
    </ChartFrame>
  )
}
