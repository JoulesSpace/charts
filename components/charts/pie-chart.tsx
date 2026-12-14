"use client"

import * as React from "react"
import { Cell, Label, Pie, PieChart as RechartsPieChart } from "recharts"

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
  hasValues,
  selectOpacity,
  useChartSelect,
  useKeyboardTooltip,
  type ChartFrameProps,
  type ChartSelectProps,
} from "@/components/charts/chart-frame"
import {
  highlightConfig,
  PolarAnnotationLayer,
  useChartExplanation,
  type ChartAnnotationProps,
} from "@/components/charts/chart-annotations"
import { useChartIssues } from "@/components/charts/chart-messages"
import { pieContract } from "@/lib/core/contracts/pie"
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
} & ChartFrameProps &
  ChartSelectProps &
  ChartStyleProps &
  ChartAnnotationProps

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
  showLabels: ownLabels,
  showLegend: ownLegend,
  valueFormatter: ownFormatter,
  className,
  preset,
  tone,
  onSelect,
  selected,
  annotations,
  highlight,
  insights,
  ...frame
}: PieChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  // a preset's value labels only where they fit
  const showLabels = ownLabels ?? (style.valueLabels === true && (Array.isArray(data) ? data.length : 0) <= 6)
  const valueFormatter = ownFormatter ?? styleFormatter(style) ?? ((value: number) => value.toLocaleString())
  const legendPosition = style.legend === "top" ? "top" : "bottom"
  const container = containerProps(style)
  // with a highlight palette the first slice keeps its colour and the others turn grey
  const shown = React.useMemo(
    () => {
      const names = (Array.isArray(data) ? data : []).map((row) => String(row[nameKey]))
      return highlightConfig(styledConfig(config, names, style), highlight, names)
    },
    [config, data, nameKey, style, highlight]
  )
  // every slice takes the color of its name from the config; names without one get a chart token.
  // A slice needs a size above zero: negative, zero and missing values are left out.
  const slices = React.useMemo(
    () =>
      (Array.isArray(data) ? data : [])
        .map((row, position) => ({
          ...row,
          fill: colorOf(shown, String(row[nameKey]), position),
        }))
        .filter((row) => {
          const value = (row as Record<string, unknown>)[valueKey]
          return typeof value === "number" && Number.isFinite(value) && value > 0
        }),
    [data, shown, nameKey, valueKey]
  )
  const total = React.useMemo(
    // rounded to 12 digits: shares such as 27.2 + 20.6 + ... add up to 100, not 99.99999999999999
    () => Number(slices.reduce((sum, row) => sum + Number(row[valueKey]), 0).toPrecision(12)),
    [slices, valueKey]
  )
  const { keyboard, tooltip } = useKeyboardTooltip(slices.length)
  const explained = useChartExplanation("pie", slices, { config, nameKey, valueKey, focus: highlight }, { format: valueFormatter, annotations, insights })
  const showLegend = showLegendFor(style, ownLegend, slices.length)
  const label = useChartLabel(
    "Pie chart",
    slices.map((row) => config[String(row[nameKey])]?.label ?? String(row[nameKey]))
  )

  const select = useChartSelect(onSelect, nameKey)
  const onKeyDown = (event: React.KeyboardEvent) => {
    select.onKeyDown(event)
    if (!event.defaultPrevented) keyboard.onKeyDown(event)
  }

  const issues = useChartIssues(pieContract, { data, config, nameKey, valueKey })

  return (
    <ChartFrame
      issues={issues}
      kind={donut ? "donut" : "pie"}
      label={label}
      empty={!hasValues(slices, [valueKey])}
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
        onKeyDown={onKeyDown}
      >
        <RechartsPieChart
          accessibilityLayer
          aria-label={typeof frame.title === "string" ? frame.title : label}
          desc={frame.description}
        >
          {select.active ? <ChartActiveRow rowRef={select.rowRef} /> : null}
          <ChartTooltip
            {...tooltip}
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
                      {shown[String(name)]?.label ?? String(name)}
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
            // one tab stop for the whole chart: the surface, not the pie inside it
            rootTabIndex={-1}
            innerRadius={donut ? "60%" : 0}
            stroke="var(--background)"
            strokeWidth={2}
            cornerRadius={style.sliceRadius}
            {...animationProps(style)}
            label={
              showLabels
                ? ({ value }: { value?: unknown }) => valueFormatter(Number(value))
                : false
            }
            labelLine={false}
            onClick={
              onSelect
                ? (entry: { payload?: Record<string, unknown>; name?: unknown }) =>
                    onSelect(String(entry.payload?.[nameKey] ?? entry.name))
                : undefined
            }
            style={onSelect ? { cursor: "pointer" } : undefined}
          >
            {selected?.length
              ? slices.map((row, position) => (
                  <Cell key={position} fill={row.fill} fillOpacity={selectOpacity(selected, row[nameKey])} />
                ))
              : null}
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
            <ChartLegend
              itemSorter={null}
              verticalAlign={legendPosition}
              content={<ChartLegendList config={config} nameKey={nameKey} verticalAlign={legendPosition} />}
            />
          ) : null}
          <PolarAnnotationLayer
            annotations={annotations}
            insights={explained.insights}
            data={slices}
            index={nameKey}
            series={[valueKey]}
            shape="pie"
            innerRadius={donut ? 0.6 : 0}
            fontSize={style.fontSize}
          />
        </RechartsPieChart>
      </ChartContainer>
    </ChartFrame>
  )
}
