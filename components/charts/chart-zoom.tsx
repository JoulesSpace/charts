"use client"

import * as React from "react"
import { RotateCcw } from "lucide-react"

import { useChartMessages } from "@/components/charts/chart-messages"
import { ChartZoomReport } from "@/lib/chart-zoom-report"
import {
  BRUSH_HEIGHT,
  BRUSH_ROOM,
  clampRange,
  domainFromRange,
  fullRange,
  isFullRange,
  keyStep,
  moveEdge,
  overviewPath,
  panBy,
  rangeFromDomain,
  wheelFactor,
  zoomAround,
  zoomLabels,
  zoomOptions,
  type ChartZoomDomain,
  type ChartZoomLabels,
  type ChartZoomSetting,
  type ResolvedZoom,
  type ZoomRange,
} from "@/lib/chart-zoom"
import { cn } from "@/lib/utils"

export type { ChartZoomDomain, ChartZoomLabels, ChartZoomOptions, ChartZoomSetting, ZoomRange } from "@/lib/chart-zoom"

/** Zoom on the index axis, shared by the line, area, bar and composed charts. */
export type ChartZoomProps = {
  /**
   * Let readers zoom into a long series: `true` adds a brush below the chart and zoom on the plot (Ctrl or Cmd and
   * the mouse wheel, a trackpad pinch, two fingers on a touch screen, + and - keys); `"brush"` or `"wheel"` one of
   * them; or `{ brush, wheel, minPoints, labels }`.
   */
  zoom?: ChartZoomSetting
  /** The visible window as the first and last index value, for a controlled zoom; null shows every row. */
  domain?: ChartZoomDomain | null
  /** The window to start with, when the zoom is not controlled. */
  defaultDomain?: ChartZoomDomain
  /** Called when the reader zooms or pans: the new window, or null when every row shows again. */
  onDomainChange?: (domain: ChartZoomDomain | null, range: ZoomRange) => void
}

export type ChartZoomState<TData extends object = object> = {
  /** Null when zoom is off: then nothing changes. */
  options: ResolvedZoom | null
  /** The rows inside the window: draw these. */
  rows: TData[]
  /** The window as row positions of all rows. */
  range: ZoomRange
  /** The number of all rows. */
  count: number
  zoomed: boolean
  /** Set a new window; null shows every row. */
  setRange: (range: ZoomRange | null) => void
  /** Spread after the animation props of the marks: no animation once the reader has zoomed. */
  animation: { isAnimationActive?: false }
  /** The room the brush takes below the chart box, for the loading placeholder; undefined without a brush. */
  below?: number
  labels: ChartZoomLabels
  /** The text of an index value, as the axis writes it. */
  format: (value: unknown) => string
  /** The index values of all rows. */
  values: unknown[]
  /** The keys drawn in the overview of the brush. */
  series: readonly string[]
  /** All rows, for the overview. */
  all: readonly TData[]
  /** True when a surrounding card shows the reset in its toolbar. */
  reported: boolean
}

/**
 * The zoom state of a chart: which rows to draw, and the window the brush and the plot move. Keeps the window as
 * index values, so it stays on the same dates when rows are added; controlled with `domain` and `onDomainChange`.
 */
