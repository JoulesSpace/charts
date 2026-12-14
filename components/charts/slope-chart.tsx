"use client"

import * as React from "react"

import type { ChartConfig } from "@/components/ui/chart"
import { ChartFrame, ChartLegendList, cleanRows, hasValues, selectOpacity, shorten, type ChartFrameProps, type ChartSelectProps } from "@/components/charts/chart-frame"
import { SvgAnnotationLayer, useChartExplanation, type ChartAnnotationProps } from "@/components/charts/chart-annotations"
import { useChartIssues, useChartMessages } from "@/components/charts/chart-messages"
import { containerProps, contextColor, styleFormatter, useChartStyle, type ChartStyleProps } from "@/components/charts/chart-style"
import { chartColor, chartKeyLabel, formatNumber, plainText, SvgChartBox, SvgTooltip, textWidth, useChartSize, useMarkFocus } from "@/components/charts/chart-svg"
import { slopeContract } from "@/lib/core/contracts/slope"

type Key<TData> = Extract<keyof TData, string>

export type SlopeChartProps<TData extends object> = {
  /** One object per item, with a value for the start and one for the end. */
  data: TData[]
  /** Label of the two points (and color per item for `colorBy="item"`). */
  config: ChartConfig
  /** The key of the item field: one line per item. */
  index: Key<TData>
  /** The two keys to compare, start first. Defaults to the first two keys of `config`. */
  series?: Key<TData>[]
  /** "direction": rises and falls in two colours. "item": every item its own colour. "none": all alike. */
  colorBy?: "direction" | "item" | "none"
  /** Write the item and its value at both ends. */
  showLabels?: boolean
  /** A dot at both ends of every line. */
  showDots?: boolean
  /** Width of the lines in pixels. Defaults to the style preset's. */
  strokeWidth?: number
  /** Formats values in labels and in the tooltip. */
  valueFormatter?: (value: number) => string
  /** Formats the item names. */
  indexFormatter?: (value: string) => string
  className?: string
} & ChartFrameProps &
  ChartSelectProps &
  ChartStyleProps &
  /**
   * `highlight`: items to stand out, every other line turns grey; with one item the explanation leads with it.
   * `annotations`: points on an item (`x` the item, `series` the start key for its left end, else its right end),
   * value lines and zones (`axis: "value"`). `insights`: "change" (the item that moved most, default), "max", "min".
   */
  ChartAnnotationProps

const RISE = "var(--chart-1)"
const FALL = "var(--chart-2)"
const FLAT = "var(--muted-foreground)"

/** Moves label positions apart to at least `gap`, inside `[top, bottom]`, keeping their order. */
export function spreadLabels(wanted: readonly number[], gap: number, top: number, bottom: number): number[] {
  const order = wanted.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y || a.i - b.i)
  const placed = order.map((item) => item.y)
  for (let k = 0; k < placed.length; k++) placed[k] = Math.max(placed[k], k ? placed[k - 1] + gap : top)
  // pushed past the bottom: move up from the end
  for (let k = placed.length - 1; k >= 0; k--) placed[k] = Math.min(placed[k], k === placed.length - 1 ? bottom : placed[k + 1] - gap)
  const out = new Array<number>(wanted.length)
  order.forEach((item, k) => (out[item.i] = placed[k]))
  return out
}

type Item = { key: string; name: string; label: string; from: number | null; to: number | null; color: string; grey: boolean }

/**
 * Two points per item joined by a line: then and now, before and after. Rises and falls are coloured apart, crossing
 * lines show rank swaps; labels at both ends are spread so they never overlap. Plain SVG, sized to its box.
 */
