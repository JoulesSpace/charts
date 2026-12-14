"use client"

import * as React from "react"

import type { ChartConfig } from "@/components/ui/chart"
import { ChartFrame, ChartLegendList, cleanRows, hasValues, selectOpacity, shorten, type ChartFrameProps, type ChartSelectProps } from "@/components/charts/chart-frame"
import { SvgAnnotationLayer, useChartExplanation, type ChartAnnotationProps } from "@/components/charts/chart-annotations"
import { useChartIssues, useChartMessages } from "@/components/charts/chart-messages"
import { charsThatFit, containerProps, contextColor, styledConfig, styleFormatter, useChartStyle, type ChartStyleProps } from "@/components/charts/chart-style"
import { chartColor, chartKeyLabel, formatNumber, niceTicks, plainText, SvgChartBox, SvgTooltip, textWidth, useChartSize, useMarkFocus } from "@/components/charts/chart-svg"
import { dumbbellContract } from "@/lib/core/contracts/dumbbell"

type Key<TData> = Extract<keyof TData, string>

export type DumbbellChartProps<TData extends object> = {
  /** One object per category, with two values. */
  data: TData[]
  /** Label and color of the two values. */
  config: ChartConfig
  /** The key of the category field: one row per category. */
  index: Key<TData>
  /** The two keys to compare, first dot first. Defaults to the first two keys of `config`. */
  series?: Key<TData>[]
  /** Keep the order of the rows, or sort by the gap, the first or the second value (largest first). */
  sort?: "none" | "gap" | "start" | "end"
  /** Point from the first to the second value, for a change. */
  arrow?: boolean
  /** Radius of the dots in pixels. */
  dotSize?: number
  /** Write both values next to their dots. */
  showLabels?: boolean
  showLegend?: boolean
  showGrid?: boolean
  /** The axis with the values, below the rows. */
  showValueAxis?: boolean
  /** Formats values on the axis, in labels and in the tooltip. */
  valueFormatter?: (value: number) => string
  /** Formats the category names. */
  indexFormatter?: (value: string) => string
  className?: string
} & ChartFrameProps &
  ChartSelectProps &
  ChartStyleProps &
  /**
   * `highlight`: rows (categories) to stand out, every other row turns grey; with one row the explanation leads with
   * it. `annotations`: points on a row (`x` the category, `series` the first key for its first dot, else the second),
   * value lines and zones (`axis: "value"`), lines and bands across rows (`axis: "index"`). `insights`: "change"
   * (the widest gap, default), "max", "min".
   */
  ChartAnnotationProps

type Row = { key: string; name: string; label: string; from: number | null; to: number | null; grey: boolean }

/** The rows in the order of `sort`; rows without both values go last. */
export function sortDumbbells<T extends { from: number | null; to: number | null }>(rows: readonly T[], sort: DumbbellChartProps<object>["sort"]): T[] {
  if (!sort || sort === "none") return [...rows]
  const measure = (row: T) =>
    row.from === null || row.to === null ? -Infinity : sort === "gap" ? Math.abs(row.to - row.from) : sort === "start" ? row.from : row.to
  return rows.map((row, i) => ({ row, i })).sort((a, b) => measure(b.row) - measure(a.row) || a.i - b.i).map(({ row }) => row)
}

/**
 * Two values per category as two dots joined by a line: the gap between groups, or before and after with
 * `arrow`. Takes less room than grouped bars, so it fits many categories. Plain SVG, sized to its box.
 */
