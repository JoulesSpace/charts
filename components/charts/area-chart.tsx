"use client"

import * as React from "react"

import {
  Area,
  AreaChart as RechartsAreaChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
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
  hasGaps,
  hasNegatives,
  hasValues,
  shorten,
  type ChartFrameProps,
} from "@/components/charts/chart-frame"
import {
  CartesianAnnotationLayer,
  highlightConfig,
  useChartExplanation,
  type ChartAnnotationProps,
} from "@/components/charts/chart-annotations"
import { useChartIssues } from "@/components/charts/chart-messages"
import { ChartZoomArea, useChartZoom, type ChartZoomProps } from "@/components/charts/chart-zoom"
import { areaContract } from "@/lib/core/contracts/area"
import {
  animationProps,
  axisProps,
  chartMargin,
  containerProps,
  gridProps,
  indexLabel,
  showLegendFor,
  styledConfig,
  styleFormatter,
  useChartStyle,
  type ChartStyleProps,
} from "@/components/charts/chart-style"

type Key<TData> = Extract<keyof TData, string>

export type AreaChartProps<TData extends object> = {
  /** One object per position on the index axis. */
  data: TData[]
  /** Label and color per series key. */
  config: ChartConfig
  /** The key of the category or time field. */
  index: Key<TData>
  /** The keys to draw. Defaults to every key of `config`. */
  series?: Key<TData>[]
  /** "stacked" puts the areas on top of each other, "percent" also scales every position to 100%. */
  stack?: "none" | "stacked" | "percent"
  curve?: "linear" | "monotone" | "natural" | "step"
  /** Fade the fill out towards the bottom. */
  gradient?: boolean
  showDots?: boolean
  /** Width of the lines in pixels. */
  strokeWidth?: number
  /** Opacity of the fill, from 0 to 1. Not used with `gradient`. */
  fillOpacity?: number
  showGrid?: boolean
  showLegend?: boolean
  /** The axis with the categories. */
  showIndexAxis?: boolean
  /** The axis with the values. */
  showValueAxis?: boolean
  /** Formats values on the value axis, in labels and in the tooltip. */
  valueFormatter?: (value: number) => string
  /** Formats the ticks of the index axis and, when the config has no label for the category, the tooltip title. */
  indexFormatter?: (value: string) => string
  /** Zoom into a long series: a brush below the chart and wheel or pinch on the plot. See `ChartZoomProps`. */
  zoom?: ChartZoomProps["zoom"]
  /** Fix the value axis to `[min, max]`, for example to share one scale across small multiples. */
  valueDomain?: readonly [number, number]
  className?: string
} & ChartFrameProps &
  ChartStyleProps &
  ChartAnnotationProps &
  ChartZoomProps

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

