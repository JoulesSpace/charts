"use client"

import * as React from "react"

import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  ErrorBar,
  LabelList,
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
  ChartActiveRow,
  ChartFrame,
  chartFocusRing,
  useChartLabel,
  ChartLegendList,
  cleanRows,
  hasNegatives,
  hasValues,
  selectOpacity,
  shorten,
  useChartSelect,
  type ChartFrameProps,
  type ChartSelectProps,
} from "@/components/charts/chart-frame"
import {
  CartesianAnnotationLayer,
  highlightConfig,
  useChartExplanation,
  type ChartAnnotationProps,
} from "@/components/charts/chart-annotations"
import { useChartIssues } from "@/components/charts/chart-messages"
import { ChartZoomArea, useChartZoom, type ChartZoomProps } from "@/components/charts/chart-zoom"
import { barContract } from "@/lib/core/contracts/bar"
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
  /** Corner radius of the bars. Defaults to the style preset's. */
  radius?: number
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
  ChartSelectProps &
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

export function BarChart<TData extends object>({
  data,
  config,
  index,
  series = Object.keys(config) as Key<TData>[],
  orientation = "vertical",
  stacked = false,
  showLabels: ownLabels,
  errors,
  radius: ownRadius,
  showGrid: ownGrid,
  showLegend: ownLegend,
  showIndexAxis = true,
  showValueAxis: ownValueAxis,
  valueFormatter: ownFormatter,
  indexFormatter,
  className,
  preset,
  tone,
  onSelect,
  selected,
  annotations,
  highlight,
  insights,
  zoom,
  domain,
  defaultDomain,
  onDomainChange,
  valueDomain,
  ...frame
}: BarChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  // a preset's value labels only where they fit (few bars); where they do not, the value axis takes over
  const labelsFit = (Array.isArray(data) ? data.length : 0) * (stacked ? 1 : series.length) <= 8
  const showLabels = ownLabels ?? (style.valueLabels === true && labelsFit)
  const radius = ownRadius ?? style.radius
  const showGrid = ownGrid ?? style.grid !== "none"
  const showLegend = showLegendFor(style, ownLegend, series.length)
  const showValueAxis = ownValueAxis ?? (style.valueAxis || (style.valueLabels === true && !showLabels))
  const valueFormatter = ownFormatter ?? styleFormatter(style)
  const legendPosition = style.legend === "top" ? "top" : "bottom"
  const shown = highlightConfig(styledConfig(config, series, style), highlight)
  const container = containerProps(style)
  const horizontal = orientation === "horizontal"
  const rows = React.useMemo(() => cleanRows(data, series), [data, series])
  const explained = useChartExplanation("bar", rows, { config, index, series, stacked, focus: highlight }, { format: valueFormatter, formatIndex: indexFormatter, annotations, insights })
  // zoom draws the rows inside its window; the explanation keeps describing all of them
  const view = useChartZoom(rows, index, { zoom: horizontal ? undefined : zoom, domain, defaultDomain, onDomainChange }, { series, format: indexFormatter })
  const label = useChartLabel("Bar chart", series.map((key) => config[key]?.label ?? key))
  // long category names are cut; horizontal bars give them as much room as the longest needs, up to a limit
  const formatIndex = indexFormatter ?? ((value: string) => shorten(value, horizontal ? 16 : 12))
  const indexWidth = Math.min(
    140,
    Math.max(40, ...rows.map((row) => String(formatIndex(String(row[index] ?? ""))).length * 7 + 8))
  )

  const indexAxis = {
    dataKey: index,
    type: "category" as const,
    hide: !showIndexAxis,
    ...axisProps(style, "index"),
    tickFormatter: formatIndex,
  }
  const valueAxis = {
    type: "number" as const,
    ...(valueDomain ? { domain: [...valueDomain] } : {}),
    hide: !showValueAxis,
    ...axisProps(style, "value"),
    tickFormatter: valueFormatter,
  }

  const select = useChartSelect(onSelect, index)
  const muted = Boolean(selected?.length)

  const issues = useChartIssues(barContract, { data, config, index, series, errors, orientation, radius })

  return (
    <ChartFrame
      issues={issues}
      kind={horizontal ? "bar-horizontal" : "bar"}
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
          onKeyDown={select.active ? select.onKeyDown : undefined}
        >
          <RechartsBarChart
            accessibilityLayer
            aria-label={typeof frame.title === "string" ? frame.title : label}
            desc={frame.description}
            data={view.rows}
            // Recharts names the layout after the direction of the index axis
            layout={horizontal ? "vertical" : "horizontal"}
            margin={chartMargin(style, {
              top: showLabels && !horizontal ? 20 : 0,
              right: showLabels && horizontal ? 40 : 0,
            })}
            // a click anywhere in a category's band selects it: a big target, also for a thumb
            onClick={onSelect ? (state) => state?.activeLabel != null && onSelect(String(state.activeLabel)) : undefined}
            style={onSelect ? { cursor: "pointer" } : undefined}
          >
            {select.active ? <ChartActiveRow rowRef={select.rowRef} /> : null}
            {showGrid ? (
              <CartesianGrid {...gridProps(style, horizontal ? "x" : "y")} />
            ) : null}
            {horizontal ? (
              <>
                <XAxis {...valueAxis} />
                <YAxis {...indexAxis} width={indexWidth} />
              </>
            ) : (
              <>
                <XAxis {...indexAxis} />
                <YAxis {...valueAxis} width={48} />
              </>
            )}
            {hasNegatives(rows, series) ? (
              // the zero line, so bars below zero read as negative
              horizontal ? (
                <ReferenceLine x={0} stroke="var(--muted-foreground)" strokeOpacity={0.6} />
              ) : (
                <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeOpacity={0.6} />
              )
            ) : null}
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={indexLabel(config, index, indexFormatter)}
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
            {series.map((key, position) => {
              const last = position === series.length - 1
              const errorKey = stacked ? undefined : errors?.[key]

              return (
                <Bar
                  key={key}
                  dataKey={key}
                  stackId={stacked ? "stack" : undefined}
                  fill={`var(--color-${key})`}
                  {...animationProps(style)} {...view.animation}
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
                  {muted
                    ? view.rows.map((row, position) => (
                        <Cell key={position} fillOpacity={selectOpacity(selected, row[index])} />
                      ))
                    : null}
                  {showLabels && (!stacked || last) ? (
                    <LabelList
                      dataKey={key}
                      position={horizontal ? "right" : "top"}
                      offset={errorKey ? 14 : 8}
                      className="fill-foreground"
                      fontSize={style.fontSize}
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
                      {...errorBarProps(style, "var(--foreground)")}
                    />
                  ) : null}
                </Bar>
              )
            })}
            <CartesianAnnotationLayer
              annotations={annotations}
              insights={explained.insights}
              data={view.rows}
              index={index}
              series={series}
              indexAxis={horizontal ? "y" : "x"}
              stack={stacked ? "stacked" : "none"}
              bars
              fontSize={style.fontSize}
              format={valueFormatter}
            />
          </RechartsBarChart>
        </ChartContainer>
      </ChartZoomArea>
    </ChartFrame>
  )
}
