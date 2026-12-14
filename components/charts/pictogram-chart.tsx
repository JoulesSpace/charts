"use client"

import * as React from "react"

import type { ChartConfig } from "@/components/ui/chart"
import { ChartFrame, ChartLegendList, cleanRows, hasValues, selectOpacity, shorten, useChartLabel, type ChartFrameProps, type ChartSelectProps } from "@/components/charts/chart-frame"
import { highlightConfig, SvgAnnotationLayer, useChartExplanation, type ChartAnnotationProps } from "@/components/charts/chart-annotations"
import { useChartIssues } from "@/components/charts/chart-messages"
import { charsThatFit, styledConfig, styleFormatter, useChartStyle, containerProps, type ChartStyle, type ChartStyleProps } from "@/components/charts/chart-style"
import { chartColor, chartKeyLabel, formatNumber, plainText, SvgChartBox, SvgTooltip, textWidth, useChartSize, useMarkFocus } from "@/components/charts/chart-svg"
import type { PointAnnotation } from "@/lib/core/annotations"
import { pictogramContract } from "@/lib/core/contracts/pictogram"

type Key<TData> = Extract<keyof TData, string>

export type PictogramIcon = "person" | "circle" | "square"

export type PictogramChartProps<TData extends object> = {
  /** One object per category. */
  data: TData[]
  /** Label, color and optionally an `icon` (any lucide icon) per category: the keys are the values of `nameKey`. */
  config: ChartConfig
  /** The key of the category field. */
  nameKey: Key<TData>
  /** The key of the count field. */
  valueKey: Key<TData>
  /** How much one icon stands for: with `unit={1000000}` a value of 3.5 million draws three and a half icons. */
  unit?: number
  /** The built-in icon. A category's `icon` in `config` replaces it. */
  icon?: PictogramIcon
  /** "rows": one row of icons per category (Isotype). "stack": every category in one block, for "3 in 10". */
  layout?: "rows" | "stack"
  /** Icons per line before they wrap. A narrow chart puts fewer on a line so every icon cell stays at least 16 px. */
  columns?: number
  /** What one icon stands for, in the key below the chart: "1 million people". Defaults to the unit. */
  unitLabel?: string
  /** Write the value at the end of every row. */
  showLabels?: boolean
  /** The key (what one icon stands for) and, when stacked, the categories. */
  showLegend?: boolean
  /** Formats the values in labels and in the tooltip. */
  valueFormatter?: (value: number) => string
  className?: string
} & ChartFrameProps &
  ChartSelectProps &
  ChartStyleProps &
  /**
   * `highlight`: categories to stand out, the others turn grey; with one category the explanation leads with it.
   * `annotations`: points on a category (`x` its name), drawn at its last icon; lines and bands have no place on
   * icons. `insights`: "max" (default), "min".
   */
  Omit<ChartAnnotationProps, "annotations"> & { annotations?: readonly PointAnnotation[] }

/** The built-in icons, drawn in a 24 × 24 box. */
function BuiltInIcon({ icon }: { icon: PictogramIcon }) {
  if (icon === "circle") return <circle cx="12" cy="12" r="10" />
  if (icon === "square") return <rect x="2" y="2" width="20" height="20" rx="3" />
  return (
    <>
      <circle cx="12" cy="4.6" r="3.4" />
      <path d="M7.6 9.6h8.8a2.4 2.4 0 0 1 2.4 2.4v5.4a1 1 0 0 1-1 1h-1.6v4.1a1 1 0 0 1-1 1H7.8a1 1 0 0 1-1-1v-4.1H5.2a1 1 0 0 1-1-1V12a2.4 2.4 0 0 1 2.4-2.4z" />
    </>
  )
}

/** The icon in the key below the chart, one component per built-in icon. */
const keyIcon = (icon: PictogramIcon) =>
  function KeyIcon() {
    return (
      <svg viewBox="0 0 24 24" className="size-3 shrink-0 text-muted-foreground" fill="currentColor" aria-hidden>
        <BuiltInIcon icon={icon} />
      </svg>
    )
  }
