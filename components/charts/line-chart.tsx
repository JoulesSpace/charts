"use client"

import * as React from "react"

import {
  Area,
  CartesianGrid,
  ComposedChart,
  ErrorBar,
  LabelList,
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
import { lineContract } from "@/lib/core/contracts/line"
import {
  animationProps,
  axisProps,
  chartMargin,
  containerProps,
  errorBarProps,
  gridProps,
  indexLabel,
  showLegendFor,
  styledConfig,
  styleFormatter,
  useChartStyle,
  type ChartStyleProps,
} from "@/components/charts/chart-style"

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
  showDots: ownDots,
  strokeWidth: ownStrokeWidth,
  showLabels = false,
  errors,
  errorStyle = "bars",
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
}: LineChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const showDots = ownDots ?? style.dots
  const strokeWidth = ownStrokeWidth ?? style.strokeWidth
  const showGrid = ownGrid ?? style.grid !== "none"
  const showLegend = showLegendFor(style, ownLegend, series.length)
  // a preset that labels values instead of an axis cannot label every point: the axis stays
  const showValueAxis = ownValueAxis ?? (style.valueAxis || style.valueLabels === true)
  const valueFormatter = ownFormatter ?? styleFormatter(style)
  const legendPosition = style.legend === "top" ? "top" : "bottom"
  const shown = highlightConfig(styledConfig(config, series, style), highlight)
  const container = containerProps(style)
  const rows = React.useMemo(() => cleanRows(data, series), [data, series])
  const explained = useChartExplanation("line", rows, { config, index, series, focus: highlight }, { format: valueFormatter, formatIndex: indexFormatter, annotations, insights })
  // zoom draws the rows inside its window; the explanation keeps describing all of them
  const view = useChartZoom(rows, index, { zoom, domain, defaultDomain, onDomainChange }, { series, format: indexFormatter })
  const label = useChartLabel("Line chart", series.map((key) => config[key]?.label ?? key))
  // a single point, or one between two gaps, draws no line, so the points get dots
  const dots = showDots || rows.length === 1 || hasGaps(rows, series)

  const issues = useChartIssues(lineContract, { data, config, index, series, errors, curve, errorStyle, strokeWidth })

  return (
    <ChartFrame
      issues={issues}
      kind="line"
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
          {/* a composed chart, so the error band can sit behind the lines as an area */}
          <ComposedChart
            accessibilityLayer
            aria-label={typeof frame.title === "string" ? frame.title : label}
            desc={frame.description}
            data={view.rows}
            margin={chartMargin(style, { top: showLabels ? 20 : 0 })}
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
              hide={!showValueAxis}
              {...axisProps(style, "value")}
              width={48}
              tickFormatter={valueFormatter}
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
                      fillOpacity={style.areaOpacity ?? 0.2}
                      {...animationProps(style)} {...view.animation}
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
                  dot={dots ? { r: strokeWidth + 1, fill: `var(--color-${key})` } : false}
                  {...animationProps(style)} {...view.animation}
                >
                  {showLabels ? (
                    <LabelList
                      dataKey={key}
                      position="top"
                      offset={10}
                      className="fill-foreground"
                      fontSize={style.fontSize}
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
                      {...errorBarProps(style, `var(--color-${key})`)}
                    />
                  ) : null}
                </Line>
              )
            })}
            <CartesianAnnotationLayer
              annotations={annotations}
              insights={explained.insights}
              data={view.rows}
              index={index}
              series={series}
              fontSize={style.fontSize}
              format={valueFormatter}
            />
          </ComposedChart>
        </ChartContainer>
      </ChartZoomArea>
    </ChartFrame>
  )
}
