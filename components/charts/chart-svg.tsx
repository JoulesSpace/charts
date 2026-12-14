"use client"

import * as React from "react"

import { ChartStyle, type ChartConfig } from "@/components/ui/chart"
import { cn } from "@/lib/utils"

/**
 * Shared parts of the charts drawn as plain SVG (pictogram, slope, dumbbell): the measured box, the colours from
 * `config`, a tooltip in the look of the other charts and arrow-key navigation through the marks with a spoken
 * description of the mark in focus.
 */

export type ChartSize = { width: number; height: number }

/**
 * The size of an element, followed as it changes. A callback ref, so the observer also starts when the element
 * appears later (the frame shows a placeholder first and the chart's box only after it).
 */
export function useChartSize<T extends HTMLElement>() {
  const [size, setSize] = React.useState<ChartSize>({ width: 0, height: 0 })
  const observer = React.useRef<ResizeObserver | null>(null)
  const ref = React.useCallback((element: T | null) => {
    observer.current?.disconnect()
    observer.current = null
    if (!element || typeof ResizeObserver === "undefined") return
    const next = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width)
      const height = Math.round(entry.contentRect.height)
      setSize((current) => (current.width === width && current.height === height ? current : { width, height }))
    })
    next.observe(element)
    observer.current = next
  }, [])
  return [ref, size] as const
}

/** The colour of a key: its `color` in the config, its theme colour, else the palette by position. */
export function chartColor(config: ChartConfig, key: string, position: number) {
  const entry = config[key] as { color?: string; theme?: object } | undefined
  if (entry?.color) return entry.color
  if (entry?.theme) return `var(--color-${key})`
  return `var(--chart-${(position % 5) + 1})`
}

/** The label of a key in the config, else the key itself. */
export function chartKeyLabel(config: ChartConfig, key: string): React.ReactNode {
  return config[key]?.label ?? key
}

/** Plain text of a label, for screen readers and titles. */
export function plainText(value: React.ReactNode, fallback = "") {
  return typeof value === "string" || typeof value === "number" ? String(value) : fallback
}

/** About how wide a text is in pixels; enough to leave room for labels without measuring the DOM. */
export function textWidth(text: string, fontSize: number) {
  return text.length * fontSize * 0.58
}