const KEY_ICONS: Record<PictogramIcon, React.ComponentType> = { person: keyIcon("person"), circle: keyIcon("circle"), square: keyIcon("square") }

type IconSpot = { x: number; y: number; share: number }
type Category = { key: string; name: string; label: React.ReactNode; value: number; color: string; icons: number; spots: IconSpot[]; y: number; height: number }

const gapOf = (style: ChartStyle) => ({ compact: 0.12, comfortable: 0.18, spacious: 0.26 })[style.density]

/** The icons of a value: whole ones plus a part of the last, cut off below a twentieth. */
function iconShares(value: number, unit: number) {
  const exact = Math.max(0, value) / unit
  const whole = Math.floor(exact + 1e-9)
  const rest = exact - whole
  const shares = Array.from({ length: whole }, () => 1)
  if (rest >= 0.05) shares.push(rest)
  return shares
}

/** Below this icon cell (px) a narrow chart wraps its icons onto more lines instead of shrinking them. */
const MIN_CELL = 16

/**
 * The icons per line that fit `area` with cells of at least `MIN_CELL`, at most `columns`. A divisor of `columns`
 * keeps the lines easy to count (10 becomes 5) when it gives up little room.
 */
function columnsThatFit(columns: number, area: number) {
  const fit = Math.floor(area / MIN_CELL)
  if (fit >= columns) return columns
  if (fit <= 1) return 1
  for (let divisor = fit; divisor >= Math.ceil(fit * 0.75); divisor -= 1) if (columns % divisor === 0) return divisor
  return fit
}

/**
 * Counts as icons, one icon per `unit`: rows of icons per category in the manner of Isotype, or one block of
 * every category for shares told as "3 in 10". Plain SVG, sized to its box; the height follows the rows.
 */