export function useChartZoom<TData extends object>(
  rows: TData[],
  index: string,
  { zoom, domain, defaultDomain, onDomainChange }: ChartZoomProps,
  { series, format }: { series: readonly string[]; format?: (value: string) => string }
): ChartZoomState<TData> {
  const options = zoomOptions(zoom)
  const { locale = "en" } = useChartMessages()
  const values = React.useMemo(() => rows.map((row) => (row as Record<string, unknown>)[index]), [rows, index])
  const controlled = domain !== undefined
  const [own, setOwn] = React.useState<ChartZoomDomain | null>(defaultDomain ?? null)
  const [moved, setMoved] = React.useState(false)
  const count = rows.length
  const minPoints = options?.minPoints ?? 2
  const current = controlled ? domain : own
  const found = options ? rangeFromDomain(values, current) : null
  const range = found ? clampRange(found, count, minPoints) : fullRange(count)
  const zoomed = Boolean(options) && count > 0 && !isFullRange(range, count)

  // the newest window and callbacks, for event handlers that run between two renders (fast wheels, drags)
  const latest = React.useRef({ range, count, minPoints, values, controlled, onDomainChange })
  React.useLayoutEffect(() => {
    latest.current = { range, count, minPoints, values, controlled, onDomainChange }
  })

  const setRange = React.useCallback((next: ZoomRange | null) => {
    const now = latest.current
    const full = !next || isFullRange(next, now.count)
    const target = full ? fullRange(now.count) : clampRange(next, now.count, now.minPoints)
    if (target.start === now.range.start && target.end === now.range.end) return
    now.range = target
    const nextDomain = full ? null : domainFromRange(now.values, target)
    if (!now.controlled) setOwn(nextDomain)
    setMoved(true)
    now.onDomainChange?.(nextDomain, target)
  }, [setOwn, setMoved])

  // a chart card shows the reset in its toolbar
  const report = React.useContext(ChartZoomReport)
  React.useEffect(() => {
    report?.(zoomed ? () => setRange(null) : null)
  }, [report, zoomed, setRange])
  React.useEffect(() => () => report?.(null), [report])

  const visible = React.useMemo(() => (zoomed ? rows.slice(range.start, range.end + 1) : rows), [rows, zoomed, range.start, range.end])
  const labels = { ...zoomLabels[locale === "de" ? "de" : "en"], ...options?.labels }

  return {
    options,
    rows: visible,
    range,
    count,
    zoomed,
    setRange,
    animation: options && moved ? { isAnimationActive: false } : {},
    below: options?.brush ? BRUSH_ROOM : undefined,
    labels,
    format: (value: unknown) => (format ? format(String(value ?? "")) : String(value ?? "")),
    values,
    series,
    all: rows,
    reported: Boolean(report),
  }
}

/** Where a pointer is across the plot, from 0 (left edge) to 1 (right edge). */
function plotShare(box: HTMLElement, clientX: number) {
  const grid = box.querySelector(".recharts-cartesian-grid")?.getBoundingClientRect()
  const surface = box.querySelector(".recharts-surface")?.getBoundingClientRect() ?? box.getBoundingClientRect()
  // without a grid: the surface less the value axis on the left
  const plot = grid && grid.width > 0 ? grid : { left: surface.left + 52, width: Math.max(1, surface.width - 60) }
  return Math.max(0, Math.min(1, (clientX - plot.left) / plot.width))
}

function ResetButton({ state, className }: { state: ChartZoomState; className?: string }) {
  return (
    <button
      type="button"
      aria-label={state.labels.reset}
      title={state.labels.reset}
      disabled={!state.zoomed}
      onClick={() => state.setRange(null)}
      data-slot="chart-zoom-reset"
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4",
        className
      )}
    >
      <RotateCcw aria-hidden />
    </button>
  )
}

/**
 * The plot of a zoomable chart with its controls: wheel, pinch and + / - keys on the plot, the brush below it and
 * a reset button (unless a chart card shows the reset in its toolbar). Without zoom it renders the chart as it is.
 */
