"use client"

import * as React from "react"

import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart as RechartsComposedChart,
  Line,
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
import { composedContract } from "@/lib/core/contracts/composed"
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

export function ComposedChart<TData extends object>({
  data,
  config,
  index,
  series,
  curve = "monotone",
  strokeWidth: ownStrokeWidth,
  showGrid: ownGrid,
  showLegend: ownLegend,
  showIndexAxis = true,
  showValueAxis: ownValueAxis,
  valueFormatter: ownFormatter,
  rightValueFormatter: ownRightFormatter,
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
}: ComposedChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const strokeWidth = ownStrokeWidth ?? style.strokeWidth
  const showGrid = ownGrid ?? style.grid !== "none"
  const showLegend = showLegendFor(style, ownLegend, series.length)
  // two measures in one chart need their scales: the value axes stay unless the chart turns them off
  const showValueAxis = ownValueAxis ?? true
  const valueFormatter = ownFormatter ?? styleFormatter(style)
  const rightValueFormatter = ownRightFormatter ?? valueFormatter
  const legendPosition = style.legend === "top" ? "top" : "bottom"
  const shown = highlightConfig(styledConfig(config, series.map((item) => item.key), style), highlight)
  const container = containerProps(style)
  const keys = React.useMemo(() => series.map((item) => item.key), [series])
  const rows = React.useMemo(() => cleanRows(data, keys), [data, keys])
  const explained = useChartExplanation("composed", rows, { config, index, series, focus: highlight }, { format: valueFormatter, formatIndex: indexFormatter, annotations, insights })
  // zoom draws the rows inside its window; the explanation keeps describing all of them
  const view = useChartZoom(rows, index, { zoom, domain, defaultDomain, onDomainChange }, { series: keys, format: indexFormatter })
  const label = useChartLabel("Composed chart", keys.map((key) => config[key]?.label ?? key))
  const leftKeys = series.filter((item) => item.axis !== "right").map((item) => item.key)
  const hasRightAxis = series.some((item) => item.axis === "right")
  const format = (key: string) =>
    series.find((item) => item.key === key)?.axis === "right"
      ? rightValueFormatter
      : valueFormatter

  const issues = useChartIssues(composedContract, { data, config, index, series, curve, strokeWidth })

  return (
    <ChartFrame
      issues={issues}
      kind="composed"
      label={label}
      empty={!hasValues(rows, keys)}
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
          <RechartsComposedChart
            accessibilityLayer
            aria-label={typeof frame.title === "string" ? frame.title : label}
            desc={frame.description}
            data={view.rows}
            margin={chartMargin(style)}
          >
            {showGrid ? <CartesianGrid {...gridProps(style)} /> : null}
            <XAxis
              dataKey={index}
              hide={!showIndexAxis}
              {...axisProps(style, "index")}
              tickFormatter={indexFormatter ?? ((value: string) => shorten(value, 12))}
            />
            <YAxis
              domain={valueDomain ? [...valueDomain] : undefined}
              yAxisId="left"
              hide={!showValueAxis}
              {...axisProps(style, "value")}
              width={48}
              tickFormatter={valueFormatter}
            />
            {hasRightAxis ? (
              <YAxis
                yAxisId="right"
                orientation="right"
                hide={!showValueAxis}
                {...axisProps(style, "value")}
                width={48}
                tickFormatter={rightValueFormatter}
              />
            ) : null}
            {hasNegatives(rows, leftKeys) ? (
              <ReferenceLine yAxisId="left" y={0} stroke="var(--muted-foreground)" strokeOpacity={0.6} />
            ) : null}
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={indexLabel(config, index, indexFormatter)}
                  formatter={(value, name, item) => (
                    <>
                      <span
                        className="size-2.5 shrink-0 rounded-[2px]"
                        style={{ background: item.color }}
                      />
                      <span className="text-muted-foreground">
                        {shown[String(name)]?.label ?? String(name)}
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
            {showLegend ? (
              <ChartLegend
                itemSorter={null}
                verticalAlign={legendPosition}
                content={<ChartLegendList config={config} verticalAlign={legendPosition} />}
              />
            ) : null}
            {series.map(({ key, type, axis = "left", stack }) => {
              const color = `var(--color-${key})`

              if (type === "bar") {
                return (
                  <Bar key={key} dataKey={key} yAxisId={axis} stackId={stack} fill={color} radius={stack ? 0 : style.radius} {...animationProps(style)} {...view.animation} />
                )
              }
              if (type === "area") {
                return (
                  <Area key={key} dataKey={key} yAxisId={axis} stackId={stack} type={curve} stroke={color} strokeWidth={strokeWidth} fill={color} fillOpacity={style.areaOpacity ?? 0.3} {...animationProps(style)} {...view.animation} />
                )
              }
              return (
                <Line key={key} dataKey={key} yAxisId={axis} type={curve} stroke={color} strokeWidth={strokeWidth} dot={rows.length === 1 || style.dots ? { r: strokeWidth + 1, fill: color } : false} {...animationProps(style)} {...view.animation} />
              )
            })}
            <CartesianAnnotationLayer
              annotations={annotations}
              insights={explained.insights}
              data={view.rows}
              index={index}
              series={keys}
              stacked={series.filter((item) => item.stack).map((item) => item.key)}
              stack={series.some((item) => item.stack) ? "stacked" : "none"}
              valueAxisId="left"
              axisOf={(key) => series.find((item) => item.key === key)?.axis ?? "left"}
              fontSize={style.fontSize}
              format={valueFormatter}
            />
          </RechartsComposedChart>
        </ChartContainer>
      </ChartZoomArea>
    </ChartFrame>
  )
}
