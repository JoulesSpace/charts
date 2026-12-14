/**
 * Zoom on the index axis of a cartesian chart (line, area, bar, composed): which rows are visible, as a window of
 * row positions, and how a brush handle, the keyboard, the mouse wheel or a pinch moves it. Plain functions without
 * React, so they run anywhere and are easy to test; `useChartZoom` in `components/charts/chart-zoom.tsx` wraps them.
 *
 * The window travels in and out of a chart as a domain of index values (`["2024-03", "2024-09"]`), so it survives
 * new rows arriving at the end; inside it is a range of row positions, both ends included.
 */

/** The visible window as the first and the last value of the index field, both included. */
export type ChartZoomDomain = readonly [start: string | number, end: string | number]

/** The visible window as row positions, both ends included. */
export type ZoomRange = { start: number; end: number }

/** Every text of the zoom controls, for translations. */
export type ChartZoomLabels = {
  /** The name of the brush below the chart. */
  region: string
  /** The handle at the start of the window. */
  start: string
  /** The handle at the end of the window. */
  end: string
  /** The window itself, which moves both ends. */
  window: string
  /** The button that shows every row again. */
  reset: string
  /** How to zoom on the plot, for screen readers. */
  hint: string
  /** The window in words, read out by screen readers: "Mar to Sep". */
  range: (from: string, to: string) => string
}

export type ChartZoomOptions = {
  /** A brush below the chart: drag its handles or the window, or use the arrow keys on them. Default true. */
  brush?: boolean
  /** Zoom on the plot with Ctrl (or Cmd) and the mouse wheel, a trackpad pinch, two fingers, or + and - keys. Default true. */
  wheel?: boolean
  /** The fewest rows the window may show. Default 2. */
  minPoints?: number
  /** Texts of the controls; the defaults follow the language of the `ChartMessagesProvider`. */
  labels?: Partial<ChartZoomLabels>
}

/** The `zoom` prop: `true` for brush and wheel, `"brush"` or `"wheel"` for one of them, or the options. */
export type ChartZoomSetting = boolean | "brush" | "wheel" | ChartZoomOptions

/** The texts in English and German. */
export const zoomLabels: Record<"en" | "de", ChartZoomLabels> = {
  en: {
    region: "Zoom",
    start: "Start of the visible range",
    end: "End of the visible range",
    window: "Visible range",
    reset: "Reset zoom",
    hint: "Zoom with Ctrl and the mouse wheel, a pinch, or the plus and minus keys; 0 resets.",
    range: (from, to) => `${from} to ${to}`,
  },
  de: {
    region: "Zoom",
    start: "Anfang des sichtbaren Bereichs",
    end: "Ende des sichtbaren Bereichs",
    window: "Sichtbarer Bereich",
    reset: "Zoom zurücksetzen",
    hint: "Zoomen mit Strg und dem Mausrad, mit zwei Fingern oder mit den Tasten Plus und Minus; 0 setzt zurück.",
    range: (from, to) => `${from} bis ${to}`,
  },
}

/** The height of the brush row in pixels (a 44 px touch target) and the gap above it. */
export const BRUSH_HEIGHT = 44
export const BRUSH_GAP = 8
/** The room the brush adds below the chart box, for the loading placeholder. */
export const BRUSH_ROOM = BRUSH_HEIGHT + BRUSH_GAP

export type ResolvedZoom = { brush: boolean; wheel: boolean; minPoints: number; labels?: Partial<ChartZoomLabels> }

/** The options of a `zoom` prop, or null when zoom is off. */
export function zoomOptions(setting: ChartZoomSetting | undefined): ResolvedZoom | null {
  if (!setting) return null
  if (setting === true) return { brush: true, wheel: true, minPoints: 2 }
  if (setting === "brush") return { brush: true, wheel: false, minPoints: 2 }
  if (setting === "wheel") return { brush: false, wheel: true, minPoints: 2 }
  const brush = setting.brush ?? true
  const wheel = setting.wheel ?? true
  if (!brush && !wheel) return null
  return { brush, wheel, minPoints: Math.max(1, Math.round(setting.minPoints ?? 2)), labels: setting.labels }
}