export function PictogramChart<TData extends object>({
  data,
  config,
  nameKey,
  valueKey,
  unit = 1,
  icon = "person",
  layout = "rows",
  columns: ownColumns = 10,
  unitLabel,
  showLabels = true,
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
}: PictogramChartProps<TData>) {
  const style = useChartStyle({ preset, tone })
  const valueFormatter = ownFormatter ?? styleFormatter(style)
  const showLegend = ownLegend ?? style.legend !== "none"
  const container = containerProps(style)
  const askedColumns = Math.max(1, Math.round(Number.isFinite(ownColumns) && ownColumns > 0 ? ownColumns : 10))
  const perIcon = Number.isFinite(unit) && unit > 0 ? unit : 1
  const stack = layout === "stack"
  const fontSize = style.fontSize

  const rows = React.useMemo(() => cleanRows(data, [valueKey]), [data, valueKey])
  const names = React.useMemo(() => rows.map((row) => String((row as Record<string, unknown>)[nameKey] ?? "")), [rows, nameKey])
  const shown = React.useMemo(() => highlightConfig(styledConfig(config, names, style), highlight, names), [config, names, style, highlight])
  const [boxRef, size] = useChartSize<HTMLDivElement>()
  const focus = useMarkFocus(rows.length)

  const explained = useChartExplanation("pictogram", rows, { config, nameKey, valueKey, focus: highlight }, { format: valueFormatter, annotations, insights })
  const issues = useChartIssues(pictogramContract, { data, config, nameKey, valueKey, unit, icon, layout, columns: ownColumns })

  const width = size.width || 480
  const gap = gapOf(style)
  const nameTexts = names.map((name) => plainText(chartKeyLabel(config, name), name))
  const labelWidth = stack ? 0 : Math.min(width * 0.32, Math.max(32, ...nameTexts.map((name) => textWidth(shorten(name, 18), fontSize))) + 12)
  // a name longer than its column is cut (the tooltip shows it whole)
  const nameChars = Math.min(18, charsThatFit(labelWidth - 12, fontSize))
  const values = rows.map((row) => {
    const value = (row as Record<string, unknown>)[valueKey]
    return typeof value === "number" && Number.isFinite(value) ? value : 0
  })
  const valueWidth = showLabels && !stack ? Math.max(24, ...values.map((value) => textWidth(formatNumber(value, valueFormatter), fontSize))) + 10 : 0
  // callouts need room beside the rows: on a wide chart the icons give up a column for them (a narrow one keeps
  // its icons readable and lets the callouts find a gap)
  const noteRoom = !stack && width >= 480 && (annotations?.length || explained.insights.length) ? Math.min(150, width * 0.28) : 0
  const iconArea = Math.max(40, width - labelWidth - valueWidth - noteRoom - 4)
  // a narrow chart wraps its icons onto more lines so they stay readable
  const columns = columnsThatFit(askedColumns, iconArea)
  const cell = Math.max(6, Math.min(40, iconArea / columns))
  const iconSize = cell * (1 - gap)

  // place every icon
  const categories: Category[] = []
  let y = 4
  let slot = 0
  rows.forEach((row, position) => {
    const name = names[position]
    const shares = iconShares(values[position], perIcon)
    const spots: IconSpot[] = []
    if (stack) {
      for (const share of shares) {
        spots.push({ x: (slot % columns) * cell, y: 4 + Math.floor(slot / columns) * cell, share })
        slot += 1
      }
    } else {
      shares.forEach((share, index) => spots.push({ x: labelWidth + (index % columns) * cell, y: y + Math.floor(index / columns) * cell, share }))
    }
    const lines = Math.max(1, Math.ceil(shares.length / columns))
    const height = stack ? 0 : lines * cell
    categories.push({
      key: `${name}-${position}`,
      name,
      label: chartKeyLabel(config, name),
      value: values[position],
      color: chartColor(shown, name, position),
      icons: shares.reduce((sum, share) => sum + share, 0),
      spots,
      y,
      height,
    })
    if (!stack) y += height + cell * 0.5
  })
  const drawnHeight = stack ? 4 + Math.max(1, Math.ceil(slot / columns)) * cell + 4 : y - cell * 0.5 + 4
  // icons stop growing at 40 px, so on a wide chart the rows would hug the left edge: centre them instead
  // (unless callouts use the room on the right)
  const rowsWidth = labelWidth + columns * cell + valueWidth
  const blockWidth = stack ? columns * cell : width
  const offsetX = stack ? (width - blockWidth) / 2 : noteRoom ? 0 : Math.max(0, (width - rowsWidth) / 2)
  // The same height as CSS, for the placeholder before the width is known: every length that follows the width
  // is written in cqw, so the placeholder is exactly as tall as the drawn chart at any width.
  // the room for callouts only from 480 px up, as above
  const areaCss = `max(40px, 100cqw - ${stack ? "0px" : `min(32cqw, ${Math.max(32, ...nameTexts.map((name) => textWidth(shorten(name, 18), fontSize))) + 12}px)`} - ${valueWidth}px - ${noteRoom ? "clamp(0px, (100cqw - 479.5px) * 1000, min(150px, 28cqw))" : "0px"} - 4px)`
  const iconCounts = categories.map((c) => c.spots.length)
  const linesAt = (perLine: number) =>
    stack
      ? Math.max(1, Math.ceil(slot / perLine))
      : iconCounts.reduce((sum, count) => sum + Math.max(1, Math.ceil(count / perLine)), 0) + 0.5 * Math.max(0, categories.length - 1)
  const heightAt = (perLine: number) => `${linesAt(perLine)} * clamp(6px, ${areaCss} / ${perLine}, 40px)`
  // The icons per line follow the width in steps (`columnsThatFit`): one height per step, each valid on its own
  // range of widths. A step outside its range gets a huge penalty, so `min()` picks the one that applies.
  const steps: { perLine: number; from: number }[] = []
  for (let fit = 1; fit <= askedColumns; fit += 1) {
    const perLine = columnsThatFit(askedColumns, fit * MIN_CELL)
    if (!steps.length || steps[steps.length - 1].perLine !== perLine) steps.push({ perLine, from: fit * MIN_CELL })
  }
  const drawnCss =
    steps.length < 2
      ? heightAt(askedColumns)
      : `min(${steps
          .map(({ perLine, from }, k) => {
            const next = steps[k + 1]?.from
            const below = k === 0 ? "" : ` + max(0px, (${from}px - ${areaCss}) * 1000)`
            const above = next === undefined ? "" : ` + max(0px, (${areaCss} - ${next}px) * 1000)`
            return `${heightAt(perLine)}${below}${above}`
          })
          .join(", ")})`

  const title = typeof frame.title === "string" ? frame.title : undefined
  const typeLabel = useChartLabel("Pictogram chart", categories.map((c) => plainText(c.label, c.name)))
  const label = title ?? typeLabel
  const unitText = unitLabel ?? formatNumber(perIcon, valueFormatter)
  const describe = (c: Category) => `${plainText(c.label, c.name)}: ${formatNumber(c.value, valueFormatter)} (${formatNumber(Math.round(c.icons * 10) / 10)} × ${unitText})`
  const active = focus.active !== null ? categories[focus.active] : undefined

  const muted = Boolean(selected?.length)
  const opacity = (c: Category, position: number) => {
    if (focus.active !== null) return position === focus.active ? 1 : 0.35
    return muted ? selectOpacity(selected, c.name) : 1
  }

  const legendConfig: ChartConfig = {
    __unit: { label: `= ${unitText}`, icon: KEY_ICONS[icon] ?? KEY_ICONS.person },
    ...shown,
  }
  const legendPayload = [
    { value: "__unit", dataKey: "__unit", color: "var(--muted-foreground)" },
    ...(stack ? categories.map((c) => ({ value: c.name, dataKey: c.name, color: c.color })) : []),
  ]

  // above the row (below the first one), so it never covers the icons and value it describes; in the stacked
  // layout beside the last icon, as before
  const below = !stack && active === categories[0]
  const tooltip = active ? (
    <SvgTooltip
      x={offsetX + (stack ? (active.spots.at(-1)?.x ?? 0) + cell : Math.min(Math.max(labelWidth + ((Math.min(columns, active.spots.length) || 1) * cell) / 2, 72), rowsWidth - 72))}
      y={stack ? (active.spots.at(-1)?.y ?? active.y) + cell / 2 : below ? active.y + active.height + 4 : active.y - 4}
      placement={stack ? "side" : below ? "below" : "above"}
      width={width}
      title={active.label}
      rows={[{ color: active.color, label: `${formatNumber(Math.round(active.icons * 10) / 10)} × ${unitText}`, value: formatNumber(active.value, valueFormatter) }]}
    />
  ) : null

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (onSelect && focus.active !== null && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault()
      onSelect(categories[focus.active].name)
      return
    }
    focus.onKeyDown(event)
  }

  const iconOf = (c: Category, spot: IconSpot, index: number) => {
    const Custom = config[c.name]?.icon as React.ComponentType<React.SVGProps<SVGSVGElement>> | undefined
    const clip = spot.share < 1 ? `${c.key}-clip-${index}`.replace(/[^\w-]/g, "_") : undefined
    const x = spot.x + (cell - iconSize) / 2
    const yTop = spot.y + (cell - iconSize) / 2
    return (
      <g key={index} clipPath={clip ? `url(#${clip})` : undefined}>
        {clip ? (
          <clipPath id={clip}>
            <rect x={x} y={yTop} width={iconSize * spot.share} height={iconSize} />
          </clipPath>
        ) : null}
        {Custom ? (
          <Custom x={x} y={yTop} width={iconSize} height={iconSize} color={c.color} />
        ) : (
          <g transform={`translate(${x} ${yTop}) scale(${iconSize / 24})`} fill={c.color}>
            <BuiltInIcon icon={icon} />
          </g>
        )}
      </g>
    )
  }

  return (
    <ChartFrame
      issues={issues}
      kind="pictogram"
      explanation={explained}
      label={label}
      empty={!hasValues(rows, [valueKey])}
      legend={showLegend}
      // the drawn height plus the legend row below it (28 px and the 4 px gap)
      skeletonHeight={`calc(8px + ${drawnCss} + ${showLegend ? 32 : 0}px)`}
      className={className}
      titleSize={style.titleSize}
      {...frame}
    >
      <div className="grid w-full min-w-0 gap-1" data-chart-preset={container["data-chart-preset"]} data-chart-tone={container["data-chart-tone"]}>
        <SvgChartBox
          config={shown}
          boxRef={boxRef}
          size={size}
          height={drawnHeight}
          label={label}
          description={frame.description ?? (explained.text || categories.map(describe).join(". "))}
          announce={active ? describe(active) : undefined}
          className={`${container.tabular} ${className ?? ""}`}
          style={container.style}
          overlay={tooltip}
          surfaceProps={{ onKeyDown, onBlur: focus.onBlur, onPointerLeave: () => focus.setActive(null), style: onSelect ? { cursor: "pointer" } : undefined }}
        >
          <g transform={offsetX ? `translate(${offsetX} 0)` : undefined}>
            {categories.map((c, position) => (
              <g
                key={c.key}
                data-slot="pictogram-row"
                opacity={opacity(c, position)}
                onPointerEnter={() => focus.setActive(position)}
                onClick={onSelect ? () => onSelect(c.name) : undefined}
              >
                {!stack ? (
                  <>
                    {/* the whole row is the target, also between and after the icons */}
                    <rect x={-offsetX} y={c.y} width={width} height={c.height} fill="transparent" />
                    <text x={labelWidth - 10} y={c.y + cell / 2} dy="0.35em" textAnchor="end" className="fill-muted-foreground" fontSize={fontSize}>
                      {shorten(plainText(c.label, c.name), nameChars)}
                    </text>
                  </>
                ) : null}
                {c.spots.map((spot, index) => iconOf(c, spot, index))}
                {showLabels && !stack ? (
                  <text
                    // right after the last icon, on its line
                    x={labelWidth + (c.spots.length ? ((c.spots.length - 1) % columns) + 1 : 0) * cell + 6}
                    y={c.y + c.height - cell / 2}
                    dy="0.35em"
                    className="fill-foreground"
                    fontSize={fontSize}
                    fontWeight={500}
                  >
                    {formatNumber(c.value, valueFormatter)}
                  </text>
                ) : null}
              </g>
            ))}
            <SvgAnnotationLayer
              annotations={annotations}
              insights={explained.insights}
              // a little inside the edge: label widths are estimated, not measured
              bounds={{ x: -offsetX, y: 0, width: Math.max(0, width - 8), height: drawnHeight }}
              obstacles={categories.flatMap((c) => {
                if (stack) return c.spots.map((spot) => ({ x: spot.x, y: spot.y, width: cell, height: cell }))
                const last = c.spots.length ? ((c.spots.length - 1) % columns) + 1 : 0
                const lines = Math.max(1, Math.ceil(c.spots.length / columns))
                // the name, the icons and the value of the row
                return [{ x: 0, y: c.y, width: labelWidth + (lines > 1 ? columns : last) * cell + valueWidth, height: c.height }]
              })}
              pointAt={(note) => {
                const c = categories.find((candidate) => candidate.name === String(note.x))
                const spot = c?.spots.at(-1)
                // the middle of the drawn part of the last icon
                return spot ? { x: spot.x + (cell - iconSize) / 2 + (iconSize * spot.share) / 2, y: spot.y + cell / 2 } : undefined
              }}
              fontSize={fontSize}
            />
          </g>
        </SvgChartBox>
        {showLegend ? <ChartLegendList config={legendConfig} payload={legendPayload} className="text-xs" /> : null}
      </div>
    </ChartFrame>
  )
}