export function ChartZoomArea({ state, children }: { state: ChartZoomState; children: React.ReactNode }) {
  const plot = React.useRef<HTMLDivElement>(null)
  const latest = React.useRef(state)
  React.useLayoutEffect(() => {
    latest.current = state
  })
  const hintId = React.useId()
  const wheel = Boolean(state.options?.wheel)

  React.useEffect(() => {
    const box = plot.current
    if (!box || !wheel) return
    const onWheel = (event: WheelEvent) => {
      // a plain wheel scrolls the page; Ctrl or Cmd (and a trackpad pinch, which sends Ctrl) zooms the chart
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      const { range, count, options, setRange } = latest.current
      setRange(zoomAround(range, count, wheelFactor(event.deltaY, event.deltaMode), plotShare(box, event.clientX), options?.minPoints))
    }
    box.addEventListener("wheel", onWheel, { passive: false })
    return () => box.removeEventListener("wheel", onWheel)
  }, [wheel])

  // two fingers on a touch screen: the window follows their distance
  const touches = React.useRef(new Map<number, number>())
  const pinch = React.useRef<{ distance: number; range: ZoomRange; anchor: number } | null>(null)
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType !== "touch") return
    touches.current.set(event.pointerId, event.clientX)
    if (touches.current.size === 2 && plot.current) {
      const [a, b] = [...touches.current.values()]
      pinch.current = { distance: Math.max(8, Math.abs(a - b)), range: latest.current.range, anchor: plotShare(plot.current, (a + b) / 2) }
    }
  }
  const onPointerMove = (event: React.PointerEvent) => {
    if (!touches.current.has(event.pointerId)) return
    touches.current.set(event.pointerId, event.clientX)
    const start = pinch.current
    if (!start || touches.current.size !== 2) return
    const [a, b] = [...touches.current.values()]
    const { count, options, setRange } = latest.current
    setRange(zoomAround(start.range, count, start.distance / Math.max(8, Math.abs(a - b)), start.anchor, options?.minPoints))
  }
  const onPointerEnd = (event: React.PointerEvent) => {
    touches.current.delete(event.pointerId)
    if (touches.current.size < 2) pinch.current = null
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    const { range, count, options, setRange } = latest.current
    if (event.key === "0") {
      event.preventDefault()
      return setRange(null)
    }
    if (!["+", "=", "-", "_"].includes(event.key)) return
    const next = keyStep(event.key, range, count, "window", options?.minPoints)
    if (!next) return
    event.preventDefault()
    setRange(next)
  }

  if (!state.options) return <>{children}</>

  return (
    <div data-slot="chart-zoom" className="grid w-full min-w-0 grid-cols-1 gap-2">
      <div
        ref={plot}
        data-slot="chart-zoom-plot"
        className="relative flex min-w-0 flex-col"
        // one finger still scrolls the page up and down; two fingers zoom the chart instead of the page
        style={wheel ? { touchAction: "pan-y" } : undefined}
        onKeyDown={wheel ? onKeyDown : undefined}
        onPointerDown={wheel ? onPointerDown : undefined}
        onPointerMove={wheel ? onPointerMove : undefined}
        onPointerUp={wheel ? onPointerEnd : undefined}
        onPointerCancel={wheel ? onPointerEnd : undefined}
      >
        {children}
        {wheel ? (
          <span id={hintId} className="sr-only">
            {state.labels.hint}
          </span>
        ) : null}
        {/* without a brush the reset sits on the plot, only while zoomed in */}
        {!state.options.brush && !state.reported && state.zoomed ? (
          <ResetButton state={state} className="absolute top-0 right-0 bg-background/80 backdrop-blur-sm" />
        ) : null}
      </div>
      {state.options.brush ? <ChartBrush state={state} /> : null}
    </div>
  )
}

type Drag = { target: "start" | "end" | "window"; x: number; range: ZoomRange }

/**
 * The brush: an outline of all rows with the visible window on top. Drag a handle to move one end, the window to
 * pan, or tap beside it to jump there; every part works with a finger. Handles and window are sliders for the
 * keyboard (arrows, Page Up / Down, Home, End; + and - on the window).
 */