/** Every row. */
export const fullRange = (count: number): ZoomRange => ({ start: 0, end: Math.max(0, count - 1) })

/** True when the range shows every row. */
export const isFullRange = (range: ZoomRange, count: number) => range.start <= 0 && range.end >= count - 1

/** The number of rows a range shows. */
export const rangeSize = (range: ZoomRange) => range.end - range.start + 1

/** The range moved inside the rows, with whole positions and at least `minPoints` rows (or all, when fewer). */
export function clampRange(range: ZoomRange, count: number, minPoints = 2): ZoomRange {
  if (count <= 0) return { start: 0, end: 0 }
  const least = Math.min(count, Math.max(1, minPoints))
  let start = Math.round(Math.min(range.start, range.end))
  let end = Math.round(Math.max(range.start, range.end))
  start = Math.max(0, Math.min(count - 1, start))
  end = Math.max(0, Math.min(count - 1, end))
  if (end - start + 1 < least) {
    end = Math.min(count - 1, start + least - 1)
    start = Math.max(0, end - least + 1)
  }
  return { start, end }
}

const asNumber = (value: unknown) => (typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : Number.NaN)

/** True when the values rise from first to last, as numbers or as text (ISO dates sort as text). */
function ascending(values: readonly unknown[], compare: (a: unknown, b: unknown) => number) {
  for (let i = 1; i < values.length; i++) if (compare(values[i - 1], values[i]) > 0) return false
  return true
}

/**
 * The row positions of a domain: the first row with the start value and the last with the end value. A value that
 * is not in the rows finds its place when the index values are sorted (numbers, or text such as ISO dates): the
 * first row at or after the start, the last at or before the end. Null when the domain does not fit the rows.
 */
export function rangeFromDomain(values: readonly unknown[], domain: ChartZoomDomain | null | undefined): ZoomRange | null {
  if (!domain || !values.length) return null
  const [from, to] = domain
  let start = values.findIndex((value) => String(value) === String(from))
  let end = -1
  for (let i = values.length - 1; i >= 0; i--) {
    if (String(values[i]) === String(to)) {
      end = i
      break
    }
  }

  if (start < 0 || end < 0) {
    const numeric = values.every((value) => Number.isFinite(asNumber(value))) && Number.isFinite(asNumber(from)) && Number.isFinite(asNumber(to))
    const compare = numeric
      ? (a: unknown, b: unknown) => asNumber(a) - asNumber(b)
      : (a: unknown, b: unknown) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0)
    if (!ascending(values, compare)) return null
    if (start < 0) start = values.findIndex((value) => compare(value, from) >= 0)
    if (end < 0) {
      for (let i = values.length - 1; i >= 0; i--) {
        if (compare(values[i], to) <= 0) {
          end = i
          break
        }
      }
    }
  }
  if (start < 0 || end < 0) return null
  return start <= end ? { start, end } : { start: end, end: start }
}

/** The domain of a range: the index values at its ends. */
export function domainFromRange(values: readonly unknown[], range: ZoomRange): ChartZoomDomain {
  const pick = (at: number) => {
    const value = values[Math.max(0, Math.min(values.length - 1, at))]
    return typeof value === "number" ? value : String(value ?? "")
  }
  return [pick(range.start), pick(range.end)]
}

/**
 * Zoom by `factor` (below 1 shows fewer rows) around `anchor`, a share of the window (0 left, 1 right) that stays
 * where it is. Always moves by at least one row when the factor is not 1, so slow wheels and small pinches still zoom.
 */
export function zoomAround(range: ZoomRange, count: number, factor: number, anchor = 0.5, minPoints = 2): ZoomRange {
  if (count <= 0 || !Number.isFinite(factor) || factor <= 0) return range
  const size = rangeSize(range)
  let next = Math.round(size * factor)
  if (next === size && factor !== 1) next = size + (factor < 1 ? -1 : 1)
  next = Math.max(Math.min(count, Math.max(1, minPoints)), Math.min(count, next))
  const share = Math.max(0, Math.min(1, anchor))
  const pivot = range.start + (size - 1) * share
  const start = Math.round(pivot - (next - 1) * share)
  return clampRange(moveInside({ start, end: start + next - 1 }, count), count, minPoints)
}