export function AreaChart<TData extends object>({
  data,
  config,
  index,
  series = Object.keys(config) as Key<TData>[],
  stack = "none",
  curve = "monotone",
  gradient: ownGradient,
  showDots: ownDots,
  strokeWidth: ownStrokeWidth,
  fillOpacity: ownFillOpacity,
  showGrid: ownGrid,
  showLegend: ownLegend,
  showIndexAxis = true,
  showValueAxis: ownValueAxis,
  valueFormatter: ownFormatter,
  indexFormatter,
  className,
  preset,
  tone,
  annotations,
  highlight,
  insights,
  zoom,
  domain,
  defaultDomain,
  onDomainChange,
  valueDomain,
  ...frame
}: AreaChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const gradient = ownGradient ?? style.areaFill === "gradient"
  const showDots = ownDots ?? style.dots
  const strokeWidth = ownStrokeWidth ?? style.strokeWidth
  const fillOpacity = ownFillOpacity ?? style.areaOpacity ?? 0.4
  const showGrid = ownGrid ?? style.grid !== "none"
  const showLegend = showLegendFor(style, ownLegend, series.length)
  // a preset that labels values instead of an axis cannot label every point: the axis stays
  const showValueAxis = ownValueAxis ?? (style.valueAxis || style.valueLabels === true)
  const valueFormatter = ownFormatter ?? styleFormatter(style)
  const legendPosition = style.legend === "top" ? "top" : "bottom"
  const shown = highlightConfig(styledConfig(config, series, style), highlight)
  const container = containerProps(style)
  const rows = React.useMemo(() => cleanRows(data, series), [data, series])
  const explained = useChartExplanation("area", rows, { config, index, series, stack, focus: highlight }, { format: valueFormatter, formatIndex: indexFormatter, annotations, insights })
  // zoom draws the rows inside its window; the explanation keeps describing all of them
  const view = useChartZoom(rows, index, { zoom, domain, defaultDomain, onDomainChange }, { series, format: indexFormatter })
  const label = useChartLabel("Area chart", series.map((key) => config[key]?.label ?? key))
  // a single point, or one between two gaps, draws no area, so the points get dots
  const dots = showDots || rows.length === 1 || hasGaps(rows, series)
  // gradients are looked up by id, so the ids must be unique per chart
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const percent = stack === "percent"

  const issues = useChartIssues(areaContract, { data, config, index, series, stack, curve, strokeWidth, fillOpacity })

  return (
    <ChartFrame
      issues={issues}
      kind="area"
      label={label}
      empty={!hasValues(rows, series)}
      legend={showLegend}
      className={className}
      titleSize={style.titleSize}
      explanation={explained}
      skeletonBelow={view.below}
      {...frame}
    >
      <ChartZoomArea state={view}>
        <ChartContainer
          config={shown}
          className={`${chartFocusRing} ${container.tabular} ${className ?? ""}`}
          style={container.style}
          data-chart-preset={container["data-chart-preset"]}
          data-chart-tone={container["data-chart-tone"]}
        >
          <RechartsAreaChart
            accessibilityLayer
            aria-label={typeof frame.title === "string" ? frame.title : label}
            desc={frame.description}
            data={view.rows}
            stackOffset={percent ? "expand" : undefined}
            margin={chartMargin(style)}
          >
            {gradient ? (
              <defs>
                {series.map((key) => (
                  <linearGradient key={key} id={`${id}-${key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={`var(--color-${key})`} stopOpacity={0.8} />
                    <stop offset="95%" stopColor={`var(--color-${key})`} stopOpacity={0.1} />
                  </linearGradient>
                ))}
              </defs>
            ) : null}
            {showGrid ? <CartesianGrid {...gridProps(style)} /> : null}
            <XAxis
              dataKey={index}
              hide={!showIndexAxis}
              {...axisProps(style, "index")}
              tickFormatter={indexFormatter ?? ((value: string) => shorten(value, 12))}
            />
            <YAxis
              domain={valueDomain ? [...valueDomain] : undefined}
              hide={!showValueAxis}
              {...axisProps(style, "value")}
              width={48}
              tickFormatter={
                percent
                  ? (value: number) => `${Math.round(value * 100)}%`
                  : valueFormatter
              }
            />
            {hasNegatives(rows, series) ? (
              <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeOpacity={0.6} />
            ) : null}
            <ChartTooltip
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
            {showLegend ? (
              <ChartLegend
                itemSorter={null}
                verticalAlign={legendPosition}
                content={<ChartLegendList config={config} verticalAlign={legendPosition} />}
              />
            ) : null}
            {series.map((key) => (
              <Area
                key={key}
                dataKey={key}
                type={curve}
                stackId={stack === "none" ? undefined : "stack"}
                stroke={`var(--color-${key})`}
                strokeWidth={strokeWidth}
                fill={gradient ? `url(#${id}-${key})` : `var(--color-${key})`}
                fillOpacity={gradient ? 1 : fillOpacity}
                dot={dots ? { r: strokeWidth + 1, fillOpacity: 1 } : false}
                {...animationProps(style)} {...view.animation}
              />
            ))}
            <CartesianAnnotationLayer
              annotations={annotations}
              insights={explained.insights}
              data={view.rows}
              index={index}
              series={series}
              stack={stack}
              fontSize={style.fontSize}
              format={valueFormatter}
            />
          </RechartsAreaChart>
        </ChartContainer>
      </ChartZoomArea>
    </ChartFrame>
  )
}