export function DumbbellChart<TData extends object>({
  data,
  config,
  index,
  series = Object.keys(config).slice(0, 2) as Key<TData>[],
  sort = "none",
  arrow = false,
  dotSize = 6,
  showLabels = false,
  showLegend: ownLegend,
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
}: DumbbellChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const de = useChartMessages().locale === "de"
  const valueFormatter = ownFormatter ?? styleFormatter(style)
  const showLegend = ownLegend ?? style.legend !== "none"
  const showGrid = ownGrid ?? style.grid !== "none"
  const showValueAxis = ownValueAxis ?? true
  const container = containerProps(style)
  const fontSize = style.fontSize
  const radius = Number.isFinite(dotSize) && dotSize > 0 ? dotSize : 6
  const [startKey, endKey] = series
  const shown = styledConfig(config, series, style)
  const startColor = chartColor(shown, startKey ?? "", 0)
  const endColor = chartColor(shown, endKey ?? "", 1)
  const clean = React.useMemo(() => cleanRows(data, series), [data, series])
  const [boxRef, size] = useChartSize<HTMLDivElement>()
  const focus = useMarkFocus(clean.length)
  const markerId = `${React.useId().replace(/:/g, "")}-arrow`

  const explained = useChartExplanation("dumbbell", clean, { config, index, series, focus: highlight }, { format: valueFormatter, formatIndex: indexFormatter, annotations, insights })
  const highlighted = new Set((highlight === undefined ? [] : typeof highlight === "string" ? [highlight] : highlight).map(String))
  const issues = useChartIssues(dumbbellContract, { data, config, index, series, sort, dotSize })

  const numberOf = (row: object, key: string | undefined) => {
    const value = key ? (row as Record<string, unknown>)[key] : undefined
    return typeof value === "number" && Number.isFinite(value) ? value : null
  }
  const rows: Row[] = sortDumbbells(
    clean.map((row, position) => {
      const name = String((row as Record<string, unknown>)[index] ?? "")
      return {
        key: `${name}-${position}`,
        name,
        label: indexFormatter ? indexFormatter(name) : plainText(chartKeyLabel(config, name), name),
        from: numberOf(row, startKey),
        to: numberOf(row, endKey),
        grey: highlighted.size > 0 && !highlighted.has(name),
      }
    }),
    sort
  )

  const width = size.width || 480
  const rowHeight = Math.max(radius * 2 + 10, fontSize * 2 + 4)
  const axisHeight = showValueAxis ? fontSize + 14 : 4
  const height = rows.length * rowHeight + axisHeight + 4
  const values = rows.flatMap((row) => [row.from, row.to]).filter((value): value is number => value !== null)
  const { ticks, min, max } = niceTicks(values.length ? Math.min(...values) : 0, values.length ? Math.max(...values) : 1, width < 420 ? 3 : 5)
  const labelWidth = Math.min(width * 0.34, Math.max(32, ...rows.map((row) => textWidth(shorten(row.label, 18), fontSize))) + 12)
  // a name longer than its column is cut (the tooltip shows it whole)
  const nameChars = Math.min(18, charsThatFit(labelWidth - 12, fontSize))
  // room for the value labels beside the dots, and for half a tick label at both ends of the axis
  const tickRoom = showValueAxis ? Math.max(...ticks.map((tick) => textWidth(formatNumber(tick, valueFormatter), fontSize))) / 2 + 2 : 0
  const pad = Math.max(tickRoom, showLabels ? Math.max(...values.map((value) => textWidth(formatNumber(value, valueFormatter), fontSize)), 16) + 10 : radius + 4)
  const x0 = labelWidth + pad
  const x1 = Math.max(x0 + 40, width - pad)
  const scale = (value: number) => x0 + ((value - min) / (max - min || 1)) * (x1 - x0)
  const plotBottom = rows.length * rowHeight

  const startLabel = plainText(chartKeyLabel(config, startKey ?? ""), startKey ?? "")
  const endLabel = plainText(chartKeyLabel(config, endKey ?? ""), endKey ?? "")
  const title = typeof frame.title === "string" ? frame.title : undefined
  const label = title ?? (de ? `Hanteldiagramm: ${startLabel} und ${endLabel}` : `Dumbbell chart: ${startLabel} and ${endLabel}`)
  const valueText = (value: number | null) => (value === null ? (de ? "kein Wert" : "no value") : formatNumber(value, valueFormatter))
  const gapText = (row: Row) => (row.from === null || row.to === null ? "-" : formatNumber(Math.abs(row.to - row.from), valueFormatter))
  const describe = (row: Row) => `${row.label}: ${startLabel} ${valueText(row.from)}, ${endLabel} ${valueText(row.to)}, ${de ? "Abstand" : "gap"} ${gapText(row)}`
  const active = focus.active !== null ? rows[focus.active] : undefined

  const muted = Boolean(selected?.length)
  const opacity = (row: Row, position: number) => {
    if (focus.active !== null) return position === focus.active ? 1 : 0.35
    return muted ? selectOpacity(selected, row.name) : 1
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (onSelect && focus.active !== null && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault()
      onSelect(rows[focus.active].name)
      return
    }
    focus.onKeyDown(event)
  }

  const tooltip = active && focus.active !== null ? (
    <SvgTooltip
      x={scale(Math.max(active.from ?? min, active.to ?? min))}
      y={focus.active * rowHeight + rowHeight / 2}
      width={width}
      title={active.label}
      rows={[
        { color: startColor, label: startLabel, value: valueText(active.from) },
        { color: endColor, label: endLabel, value: valueText(active.to) },
        { label: de ? "Abstand" : "Gap", value: gapText(active) },
      ]}
    />
  ) : null

  return (
    <ChartFrame
      issues={issues}
      kind="dumbbell"
      explanation={explained}
      label={label}
      empty={!hasValues(clean, series)}
      legend={showLegend}
      // the drawn height plus the legend row below it (28 px and the 4 px gap)
      skeletonHeight={height + (showLegend ? 32 : 0)}
      className={className}
      titleSize={style.titleSize}
      {...frame}
    >
      <div className="grid w-full min-w-0 gap-1" data-chart-preset={container["data-chart-preset"]} data-chart-tone={container["data-chart-tone"]}>
        <SvgChartBox
          config={shown}
          boxRef={boxRef}
          size={size}
          height={height}
          label={label}
          description={frame.description ?? (explained.text || rows.map(describe).join(". "))}
          announce={active ? describe(active) : undefined}
          className={`${container.tabular} ${className ?? ""}`}
          style={container.style}
          overlay={tooltip}
          surfaceProps={{ onKeyDown, onBlur: focus.onBlur, onPointerLeave: () => focus.setActive(null), style: onSelect ? { cursor: "pointer" } : undefined }}
        >
          <defs>
            <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--muted-foreground)" />
            </marker>
          </defs>
          {showGrid
            ? ticks.map((tick) => (
                <line key={tick} x1={scale(tick)} x2={scale(tick)} y1={0} y2={plotBottom} stroke="var(--border)" strokeDasharray={style.gridDashed ? "3 3" : undefined} strokeOpacity={style.gridOpacity} />
              ))
            : null}
          {showValueAxis
            ? ticks.map((tick) => (
                <text key={tick} x={scale(tick)} y={plotBottom + fontSize + 6} textAnchor="middle" fontSize={fontSize} className="fill-muted-foreground">
                  {formatNumber(tick, valueFormatter)}
                </text>
              ))
            : null}
          {rows.map((row, position) => {
            const y = position * rowHeight + rowHeight / 2
            const a = row.from === null ? null : scale(row.from)
            const b = row.to === null ? null : scale(row.to)
            const low = a !== null && b !== null ? Math.min(a, b) : (a ?? b)
            const high = a !== null && b !== null ? Math.max(a, b) : (a ?? b)
            // the arrow ends at the edge of the second dot, not under it; dots too close for the arrowhead get no
            // line at all (the head would stick out behind the first dot, into its label)
            const end = a !== null && b !== null && arrow && Math.abs(b - a) > radius * 2 ? b - Math.sign(b - a) * (radius + 1) : b
            const joined = a !== null && b !== null && Math.abs(b - a) > (arrow ? radius * 2 + 10 : 0)
            // the value labels sit outside the pair, the lower one on the left, the higher one on the right, so they
            // never meet; two values that read the same get one label
            const fromText = row.from === null ? "" : formatNumber(row.from, valueFormatter)
            const toText = row.to === null ? "" : formatNumber(row.to, valueFormatter)
            const oneLabel = a !== null && b !== null && (a === b || fromText === toText)
            return (
              <g
                key={row.key}
                data-slot="dumbbell-row"
                opacity={opacity(row, position)}
                onPointerEnter={() => focus.setActive(position)}
                onClick={onSelect ? () => onSelect(row.name) : undefined}
              >
                <rect x={0} y={position * rowHeight} width={width} height={rowHeight} fill="transparent" />
                <text x={labelWidth - 10} y={y} dy="0.35em" textAnchor="end" fontSize={fontSize} className={highlighted.has(row.name) ? "fill-foreground" : "fill-muted-foreground"} fontWeight={highlighted.has(row.name) ? 500 : undefined}>
                  {shorten(row.label, nameChars)}
                </text>
                {joined && a !== null && end !== null ? (
                  <line x1={a} x2={end} y1={y} y2={y} stroke="var(--muted-foreground)" strokeOpacity={0.6} strokeWidth={Math.max(2, style.strokeWidth)} markerEnd={arrow ? `url(#${markerId})` : undefined} />
                ) : null}
                {a !== null ? <circle cx={a} cy={y} r={radius} fill={row.grey ? contextColor : startColor} stroke="var(--background)" strokeWidth={1.5} /> : null}
                {b !== null ? <circle cx={b} cy={y} r={radius} fill={row.grey ? contextColor : endColor} stroke="var(--background)" strokeWidth={1.5} /> : null}
                {showLabels && low !== null && high !== null ? (
                  <g fontSize={fontSize} className="fill-foreground">
                    {oneLabel ? (
                      <text x={high + radius + 4} y={y} dy="0.35em" textAnchor="start">
                        {toText}
                      </text>
                    ) : (
                      <>
                        {a !== null ? (
                          <text x={a === low && a !== high ? low - radius - 4 : high + radius + 4} y={y} dy="0.35em" textAnchor={a === low && a !== high ? "end" : "start"}>
                            {fromText}
                          </text>
                        ) : null}
                        {b !== null ? (
                          <text x={b === low && b !== high ? low - radius - 4 : high + radius + 4} y={y} dy="0.35em" textAnchor={b === low && b !== high ? "end" : "start"}>
                            {toText}
                          </text>
                        ) : null}
                      </>
                    )}
                  </g>
                ) : null}
              </g>
            )
          })}
          <SvgAnnotationLayer
            annotations={annotations}
            insights={explained.insights}
            bounds={{ x: labelWidth, y: 0, width: Math.max(0, width - labelWidth), height: plotBottom }}
            obstacles={rows.flatMap((row, position) => {
              const y = position * rowHeight + rowHeight / 2
              const ends = [row.from, row.to].filter((value): value is number => value !== null).map(scale)
              if (!ends.length) return []
              const low = Math.min(...ends)
              return [{ x: low - radius, y: y - radius, width: Math.max(...ends) - low + radius * 2, height: radius * 2 }]
            })}
            pointAt={(note) => {
              const position = rows.findIndex((row) => row.name === String(note.x))
              if (position < 0) return undefined
              const value = note.y ?? (note.series === startKey ? rows[position].from : rows[position].to)
              return value === null ? undefined : { x: scale(value), y: position * rowHeight + rowHeight / 2 }
            }}
            valueAt={scale}
            valueAxis="x"
            indexAt={(value) => {
              const position = rows.findIndex((row) => row.name === String(value))
              return position < 0 ? undefined : { start: position * rowHeight, end: (position + 1) * rowHeight }
            }}
            fontSize={fontSize}
            format={valueFormatter}
          />
        </SvgChartBox>
        {showLegend ? (
          <ChartLegendList
            className="text-xs"
            config={shown}
            payload={[
              { value: startKey, dataKey: startKey, color: startColor },
              { value: endKey, dataKey: endKey, color: endColor },
            ]}
          />
        ) : null}
      </div>
    </ChartFrame>
  )
}