/** The range shifted back inside the rows without changing its size. */
function moveInside(range: ZoomRange, count: number): ZoomRange {
  const size = rangeSize(range)
  const start = Math.max(0, Math.min(count - size, range.start))
  return { start, end: start + size - 1 }
}

/** Move the window by `delta` rows (negative: left), keeping its size. */
export function panBy(range: ZoomRange, count: number, delta: number): ZoomRange {
  return moveInside({ start: range.start + Math.round(delta), end: range.end + Math.round(delta) }, count)
}

/** Move one end of the window to a row, keeping at least `minPoints` rows between the ends. */
export function moveEdge(range: ZoomRange, edge: "start" | "end", to: number, count: number, minPoints = 2): ZoomRange {
  const least = Math.min(count, Math.max(1, minPoints))
  const at = Math.round(to)
  if (edge === "start") return { start: Math.max(0, Math.min(range.end - least + 1, at)), end: range.end }
  return { start: range.start, end: Math.min(count - 1, Math.max(range.start + least - 1, at)) }
}

/**
 * What a key does to the window when a handle (`start`, `end`) or the window itself has the focus: arrows move by
 * one row, Page Up and Page Down by a tenth, Home and End to the edge; on the window + and - zoom. Null: not a zoom key.
 */
export function keyStep(key: string, range: ZoomRange, count: number, target: "start" | "end" | "window", minPoints = 2): ZoomRange | null {
  const page = Math.max(1, Math.round(count / 10))
  const steps: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -page, PageUp: page }
  if (target === "window") {
    if (key in steps) return panBy(range, count, steps[key])
    if (key === "Home") return panBy(range, count, -count)
    if (key === "End") return panBy(range, count, count)
    if (key === "+" || key === "=") return zoomAround(range, count, 0.8, 0.5, minPoints)
    if (key === "-" || key === "_") return zoomAround(range, count, 1.25, 0.5, minPoints)
    return null
  }
  const current = target === "start" ? range.start : range.end
  if (key in steps) return moveEdge(range, target, current + steps[key], count, minPoints)
  if (key === "Home") return moveEdge(range, target, 0, count, minPoints)
  if (key === "End") return moveEdge(range, target, count - 1, count, minPoints)
  return null
}

/** The zoom factor of one wheel event: a notch of about 100 px zooms by a fifth; a trackpad pinch sends small steps. */
export function wheelFactor(deltaY: number, deltaMode = 0): number {
  const pixels = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY
  return Math.exp(Math.max(-100, Math.min(100, pixels)) * 0.002)
}

/**
 * The outline of the rows as an SVG path in a 100 x 100 box, one sub-path per key, for the overview inside the brush.
 * Gaps (missing values) break the line. All keys share one scale, so their heights compare.
 */
export function overviewPath(rows: readonly object[], keys: readonly string[]): string {
  const count = rows.length
  if (count < 2 || !keys.length) return ""
  let low = Infinity
  let high = -Infinity
  for (const row of rows) {
    for (const key of keys) {
      const value = (row as Record<string, unknown>)[key]
      if (typeof value === "number" && Number.isFinite(value)) {
        low = Math.min(low, value)
        high = Math.max(high, value)
      }
    }
  }
  if (!Number.isFinite(low)) return ""
  if (high === low) {
    high += 1
    low -= 1
  }
  const round = (value: number) => Math.round(value * 100) / 100
  const parts: string[] = []
  for (const key of keys) {
    let pen = false
    rows.forEach((row, position) => {
      const value = (row as Record<string, unknown>)[key]
      if (typeof value !== "number" || !Number.isFinite(value)) {
        pen = false
        return
      }
      const x = round((position / (count - 1)) * 100)
      const y = round(92 - ((value - low) / (high - low)) * 84)
      parts.push(`${pen ? "L" : "M"}${x},${y}`)
      pen = true
    })
  }
  return parts.join(" ")
}
