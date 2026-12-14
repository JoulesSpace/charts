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
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  ChartFrame,
  chartFocusRing,
  useChartLabel,
  ChartLegendList,
  cleanRows,
  hasValues,
  shorten,
  type ChartFrameProps,
} from "@/components/charts/chart-frame"
import {
  highlightConfig,
  PolarAnnotationLayer,
  useChartExplanation,
  type ChartAnnotationProps,
} from "@/components/charts/chart-annotations"
import { useChartIssues } from "@/components/charts/chart-messages"
import { radarContract } from "@/lib/core/contracts/radar"
import {
  animationProps,
  containerProps,
  indexLabel,
  showLegendFor,
  styledConfig,
  styleFormatter,
  useChartStyle,
  type ChartStyleProps,
} from "@/components/charts/chart-style"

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
  /** Formats the axis names and, when the config has no label for the axis, the tooltip title. */
  indexFormatter?: (value: string) => string
  className?: string
} & ChartFrameProps &
  ChartStyleProps &
  ChartAnnotationProps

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
  showDots: ownDots,
  strokeWidth: ownStrokeWidth,
  fillOpacity: ownFillOpacity,
  showLegend: ownLegend,
  valueFormatter: ownFormatter,
  indexFormatter,
  className,
  preset,
  tone,
  annotations,
  highlight,
  insights,
  ...frame
}: RadarChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const showDots = ownDots ?? style.dots
  const strokeWidth = ownStrokeWidth ?? style.strokeWidth
  const fillOpacity = ownFillOpacity ?? style.areaOpacity ?? 0.4
  const showLegend = showLegendFor(style, ownLegend, series.length)
  const valueFormatter = ownFormatter ?? styleFormatter(style)
  const legendPosition = style.legend === "top" ? "top" : "bottom"
  const shown = highlightConfig(styledConfig(config, series, style), highlight)
  const container = containerProps(style)
  const rows = React.useMemo(() => cleanRows(data, series), [data, series])
  const explained = useChartExplanation("radar", rows, { config, index, series, focus: highlight }, { format: valueFormatter, formatIndex: indexFormatter, annotations, insights })
  const label = useChartLabel("Radar chart", series.map((key) => config[key]?.label ?? key))

  const issues = useChartIssues(radarContract, { data, config, index, series, grid, strokeWidth, fillOpacity })

  return (
    <ChartFrame
      issues={issues}
      kind="radar"
      label={label}
      empty={!hasValues(rows, series)}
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
        <RechartsRadarChart
          accessibilityLayer
          aria-label={typeof frame.title === "string" ? frame.title : label}
          desc={frame.description}
          data={rows}
          // room at the sides, so the names of the left and right axes are not cut off
          margin={{ top: 8, right: 24, bottom: 8, left: 24 }}
        >
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                labelFormatter={indexLabel(config, index, indexFormatter)}
                indicator="line"
                formatter={
                  valueFormatter ? tooltipRow(shown, valueFormatter) : undefined
                }
              />
            }
          />
          <PolarAngleAxis
            dataKey={index}
            tickFormatter={indexFormatter ?? ((value: string) => shorten(value, 10))}
          />
          {grid === "none" ? null : (
            <PolarGrid
              gridType={grid}
              strokeDasharray={style.gridDashed ? "3 3" : undefined}
              strokeOpacity={style.gridOpacity}
            />
          )}
          {series.map((key) => (
            <Radar
              key={key}
              dataKey={key}
              stroke={`var(--color-${key})`}
              strokeWidth={strokeWidth}
              fill={`var(--color-${key})`}
              fillOpacity={filled ? fillOpacity : 0}
              dot={showDots ? { r: strokeWidth + 1, fillOpacity: 1 } : false}
              {...animationProps(style)}
            />
          ))}
          {showLegend ? (
            <ChartLegend
              itemSorter={null}
              verticalAlign={legendPosition}
              content={<ChartLegendList config={config} verticalAlign={legendPosition} />}
            />
          ) : null}
          <PolarAnnotationLayer
            annotations={annotations}
            insights={explained.insights}
            data={rows}
            index={index}
            series={series}
            shape="radar"
            fontSize={style.fontSize}
          />
        </RechartsRadarChart>
      </ChartContainer>
    </ChartFrame>
  )
}
