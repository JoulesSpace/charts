"use client"

import * as React from "react"
import {
  CartesianGrid,
  ErrorBar,
  Scatter,
  ScatterChart as RechartsScatterChart,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts"

import {
  ChartContainer,
  ChartLegend,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  ChartFrame,
  chartFocusRing,
  useChartLabel,
  ChartLegendList,
  useKeyboardTooltip,
  type ChartFrameProps,
} from "@/components/charts/chart-frame"
import {
  CartesianAnnotationLayer,
  highlightConfig,
  useChartExplanation,
  type ChartAnnotationProps,
} from "@/components/charts/chart-annotations"
import { useChartIssues } from "@/components/charts/chart-messages"
import { scatterContract } from "@/lib/core/contracts/scatter"
import {
  animationProps,
  axisProps,
  chartMargin,
  containerProps,
  errorBarProps,
  gridProps,
  showLegendFor,
  styledConfig,
  styleFormatter,
  useChartStyle,
  type ChartStyleProps,
} from "@/components/charts/chart-style"

type Key<TData> = Extract<keyof TData, string>

export type ScatterChartProps<TData extends object> = {
  /** One object per point. */
  data: TData[]
  /**
   * Labels for the `x`, `y` and `size` keys, and label and color per group (the keys are the values
   * of the `group` field). Without `group` the points take the color of the `y` key.
   */
  config: ChartConfig
  /** The key of the number on the horizontal axis. */
  x: Key<TData>
  /** The key of the number on the vertical axis. */
  y: Key<TData>
  /** Bubble chart: the key of the number that sets the size of a point. */
  size?: Key<TData>
  /** The key of the field that splits the points into colored groups. */
  group?: Key<TData>
  /** Error bars: the keys of the fields with the error in x and in y (a number or a `[below, above]` pair). */
  xError?: Key<TData>
  yError?: Key<TData>
  showGrid?: boolean
  showLegend?: boolean
  xFormatter?: (value: number) => string
  yFormatter?: (value: number) => string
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

export function ScatterChart<TData extends object>({
  data,
  config,
  x,
  y,
  size,
  group,
  xError,
  yError,
  showGrid: ownGrid,
  showLegend: ownLegend,
  xFormatter: ownXFormatter,
  yFormatter: ownYFormatter,
  className,
  preset,
  tone,
  annotations,
  highlight,
  insights,
  ...frame
}: ScatterChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const plain = styleFormatter(style) ?? ((value: number) => value.toLocaleString())
  const xFormatter = ownXFormatter ?? plain
  const yFormatter = ownYFormatter ?? plain
  const showGrid = ownGrid ?? style.grid !== "none"
  const container = containerProps(style)
  // a point needs a finite x and y; rows without them are left out
  const points = React.useMemo(
    () =>
      (Array.isArray(data) ? data : []).filter((row) =>
        [x, y].every((key) => {
          const value = row[key]
          return typeof value === "number" && Number.isFinite(value)
        })
      ),
    [data, x, y]
  )
  // one <Scatter> per group; without a group all points form one series named after `y`
  const groups = React.useMemo(() => {
    if (!group) return [{ key: y as string, points }]

    const byKey = new Map<string, TData[]>()
    for (const row of points) {
      const key = String(row[group])
      byKey.set(key, [...(byKey.get(key) ?? []), row])
    }
    return [...byKey].map(([key, points]) => ({ key, points }))
  }, [points, group, y])

  const shown = highlightConfig(styledConfig(config, groups.map((item) => item.key), style), highlight, groups.map((item) => item.key))
  const explained = useChartExplanation("scatter", points, { config, x, y, group, focus: highlight }, { format: yFormatter, annotations, insights })
  const showLegend = showLegendFor(style, ownLegend, groups.length)
  const legendPosition = style.legend === "top" ? "top" : "bottom"
  const label = (key: string) => shown[key]?.label ?? key
  const color = (key: string) =>
    colorOf(shown, key, Math.max(0, groups.findIndex((item) => item.key === key)))

  // arrow keys step through the points of the first group
  const { keyboard, tooltip } = useKeyboardTooltip(groups[0]?.points.length ?? 0)
  const name = useChartLabel(
    "Scatter chart",
    [x, y].map((key) => config[key]?.label ?? key)
  )

  const issues = useChartIssues(scatterContract, { data, config, x, y, size, group, xError, yError })

  return (
    <ChartFrame
      issues={issues}
      kind="scatter"
      label={name}
      empty={points.length === 0}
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
        {...keyboard}
      >
        <RechartsScatterChart
          accessibilityLayer
          aria-label={typeof frame.title === "string" ? frame.title : name}
          desc={frame.description}
          margin={chartMargin(style)}
        >
          {showGrid ? <CartesianGrid {...gridProps(style)} horizontal vertical /> : null}
          <XAxis
            type="number"
            dataKey={x}
            {...axisProps(style, "index")}
            tickFormatter={xFormatter}
            domain={["auto", "auto"]}
          />
          <YAxis
            type="number"
            dataKey={y}
            {...axisProps(style, "value")}
            width={48}
            tickFormatter={yFormatter}
            domain={["auto", "auto"]}
          />
          {size ? <ZAxis type="number" dataKey={size} range={[40, 500]} /> : null}
          <ChartTooltip
            {...tooltip}
            cursor={{ strokeDasharray: "3 3" }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as TData | undefined
              if (!active || !point) return null
              const key = group ? String(point[group]) : (y as string)

              return (
                <div className="grid min-w-32 gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl">
                  <div className="flex items-center gap-1.5 font-medium">
                    <span
                      className="size-2.5 shrink-0 rounded-[2px]"
                      style={{ background: color(key) }}
                    />
                    {label(key)}
                  </div>
                  {(
                    [
                      [x, xFormatter],
                      [y, yFormatter],
                      ...(size ? [[size, (value: number) => value.toLocaleString()] as const] : []),
                    ] as const
                  ).map(([field, format]) => (
                    <div key={field} className="flex justify-between gap-4">
                      <span className="text-muted-foreground">{label(field)}</span>
                      <span className="font-mono font-medium tabular-nums">
                        {format(Number(point[field]))}
                      </span>
                    </div>
                  ))}
                </div>
              )
            }}
          />
          {showLegend ? (
            <ChartLegend
              itemSorter={null}
              verticalAlign={legendPosition}
              content={<ChartLegendList config={config} verticalAlign={legendPosition} />}
            />
          ) : null}
          {groups.map(({ key, points }) => (
            <Scatter
              key={key}
              name={key}
              dataKey={key}
              data={points}
              fill={color(key)}
              fillOpacity={size ? 0.6 : 1}
              {...animationProps(style)}
            >
              {xError ? (
                <ErrorBar dataKey={xError} direction="x" {...errorBarProps(style, color(key))} />
              ) : null}
              {yError ? (
                <ErrorBar dataKey={yError} direction="y" {...errorBarProps(style, color(key))} />
              ) : null}
            </Scatter>
          ))}
          <CartesianAnnotationLayer
            annotations={annotations}
            insights={explained.insights}
            data={points}
            index={x}
            series={[y]}
            scatterY={y}
            fontSize={style.fontSize}
            format={yFormatter}
          />
        </RechartsScatterChart>
      </ChartContainer>
    </ChartFrame>
  )
}