/** A number as text: the chart's formatter, else up to two decimals in the reader's locale. */
export function formatNumber(value: number, formatter?: (value: number) => string) {
  if (formatter) return formatter(value)
  return Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

export type SvgTooltipRow = { color?: string; label: React.ReactNode; value: string }

/** A tooltip in the look of the Recharts charts, placed next to a point of the drawing. */
export function SvgTooltip({
  x,
  y,
  width,
  title,
  rows,
  placement = "side",
}: {
  x: number
  y: number
  /** Width of the drawing, so the tooltip flips to the left near the right edge. */
  width: number
  title: React.ReactNode
  rows: SvgTooltipRow[]
  /**
   * Beside the point (the default), or centred above or below it: for marks that fill a whole row, where a
   * tooltip beside the point would cover the row itself.
   */
  placement?: "side" | "above" | "below"
}) {
  const left = x > width * 0.6
  const transform =
    placement === "above"
      ? "translate(-50%, -100%)"
      : placement === "below"
        ? "translate(-50%, 0)"
        : `translate(${left ? "calc(-100% - 12px)" : "12px"}, -50%)`
  return (
    <div
      aria-hidden
      data-slot="chart-tooltip"
      className="pointer-events-none absolute z-10 grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl"
      style={{ left: x, top: y, transform }}
    >
      <div className="font-medium">{title}</div>
      <div className="grid gap-1.5">
        {rows.map((row, index) => (
          <div key={index} className="flex w-full items-center gap-2">
            {row.color ? <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: row.color }} /> : null}
            <span className="text-muted-foreground">{row.label}</span>
            <span className="ml-auto pl-4 font-mono font-medium text-foreground tabular-nums">{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Arrow keys step through the marks (Home and End jump to the ends, Escape leaves); the pointer sets the same
 * mark, so mouse, touch and keyboard share one tooltip.
 */
export function useMarkFocus(count: number) {
  const [active, setActive] = React.useState<number | null>(null)
  const current = active !== null && active < count ? active : null

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") return setActive(null)
    if (!count) return
    const keys: Record<string, number | "first" | "last"> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: "first", End: "last" }
    const step = keys[event.key]
    if (step === undefined) return
    event.preventDefault()
    setActive((value) => {
      if (step === "first") return 0
      if (step === "last") return count - 1
      if (value === null || value >= count) return step > 0 ? 0 : count - 1
      return (value + step + count) % count
    })
  }

  return { active: current, setActive, onKeyDown, onBlur: () => setActive(null) }
}

/** A keyboard focus ring on the drawing, only for keyboard focus. */
export const svgFocusRing =
  "outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:rounded-sm"

/**
 * The box of a plain-SVG chart: the shadcn `data-slot="chart"` wrapper with the config's theme colours, the
 * measured SVG surface (focusable, named, described) and a live region that reads the mark in focus.
 */
export function SvgChartBox({
  config,
  boxRef,
  size,
  label,
  description,
  announce,
  height,
  className,
  style,
  surfaceProps,
  overlay,
  children,
  ...rest
}: {
  config: ChartConfig
  boxRef: React.Ref<HTMLDivElement>
  size: ChartSize
  label: string
  description?: string
  /** What the screen reader says about the mark in focus. */
  announce?: string
  /** A height that follows the content (rows of icons, one line per item); size classes in `className` win. */
  height?: number
  className?: string
  style?: React.CSSProperties
  surfaceProps?: React.SVGProps<SVGSVGElement>
  /** HTML drawn over the SVG, such as the tooltip. */
  overlay?: React.ReactNode
  children: React.ReactNode
} & Omit<React.ComponentProps<"div">, "children" | "ref">) {
  const id = React.useId().replace(/:/g, "")
  const chartId = `chart-${id}`
  const ownSize = /(?:^|\s)(?:aspect-|h-|min-h-|max-h-)/.test(className ?? "")
  const fit = height !== undefined && !ownSize

  return (
    <div
      data-slot="chart"
      data-chart={chartId}
      className={cn("relative flex w-full min-w-0 justify-center text-xs", fit ? "" : "aspect-video", className)}
      style={fit ? { height, ...style } : style}
      {...rest}
    >
      <ChartStyle id={chartId} config={config} />
      <div ref={boxRef} className="absolute inset-0">
        {size.width > 0 && size.height > 0 ? (
          <svg
            data-chart-surface=""
            width={size.width}
            height={size.height}
            viewBox={`0 0 ${size.width} ${size.height}`}
            role="application"
            aria-label={label}
            aria-roledescription="chart"
            tabIndex={0}
            className={cn("block overflow-visible", svgFocusRing)}
            {...surfaceProps}
          >
            {/* named by aria-label: an SVG title would add a native tooltip on top of the chart tooltip */}
            {description ? <desc>{description}</desc> : null}
            {children}
          </svg>
        ) : null}
        {overlay}
      </div>
      <span className="sr-only" aria-live="polite">
        {announce ?? ""}
      </span>
    </div>
  )
}

/** About `count` round tick values that cover `[low, high]`, and the domain they span. */
export function niceTicks(low: number, high: number, count = 5): { ticks: number[]; min: number; max: number } {
  if (!Number.isFinite(low) || !Number.isFinite(high)) return { ticks: [0, 1], min: 0, max: 1 }
  if (low === high) {
    const pad = Math.abs(low) || 1
    low -= pad / 2
    high += pad / 2
  }
  const raw = (high - low) / Math.max(1, count)
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = ([1, 2, 2.5, 5, 10].find((factor) => factor * power >= raw) ?? 10) * power
  const min = Math.floor(low / step + 1e-9) * step
  const max = Math.ceil(high / step - 1e-9) * step
  const ticks: number[] = []
  for (let value = min; value <= max + step / 2; value += step) ticks.push(Number(value.toPrecision(12)))
  return { ticks, min, max }
}
