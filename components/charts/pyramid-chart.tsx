"use client"

import * as React from "react"

import { Bar, BarChart as RechartsBarChart, CartesianGrid, Cell, LabelList, ReferenceLine, XAxis, YAxis } from "recharts"

import { ChartContainer, ChartLegend, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import {
  ChartActiveRow,
  ChartFrame,
  chartFocusRing,
  useChartLabel,
  ChartLegendList,
  hasValues,
  selectOpacity,
  shorten,
  useChartSelect,
  type ChartFrameProps,
  type ChartSelectProps,
} from "@/components/charts/chart-frame"
import { CartesianAnnotationLayer, highlightConfig, useChartExplanation, type ChartAnnotationProps } from "@/components/charts/chart-annotations"
import { useChartIssues } from "@/components/charts/chart-messages"
import { useChartSize } from "@/components/charts/chart-svg"
import {
  animationProps,
  axisProps,
  charsThatFit,
  chartMargin,
  containerProps,
  gridProps,
  indexLabel,
  rowsPlotHeight,
  styledConfig,
  styleFormatter,
  useChartStyle,
  type ChartStyleProps,
} from "@/components/charts/chart-style"
import { pyramidContract } from "@/lib/core/contracts/pyramid"

type Key<TData> = Extract<keyof TData, string>

export type PyramidChartProps<TData extends object> = {
  /** One object per band (such as an age group), in their order. */
  data: TData[]
  /** Label and color of the two groups. */
  config: ChartConfig
  /** The key of the band field. */
  index: Key<TData>
  /** The two groups: the first grows to the left, the second to the right. Defaults to the first two keys of `config`. */
  series?: Key<TData>[]
  /** "bottom-up": the first row at the bottom (youngest at the base). "top-down": the first row at the top. */
  order?: "bottom-up" | "top-down"
  /** Show every value as a share of the total of both groups. */
  percent?: boolean
  /** Write the value at the end of every bar. */
  showLabels?: boolean
  showLegend?: boolean
  /** Corner radius of the outer ends. */
  radius?: number
  showGrid?: boolean
  /** The axis with the values. */
  showValueAxis?: boolean
  /** Formats values on the axis, in labels and in the tooltip (always positive: the side tells the group). */
  valueFormatter?: (value: number) => string
  /** Formats the band names. */
  indexFormatter?: (value: string) => string
  className?: string
} & ChartFrameProps &
  ChartSelectProps &
  ChartStyleProps &
  /**
   * `highlight`: one of the two groups, the other turns grey. `annotations`: points on a band (`x` the band,
   * `series` the group, default the first), lines and bands across bands (`axis: "index"`: "Baby boom", "Working
   * age"). `insights`: "max" (the largest band, default).
   */
  ChartAnnotationProps

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value)

/** Round ticks from the middle out, the same on both sides: [-40, -20, 0, 20, 40]. */
export function mirroredTicks(largest: number, perSide = 2) {
  if (!(largest > 0)) return [-1, 0, 1]
  const raw = largest / perSide
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 2, 2.5, 5, 10].find((factor) => factor * power >= raw) ?? 10) * power
  const steps = Math.ceil(largest / step - 1e-9)
  return Array.from({ length: steps * 2 + 1 }, (_, i) => Number(((i - steps) * step).toPrecision(12)))
}

type LabelProps = { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: unknown }

/** A value label just outside the outer end of a bar, whichever way the bar grows. */
function OuterLabel({ formatter, fontSize, ...props }: LabelProps & { formatter: (value: number) => string; fontSize: number }) {
  const [x, y, width, height] = [props.x, props.y, props.width, props.height].map(Number)
  if (!finite(props.value) || ![x, y, width, height].every(Number.isFinite)) return null
  const left = props.value < 0
  const edge = left ? Math.min(x, x + width) - 6 : Math.max(x, x + width) + 6
  return (
    <text x={edge} y={y + height / 2} dy="0.35em" textAnchor={left ? "end" : "start"} fontSize={fontSize} className="fill-foreground">
      {formatter(props.value)}
    </text>
  )
}