function ChartBrush({ state }: { state: ChartZoomState }) {
  const rail = React.useRef<HTMLDivElement>(null)
  const drag = React.useRef<Drag | null>(null)
  const latest = React.useRef(state)
  React.useLayoutEffect(() => {
    latest.current = state
  })
  const { range, count, labels, format, values } = state
  const last = Math.max(1, count - 1)
  const left = (range.start / last) * 100
  const right = (range.end / last) * 100
  const path = React.useMemo(() => overviewPath(state.all, state.series.slice(0, 3)), [state.all, state.series])
  const from = format(values[range.start])
  const to = format(values[range.end])

  const rowAt = (clientX: number) => {
    const box = rail.current?.getBoundingClientRect()
    if (!box || box.width <= 0) return 0
    return Math.round(Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * last)
  }

  // which part an event belongs to: the handles and the window say it in `data-target`
  const targetOf = (element: HTMLElement) => element.dataset.target as Drag["target"]
  const start = (event: React.PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return
    const target = targetOf(event.currentTarget)
    event.stopPropagation()
    event.preventDefault()
    event.currentTarget.setPointerCapture?.(event.pointerId)
    event.currentTarget.focus({ preventScroll: true })
    drag.current = { target, x: event.clientX, range: latest.current.range }
  }
  const move = (event: React.PointerEvent<HTMLElement>) => {
    const current = drag.current
    if (!current) return
    const { count: rows, options, setRange } = latest.current
    if (current.target === "window") {
      const width = rail.current?.getBoundingClientRect().width || 1
      setRange(panBy(current.range, rows, ((event.clientX - current.x) / width) * last))
    } else {
      setRange(moveEdge(latest.current.range, current.target, rowAt(event.clientX), rows, options?.minPoints))
    }
  }
  const end = () => {
    drag.current = null
  }

  // a tap beside the window moves the window there, centred on the tapped row
  const onRailDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    const row = rowAt(event.clientX)
    const centre = (range.start + range.end) / 2
    state.setRange(panBy(range, count, row - centre))
  }

  const onKey = (event: React.KeyboardEvent<HTMLElement>) => {
    const next = keyStep(event.key, latest.current.range, count, targetOf(event.currentTarget), state.options?.minPoints)
    if (!next) return
    event.preventDefault()
    event.stopPropagation()
    latest.current.setRange(next)
  }

  const sliderProps = { role: "slider" as const, tabIndex: 0, "aria-valuemin": 0, "aria-valuemax": count - 1 }

  const handle =
    "absolute inset-y-0 z-20 flex w-6 -translate-x-1/2 cursor-ew-resize touch-none items-center justify-center outline-none [&:focus-visible>span]:ring-2 [&:focus-visible>span]:ring-ring [&:focus-visible>span]:ring-offset-1 [&:focus-visible>span]:ring-offset-background"

  return (
    <div role="group" aria-label={labels.region} data-slot="chart-zoom-brush" className="flex min-w-0 items-center gap-1" style={{ height: BRUSH_HEIGHT }}>
      <div className="relative h-full min-w-0 flex-1 px-3">
        <div
          ref={rail}
          className="relative h-full touch-none rounded-md border bg-muted/30 text-muted-foreground select-none"
          onPointerDown={onRailDown}
        >
          {path ? (
            <svg aria-hidden className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d={path} fill="none" stroke="currentColor" strokeOpacity={0.55} strokeWidth={1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            </svg>
          ) : null}
          {/* the rows outside the window are veiled */}
          <div aria-hidden className="absolute inset-y-0 left-0 rounded-l-md bg-background/60" style={{ width: `${left}%` }} />
          <div aria-hidden className="absolute inset-y-0 right-0 rounded-r-md bg-background/60" style={{ width: `${100 - right}%` }} />
          <div
            {...sliderProps}
            data-target="window"
            onKeyDown={onKey}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={end}
            aria-label={labels.window}
            aria-valuenow={range.start}
            aria-valuetext={labels.range(from, to)}
            data-slot="chart-zoom-window"
            className="absolute inset-y-0 z-10 cursor-grab touch-none rounded-sm border-2 border-primary/35 bg-primary/5 outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
            style={{ left: `${left}%`, width: `${Math.max(0, right - left)}%` }}
          />
          <div {...sliderProps}
            data-target="start"
            onKeyDown={onKey}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={end} aria-label={labels.start} aria-valuenow={range.start} aria-valuetext={from} data-slot="chart-zoom-start" className={handle} style={{ left: `${left}%` }}>
            <span aria-hidden className="h-5 w-2 rounded-full border border-primary/70 bg-background shadow-sm" />
          </div>
          <div {...sliderProps}
            data-target="end"
            onKeyDown={onKey}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onLostPointerCapture={end} aria-label={labels.end} aria-valuenow={range.end} aria-valuetext={to} data-slot="chart-zoom-end" className={handle} style={{ left: `${right}%` }}>
            <span aria-hidden className="h-5 w-2 rounded-full border border-primary/70 bg-background shadow-sm" />
          </div>
        </div>
      </div>
      {state.reported ? null : <ResetButton state={state} />}
    </div>
  )
}