export function SlopeChart<TData extends object>({
  data,
  config,
  index,
  series = Object.keys(config).slice(0, 2) as Key<TData>[],
  colorBy = "direction",
  highlight,
  annotations,
  insights,
  showLabels = true,
  showDots: ownDots,
  strokeWidth: ownStroke,
  valueFormatter: ownFormatter,
  indexFormatter,
  className,
  preset,
  tone,
  onSelect,
  selected,
  ...frame
}: SlopeChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const de = useChartMessages().locale === "de"
  const valueFormatter = ownFormatter ?? styleFormatter(style)
  const strokeWidth = ownStroke ?? style.strokeWidth
  const showDots = ownDots ?? true
  const container = containerProps(style)
  const fontSize = style.fontSize
  const [startKey, endKey] = series
  const rows = React.useMemo(() => cleanRows(data, series), [data, series])
  const [boxRef, size] = useChartSize<HTMLDivElement>()
  const focus = useMarkFocus(rows.length)

  const explained = useChartExplanation("slope", rows, { config, index, series, focus: highlight }, { format: valueFormatter, formatIndex: indexFormatter, annotations, insights })
  const issues = useChartIssues(slopeContract, { data, config, index, series, colorBy })

  const numberOf = (row: object, key: string | undefined) => {
    const value = key ? (row as Record<string, unknown>)[key] : undefined
    return typeof value === "number" && Number.isFinite(value) ? value : null
  }
  const highlighted = new Set((highlight === undefined ? [] : typeof highlight === "string" ? [highlight] : highlight).map(String))
  const items: Item[] = rows.map((row, position) => {
    const name = String((row as Record<string, unknown>)[index] ?? "")
    const from = numberOf(row, startKey)
    const to = numberOf(row, endKey)
    const grey = highlighted.size > 0 && !highlighted.has(name)
    const own =
      colorBy === "item" ? chartColor(config, name, position) : colorBy === "none" ? "var(--chart-1)" : from === null || to === null || from === to ? FLAT : to > from ? RISE : FALL
    return { key: `${name}-${position}`, name, label: indexFormatter ? indexFormatter(name) : plainText(chartKeyLabel(config, name), name), from, to, color: grey ? contextColor : own, grey }
  })

  const width = size.width || 480
  const height = Math.max(220, Math.min(width * 0.62, 440), items.length * (fontSize + 5) + 56)
  const values = items.flatMap((item) => [item.from, item.to]).filter((value): value is number => value !== null)
  const low = values.length ? Math.min(...values) : 0
  const high = values.length ? Math.max(...values) : 1
  const span = high - low || Math.abs(high) || 1
  const top = fontSize * 2 + 12
  const bottom = height - fontSize
  const scale = (value: number) => bottom - ((value - (low - span * 0.04)) / (span * 1.08)) * (bottom - top)

  // names at both ends where there is room; on a narrow screen only on the right
  const names = showLabels && width >= 520
  const nameMax = width >= 720 ? 22 : 16
  const valueText = (value: number | null) => (value === null ? "" : formatNumber(value, valueFormatter))
  const leftText = (item: Item) => (names ? `${shorten(item.label, nameMax)}  ${valueText(item.from)}` : valueText(item.from))
  const rightText = (item: Item) => (showLabels ? `${valueText(item.to)}  ${shorten(item.label, nameMax)}` : valueText(item.to))
  const leftWidth = showLabels ? Math.max(24, ...items.map((item) => textWidth(leftText(item), fontSize))) + 12 : 16
  const rightWidth = showLabels ? Math.max(24, ...items.map((item) => textWidth(rightText(item), fontSize))) + 12 : 16
  const x0 = Math.min(leftWidth, width * 0.4)
  const x1 = Math.max(x0 + 60, width - Math.min(rightWidth, width * 0.45))
  const gap = fontSize + 3
  const leftY = spreadLabels(items.map((item) => (item.from === null ? top : scale(item.from))), gap, top, bottom)
  const rightY = spreadLabels(items.map((item) => (item.to === null ? top : scale(item.to))), gap, top, bottom)

  const startLabel = plainText(chartKeyLabel(config, startKey ?? ""), startKey ?? "")
  const endLabel = plainText(chartKeyLabel(config, endKey ?? ""), endKey ?? "")
  const title = typeof frame.title === "string" ? frame.title : undefined
  const label = title ?? (de ? `Steigungsdiagramm: ${startLabel} bis ${endLabel}` : `Slope chart: ${startLabel} to ${endLabel}`)
  const change = (item: Item) => {
    if (item.from === null || item.to === null) return ""
    const diff = item.to - item.from
    const sign = diff > 0 ? "+" : diff < 0 ? "−" : "±"
    return `${sign}${formatNumber(Math.abs(diff), valueFormatter)}`
  }
  const describe = (item: Item) => `${item.label}: ${startLabel} ${valueText(item.from) || (de ? "kein Wert" : "no value")}, ${endLabel} ${valueText(item.to) || (de ? "kein Wert" : "no value")} (${change(item) || (de ? "keine Änderung" : "no change")})`
  const active = focus.active !== null ? items[focus.active] : undefined

  const muted = Boolean(selected?.length)
  const opacity = (item: Item, position: number) => {
    if (focus.active !== null) return position === focus.active ? 1 : 0.25
    return muted ? selectOpacity(selected, item.name) : 1
  }
  // grey lines first, so the highlighted ones are drawn on top
  const order = items.map((item, position) => ({ item, position })).sort((a, b) => Number(b.item.grey) - Number(a.item.grey))

  const legend =
    colorBy === "direction" && !highlighted.size
      ? [
          { value: "rise", dataKey: "__rise", color: RISE },
          { value: "fall", dataKey: "__fall", color: FALL },
        ]
      : []
  const legendConfig: ChartConfig = { __rise: { label: de ? "Gestiegen" : "Rose" }, __fall: { label: de ? "Gefallen" : "Fell" } }
  const showLegend = legend.length > 0 && items.some((item) => item.color === RISE) && items.some((item) => item.color === FALL)

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (onSelect && focus.active !== null && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault()
      onSelect(items[focus.active].name)
      return
    }
    focus.onKeyDown(event)
  }

  const tooltip =
    active && focus.active !== null ? (
      <SvgTooltip
        x={(x0 + x1) / 2}
        y={((active.from === null ? top : scale(active.from)) + (active.to === null ? top : scale(active.to))) / 2}
        width={width}
        title={active.label}
        rows={[
          { label: startLabel, value: valueText(active.from) || "-" },
          { label: endLabel, value: valueText(active.to) || "-" },
          { color: active.color, label: "Δ", value: change(active) || "-" },
        ]}
      />
    ) : null

  return (
    <ChartFrame
      issues={issues}
      kind="slope"
      explanation={explained}
      label={label}
      empty={!hasValues(rows, series)}
      legend={showLegend}
      // the height below as CSS (cqw is the width), plus the legend row, so the placeholder matches at any width
      skeletonHeight={`calc(max(220px, min(62cqw, 440px), ${items.length * (fontSize + 5) + 56}px) + ${showLegend ? 32 : 0}px)`}
      className={className}
      titleSize={style.titleSize}
      {...frame}
    >
      <div className="grid w-full min-w-0 gap-1" data-chart-preset={container["data-chart-preset"]} data-chart-tone={container["data-chart-tone"]}>
        <SvgChartBox
          config={config}
          boxRef={boxRef}
          size={size}
          height={height}
          label={label}
          description={frame.description ?? (explained.text || items.map(describe).join(". "))}
          announce={active ? describe(active) : undefined}
          className={`${container.tabular} ${className ?? ""}`}
          style={container.style}
          overlay={tooltip}
          surfaceProps={{ onKeyDown, onBlur: focus.onBlur, onPointerLeave: () => focus.setActive(null), style: onSelect ? { cursor: "pointer" } : undefined }}
        >
          <g className="fill-muted-foreground" fontSize={fontSize}>
            {/* centred over the axis, but never cut at the edge of the box */}
            <text x={Math.max(x0, textWidth(shorten(startLabel, 16), fontSize) / 2 + 2)} y={fontSize} textAnchor="middle" fontWeight={500}>
              {shorten(startLabel, 16)}
            </text>
            <text x={Math.min(x1, width - textWidth(shorten(endLabel, 16), fontSize) / 2 - 2)} y={fontSize} textAnchor="middle" fontWeight={500}>
              {shorten(endLabel, 16)}
            </text>
          </g>
          <line x1={x0} x2={x0} y1={top - 6} y2={bottom} stroke="var(--border)" />
          <line x1={x1} x2={x1} y1={top - 6} y2={bottom} stroke="var(--border)" />
          {order.map(({ item, position }) => {
            const y0 = item.from === null ? null : scale(item.from)
            const y1 = item.to === null ? null : scale(item.to)
            return (
              <g
                key={item.key}
                data-slot="slope-line"
                opacity={opacity(item, position)}
                onPointerEnter={() => focus.setActive(position)}
                onClick={onSelect ? () => onSelect(item.name) : undefined}
              >
                {y0 !== null && y1 !== null ? (
                  <>
                    <line x1={x0} x2={x1} y1={y0} y2={y1} stroke="transparent" strokeWidth={14} />
                    <line x1={x0} x2={x1} y1={y0} y2={y1} stroke={item.color} strokeWidth={item.grey ? Math.max(1, strokeWidth - 0.5) : strokeWidth} strokeLinecap="round" />
                  </>
                ) : null}
                {showDots && y0 !== null ? <circle cx={x0} cy={y0} r={strokeWidth + 2} fill={item.color} /> : null}
                {showDots && y1 !== null ? <circle cx={x1} cy={y1} r={strokeWidth + 2} fill={item.color} /> : null}
                {y0 !== null ? (
                  <text x={x0 - 8} y={leftY[position]} dy="0.35em" textAnchor="end" fontSize={fontSize} className={item.grey ? "fill-muted-foreground" : "fill-foreground"}>
                    {leftText(item)}
                  </text>
                ) : null}
                {y1 !== null ? (
                  <text x={x1 + 8} y={rightY[position]} dy="0.35em" fontSize={fontSize} className={item.grey ? "fill-muted-foreground" : "fill-foreground"}>
                    {rightText(item)}
                  </text>
                ) : null}
              </g>
            )
          })}
          <SvgAnnotationLayer
            annotations={annotations}
            insights={explained.insights}
            // between the two axes: the labels at both ends stay clear
            bounds={{ x: x0 + 6, y: top - 6, width: Math.max(0, x1 - x0 - 12), height: bottom - top + 6 }}
            obstacles={items.flatMap((item) => {
              if (item.from === null || item.to === null) return []
              const [y0, y1] = [scale(item.from), scale(item.to)]
              return [0, 0.2, 0.4, 0.6, 0.8, 1].map((step) => ({ x: x0 + (x1 - x0) * step - 4, y: y0 + (y1 - y0) * step - 4, width: 8, height: 8 }))
            })}
            pointAt={(note) => {
              const item = items.find((candidate) => candidate.name === String(note.x))
              if (!item) return undefined
              const start = note.series === startKey
              const value = note.y ?? (start ? item.from : item.to)
              return value === null ? undefined : { x: start ? x0 : x1, y: scale(value) }
            }}
            valueAt={scale}
            valueAxis="y"
            fontSize={fontSize}
            format={valueFormatter}
          />
        </SvgChartBox>
        {showLegend ? <ChartLegendList config={legendConfig} payload={legend} className="text-xs" /> : null}
      </div>
    </ChartFrame>
  )
}