/**
 * The rows as the chart draws them: the first group negative (left), the second positive (right), as shares of
 * the grand total with `percent`, reversed for "bottom-up". Values given as negative for the left side (a common
 * trick) are read by their size.
 */
export function pyramidRows<TData extends object>(data: readonly TData[], index: string, [left, right]: readonly string[], options: { percent?: boolean; order?: "bottom-up" | "top-down" } = {}) {
  const rows = Array.isArray(data) ? data : []
  const total = options.percent
    ? rows.reduce((sum, row) => {
        const r = row as Record<string, unknown>
        return sum + (finite(r[left]) ? Math.abs(r[left] as number) : 0) + (finite(r[right]) ? Math.abs(r[right] as number) : 0)
      }, 0)
    : 0
  const scaled = (value: unknown, sign: number) => (finite(value) ? (sign * Math.abs(value)) / (options.percent && total ? total / 100 : 1) : null)
  const out = rows.map((row) => {
    const r = row as Record<string, unknown>
    return { ...r, [index]: r[index], [left]: scaled(r[left], -1), [right]: scaled(r[right], 1) }
  })
  return options.order === "top-down" ? out : out.reverse()
}

/**
 * Two groups back to back over ordered bands: women and men by age, or any two groups over ordered levels. The
 * first group grows left, the second right, on one shared scale.
 */
export function PyramidChart<TData extends object>({
  data,
  config,
  index,
  series = Object.keys(config).slice(0, 2) as Key<TData>[],
  order = "bottom-up",
  percent = false,
  showLabels = false,
  showLegend: ownLegend,
  radius: ownRadius,
  showGrid: ownGrid,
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
  ...frame
}: PyramidChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const [left, right] = series
  const radius = ownRadius ?? Math.min(style.radius, 4)
  const showGrid = ownGrid ?? style.grid !== "none"
  const showLegend = ownLegend ?? style.legend !== "none"
  const showValueAxis = ownValueAxis ?? true
  const base = ownFormatter ?? styleFormatter(style) ?? ((value: number) => (percent ? `${Number(value.toFixed(1))}%` : value.toLocaleString()))
  // the side tells the group, so every value reads positive
  const valueFormatter = (value: number) => base(Math.abs(value))
  const legendPosition = style.legend === "top" ? "top" : "bottom"
  const shown = highlightConfig(styledConfig(config, series, style), highlight, series)
  const container = containerProps(style)
  const rows = React.useMemo(() => pyramidRows(data, index, series, { percent, order }), [data, index, series, percent, order])
  const label = useChartLabel("Population pyramid", series.map((key) => config[key]?.label ?? key))
  const fullIndex = indexFormatter ?? ((value: string) => value)
  // the names take at most a third of a narrow chart
  const [measureRef, size] = useChartSize<HTMLDivElement>()
  const indexWidth = Math.min(120, size.width ? Math.max(48, size.width * 0.34) : 120, Math.max(36, ...rows.map((row) => Math.min(16, String(fullIndex(String(row[index] ?? ""))).length) * 7 + 20)))
  // every band keeps its name: cut to the room there is (the tooltip shows it whole), and the plot grows with the bands
  const formatIndex = (value: string) => shorten(fullIndex(value), Math.min(16, charsThatFit(indexWidth - 12, style.fontSize)))
  const minPlot = rowsPlotHeight(rows.length, style.fontSize) + (ownValueAxis ?? true ? style.fontSize + 16 : 8)
  const select = useChartSelect(onSelect, index)
  const muted = Boolean(selected?.length)

  const explained = useChartExplanation("pyramid", data, { config, index, series, focus: highlight }, { format: valueFormatter, formatIndex: indexFormatter, annotations, insights })
  const issues = useChartIssues(pyramidContract, { data, config, index, series, order, percent, radius })

  // one symmetric domain, so both sides share the scale
  const largest = Math.max(0, ...rows.flatMap((row) => [left, right].map((key) => (key && finite(row[key]) ? Math.abs(row[key] as number) : 0))))
  const ticks = mirroredTicks(largest)

  return (
    <ChartFrame
      issues={issues}
      kind="pyramid"
      explanation={explained}
      label={label}
      empty={!hasValues(rows, series)}
      legend={showLegend}
      skeletonMinHeight={minPlot}
      className={className}
      titleSize={style.titleSize}
      {...frame}
    >
      <div ref={measureRef} className="flex w-full min-w-0 flex-col">
      <ChartContainer
        config={shown}
        className={`${chartFocusRing} ${container.tabular} ${className ?? ""}`}
        style={{ minHeight: minPlot, ...container.style }}
        data-min-plot={minPlot}
        data-chart-preset={container["data-chart-preset"]}
        data-chart-tone={container["data-chart-tone"]}
        onKeyDown={select.active ? select.onKeyDown : undefined}
      >
        <RechartsBarChart
          accessibilityLayer
          aria-label={typeof frame.title === "string" ? frame.title : label}
          desc={frame.description}
          data={rows}
          layout="vertical"
          stackOffset="sign"
          barCategoryGap="12%"
          margin={{ ...chartMargin(style, { right: showLabels ? 40 : 12 }), left: chartMargin(style).left + (showLabels ? 36 : 0) }}
          onClick={onSelect ? (state) => state?.activeLabel != null && onSelect(String(state.activeLabel)) : undefined}
          style={onSelect ? { cursor: "pointer" } : undefined}
        >
          {select.active ? <ChartActiveRow rowRef={select.rowRef} /> : null}
          {showGrid ? <CartesianGrid {...gridProps(style, "x")} /> : null}
          <XAxis
            type="number"
            hide={!showValueAxis}
            domain={[ticks[0], ticks[ticks.length - 1]]}
            ticks={ticks}
            {...axisProps(style, "value")}
            tickFormatter={valueFormatter}
          />
          <YAxis dataKey={index} type="category" width={indexWidth} interval={0} {...axisProps(style, "index")} tickFormatter={formatIndex} />
          <ReferenceLine x={0} stroke="var(--muted-foreground)" strokeOpacity={0.6} />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                labelFormatter={indexLabel(config, index, indexFormatter)}
                formatter={(value, name, item) => (
                  <>
                    <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: item.color }} />
                    <span className="text-muted-foreground">{shown[String(name)]?.label ?? String(name)}</span>
                    <span className="ml-auto pl-4 font-mono font-medium tabular-nums">{valueFormatter(Number(value))}</span>
                  </>
                )}
              />
            }
          />
          {showLegend ? (
            <ChartLegend itemSorter={null} verticalAlign={legendPosition} content={<ChartLegendList config={config} verticalAlign={legendPosition} />} />
          ) : null}
          {[left, right].filter(Boolean).map((key) => (
            <Bar
              key={key}
              dataKey={key}
              stackId="pyramid"
              fill={`var(--color-${key})`}
              {...animationProps(style)}
              // Recharts draws a negative bar mirrored, so the left side rounds the same corners as the right: its outer end
              radius={[0, radius, radius, 0]}
            >
              {muted ? rows.map((row, position) => <Cell key={position} fillOpacity={selectOpacity(selected, row[index])} />) : null}
              {showLabels ? <LabelList dataKey={key} content={<OuterLabel formatter={valueFormatter} fontSize={style.fontSize} />} /> : null}
            </Bar>
          ))}
          <CartesianAnnotationLayer
            annotations={annotations}
            insights={explained.insights}
            data={rows}
            index={index}
            series={[left, right].filter(Boolean)}
            indexAxis="y"
            bars
            fontSize={style.fontSize}
            format={valueFormatter}
          />
        </RechartsBarChart>
      </ChartContainer>
      </div>
    </ChartFrame>
  )
}
