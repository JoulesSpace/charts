"use client"

import * as React from "react"

/**
 * Style presets: one prop sets how a chart is drawn for its purpose, beyond colour: line weights, corner radius,
 * grid and axes, density, type size, number format, value labels, legend, motion and export defaults. A preset
 * never sets colours; it decides how the active palette is used, so every palette and shadcn/ui theme keeps
 * working.
 *
 * Resolution, last wins: library default < `ChartStyleProvider` < the chart's `preset` and `tone` < the chart's
 * own props (`radius`, `strokeWidth`, `showGrid`, ...). Reduced motion always wins: with
 * `prefers-reduced-motion: reduce` nothing animates.
 */

export type ChartPreset = "research" | "business" | "marketing" | "editorial" | "dashboard"
export type ChartTone = "serious" | "neutral" | "playful"

export const chartPresets: readonly ChartPreset[] = ["research", "business", "marketing", "editorial", "dashboard"]
export const chartTones: readonly ChartTone[] = ["serious", "neutral", "playful"]

/** Recharts' easing names. */
export type ChartEasing = "ease" | "ease-in" | "ease-out" | "ease-in-out" | "linear"

/**
 * How animated charts move (races, maps over time, morphs): the length of a move between two states, how long a
 * state stays, the easing and whether marks start one after another. Data only, read by the animated charts.
 */
export type ChartMotion = {
  /** `false` cuts from one state to the next without moving in between. */
  tween: boolean
  /** Seconds of a move between two states. */
  transition: number
  /** Seconds a state stays before the next move. */
  hold: number
  /** "calm" eases in and out, "quick" eases out fast, "lively" overshoots a little and settles, "linear" is steady. */
  easing: "linear" | "calm" | "quick" | "lively"
  /** 0 moves every mark together; up to 1 they start one after another. */
  stagger: number
  /**
   * How races and maps over time flow (default "continuous"): "continuous" moves through the data at an even
   * pace with no pause at the steps (`transition` seconds per step); "stepped" holds every step for `hold` seconds
   * and eases between steps.
   */
  flow?: "continuous" | "stepped"
  /** Steps a swap of two bars in a race takes (default 0.5). */
  rankTransition?: number
  /** How far a bar runs past its new place on a swap, 0..1 (default 0). */
  rankOvershoot?: number
  /** How the value axis of a line race follows the data (default "fixed"). */
  yDomain?: "fixed" | "grow" | "ease"
}

/** The motion of charts without a preset. */
export const defaultChartMotion: ChartMotion = { tween: true, transition: 0.8, hold: 0.6, easing: "calm", stagger: 0, flow: "continuous", rankTransition: 0.5 }

export type ChartExportDefaults = {
  /** Formats offered first, in order. */
  formats: ("png" | "svg" | "pdf" | "csv")[]
  /** Size of an image export in CSS pixels. */
  width: number
  height: number
  /** Pixel ratio of PNG exports (3 is about 300 dpi at print size). */
  scale: number
  /** "light" always exports light, "current" the mode on screen. */
  theme: "light" | "current"
  /** Keep the source line on the image. */
  source: boolean
  /** A small credit line on the image. */
  credit: boolean
}

export type ChartStyle = {
  /** The preset this style came from, if any. */
  preset?: ChartPreset
  tone: ChartTone
  /** Width of lines in pixels. */
  strokeWidth: number
  /** Corner radius of bars in pixels; rings of radial charts take 2 more. */
  radius: number
  /** Corner radius of pie slices in pixels. */
  sliceRadius: number
  /** Grid lines across the value axis, both ways, or none. */
  grid: "value" | "both" | "none"
  gridDashed: boolean
  /** Opacity of the grid lines, from 0 to 1. */
  gridOpacity: number
  /** Base lines of the axes. */
  axisLine: "none" | "index" | "both"
  /** Tick marks next to the axis labels. */
  tickLine: boolean
  /** Show the value axis; `undefined` keeps the default of each chart. */
  valueAxis?: boolean
  /** About how many ticks the value axis gets; `undefined` lets Recharts choose. */
  tickCount?: number
  /** Size of axis and value labels in pixels. */
  fontSize: number
  /** Digits of equal width, so numbers line up. */
  tabularNumbers: boolean
  /** Room around the plot. */
  density: "compact" | "comfortable" | "spacious"
  /** Markers on every point of lines, so series stay apart in print. */
  dots: boolean
  /** Write values on bars and slices; `undefined` keeps the default of each chart. */
  valueLabels?: boolean
  /** "plain" as the browser writes numbers, "compact" as 1.2K, "exact" with grouping and at most 2 decimals. */
  numberFormat: "plain" | "compact" | "exact"
  /** Where the legend goes; "none" hides it; `undefined` keeps the default of each chart. */
  legend?: "top" | "bottom" | "none"
  /** "all" colours every series; "highlight" keeps the first series in colour and puts the rest in grey. */
  palette: "all" | "highlight"
  /** Areas filled flat or with a gradient towards the baseline. */
  areaFill: "flat" | "gradient"
  /** Opacity of area fills; `undefined` keeps the default of each chart. */
  areaOpacity?: number
  /** "emphasis": thicker error bars with wide caps in the text colour, as journals print them. */
  errorBars: "standard" | "emphasis"
  /** Recharts' entry animation; `false` for none, `undefined` for Recharts' own. */
  animation?: { duration: number; easing: ChartEasing } | false
  /** How animated charts move; `undefined` takes `defaultChartMotion`. Read it with `chartMotion(style)`. */
  motion?: ChartMotion
  /** Size of the title above the chart. */
  titleSize: "sm" | "md" | "lg"
  /** What an export of this chart starts with. */
  export: ChartExportDefaults
}

/** The library default: the charts as they look without a preset. */
export const defaultChartStyle: ChartStyle = {
  tone: "neutral",
  strokeWidth: 2,
  radius: 6,
  sliceRadius: 0,
  grid: "value",
  gridDashed: false,
  gridOpacity: 1,
  axisLine: "none",
  tickLine: false,
  fontSize: 12,
  tabularNumbers: false,
  density: "comfortable",
  dots: false,
  numberFormat: "plain",
  palette: "all",
  areaFill: "flat",
  errorBars: "standard",
  titleSize: "md",
  export: { formats: ["png", "svg"], width: 1200, height: 675, scale: 2, theme: "current", source: true, credit: false },
}

/** Each purpose at its own tone. Tune with screenshots of the docs page "Style presets". */
export const presetStyles: Record<ChartPreset, ChartStyle> = {
  // a journal figure: thin lines, square corners, axes with ticks, faint grid, markers, exact numbers, no motion
  research: {
    preset: "research",
    tone: "serious",
    strokeWidth: 1.25,
    radius: 0,
    sliceRadius: 0,
    grid: "value",
    gridDashed: true,
    gridOpacity: 0.6,
    axisLine: "both",
    tickLine: true,
    valueAxis: true,
    tickCount: 6,
    fontSize: 11,
    tabularNumbers: true,
    density: "compact",
    dots: true,
    valueLabels: false,
    numberFormat: "exact",
    legend: "top",
    palette: "all",
    areaFill: "flat",
    areaOpacity: 0.15,
    errorBars: "emphasis",
    animation: false,
    motion: { tween: false, transition: 0, hold: 1.2, easing: "linear", stagger: 0, flow: "stepped" },
    titleSize: "sm",
    export: { formats: ["svg", "pdf", "png"], width: 1050, height: 700, scale: 3, theme: "light", source: true, credit: false },
  },
  // a board slide: value labels instead of a value axis, compact numbers, calm motion
  business: {
    preset: "business",
    tone: "neutral",
    strokeWidth: 2,
    radius: 4,
    sliceRadius: 2,
    grid: "value",
    gridDashed: false,
    gridOpacity: 0.8,
    axisLine: "index",
    tickLine: false,
    valueAxis: false,
    tickCount: 5,
    fontSize: 12,
    tabularNumbers: true,
    density: "compact",
    dots: false,
    valueLabels: true,
    numberFormat: "compact",
    legend: "top",
    palette: "all",
    areaFill: "flat",
    areaOpacity: 0.2,
    errorBars: "standard",
    animation: { duration: 450, easing: "ease-out" },
    motion: { tween: true, transition: 0.7, hold: 0.8, easing: "calm", stagger: 0, flow: "continuous", rankTransition: 0.7 },
    titleSize: "md",
    export: { formats: ["png", "csv"], width: 1600, height: 900, scale: 2, theme: "current", source: true, credit: false },
  },
  // a social post: bold lines, round corners, gradients, few labels, big type, lively motion
  marketing: {
    preset: "marketing",
    tone: "playful",
    strokeWidth: 3,
    radius: 12,
    sliceRadius: 8,
    grid: "none",
    gridDashed: false,
    gridOpacity: 0.5,
    axisLine: "none",
    tickLine: false,
    valueAxis: false,
    tickCount: 3,
    fontSize: 13,
    tabularNumbers: false,
    density: "spacious",
    dots: false,
    valueLabels: true,
    numberFormat: "compact",
    legend: "bottom",
    palette: "all",
    areaFill: "gradient",
    areaOpacity: 0.5,
    errorBars: "standard",
    animation: { duration: 900, easing: "ease-out" },
    motion: { tween: true, transition: 0.9, hold: 0.5, easing: "lively", stagger: 0.25, flow: "continuous", rankTransition: 0.5, rankOvershoot: 0.35, yDomain: "ease" },
    titleSize: "lg",
    export: { formats: ["png"], width: 1080, height: 1350, scale: 2, theme: "current", source: false, credit: true },
  },
  // a news graphic: takeaway title, one highlight colour and grey context, light dashed grid, source line
  editorial: {
    preset: "editorial",
    tone: "neutral",
    strokeWidth: 2,
    radius: 1,
    sliceRadius: 0,
    grid: "value",
    gridDashed: true,
    gridOpacity: 0.8,
    axisLine: "index",
    tickLine: false,
    valueAxis: true,
    tickCount: 4,
    fontSize: 12,
    tabularNumbers: true,
    density: "comfortable",
    dots: false,
    valueLabels: false,
    numberFormat: "compact",
    legend: "top",
    palette: "highlight",
    areaFill: "flat",
    areaOpacity: 0.25,
    errorBars: "standard",
    animation: { duration: 600, easing: "ease-in-out" },
    motion: { tween: true, transition: 0.8, hold: 0.9, easing: "calm", stagger: 0, flow: "stepped", rankTransition: 1 },
    titleSize: "lg",
    export: { formats: ["png", "svg"], width: 1200, height: 1200, scale: 2, theme: "light", source: true, credit: false },
  },
  // a live screen: dense, small type, value axis, quick updates
  dashboard: {
    preset: "dashboard",
    tone: "neutral",
    strokeWidth: 1.5,
    radius: 3,
    sliceRadius: 2,
    grid: "value",
    gridDashed: false,
    gridOpacity: 0.6,
    axisLine: "none",
    tickLine: false,
    valueAxis: true,
    tickCount: 4,
    fontSize: 11,
    tabularNumbers: true,
    density: "compact",
    dots: false,
    valueLabels: false,
    numberFormat: "compact",
    legend: "top",
    palette: "all",
    areaFill: "flat",
    areaOpacity: 0.25,
    errorBars: "standard",
    animation: { duration: 250, easing: "ease-out" },
    motion: { tween: true, transition: 0.35, hold: 0.4, easing: "quick", stagger: 0, flow: "continuous", rankTransition: 0.3 },
    titleSize: "sm",
    export: { formats: ["csv", "png"], width: 1200, height: 600, scale: 2, theme: "current", source: false, credit: false },
  },
}

const toneLevel: Record<ChartTone, number> = { serious: -1, neutral: 0, playful: 1 }
const quarter = (value: number) => Math.round(value * 4) / 4

/**
 * A style moved to another tone: each step towards playful makes lines bolder, corners rounder, type a little
 * bigger and motion livelier; each step towards serious makes lines thinner, corners squarer and stops motion.
 */
export function withTone(style: ChartStyle, tone: ChartTone): ChartStyle {
  const steps = toneLevel[tone] - toneLevel[style.tone]
  if (!steps) return style
  const corner = (value: number) =>
    steps > 0 ? Math.round(Math.max(value, 2) * 1.8 ** steps) : Math.round(value * 0.4 ** -steps)
  const duration = style.animation ? style.animation.duration : 500
  const motion = chartMotion(style)

  return {
    ...style,
    tone,
    strokeWidth: quarter(style.strokeWidth * 1.3 ** steps),
    radius: corner(style.radius),
    sliceRadius: corner(style.sliceRadius),
    fontSize: style.fontSize + (steps > 0 ? steps : 0),
    areaFill: tone === "playful" ? "gradient" : tone === "serious" ? "flat" : style.areaFill,
    animation:
      tone === "serious"
        ? false
        : tone === "playful"
          ? { duration: Math.max(800, duration), easing: "ease-out" }
          : { duration: Math.min(600, Math.max(300, duration)), easing: "ease-out" },
    motion:
      tone === "serious"
        ? { ...motion, tween: false, transition: 0, stagger: 0, flow: "stepped", rankOvershoot: 0 }
        : tone === "playful"
          ? { ...motion, tween: true, transition: Math.max(0.8, motion.transition), easing: "lively", stagger: 0.25, flow: "continuous", rankOvershoot: 0.35 }
          : { ...motion, tween: true, transition: Math.min(0.8, Math.max(0.4, motion.transition || 0.7)), easing: "calm", stagger: 0, flow: motion.flow ?? "continuous", rankOvershoot: 0 },
  }
}

/** The motion of a style, with the library default where it sets none. */
export const chartMotion = (style: Pick<ChartStyle, "motion">): ChartMotion => style.motion ?? defaultChartMotion

/** A preset at a tone (its own tone by default). */
export function presetStyle(preset: ChartPreset, tone?: ChartTone): ChartStyle {
  const style = presetStyles[preset]
  return tone ? withTone(style, tone) : style
}

/** What a provider or a chart can set: a preset, a tone and any single knob. */
export type ChartStyleInput = Partial<Omit<ChartStyle, "preset" | "tone">> & { preset?: ChartPreset; tone?: ChartTone }

/** The props every chart takes for its style. */
export type ChartStyleProps = {
  /** What the chart is for: sets line weights, grid, axes, density, numbers, labels, legend and motion. */
  preset?: ChartPreset
  /** How it feels: "serious" is thinner, squarer and still, "playful" bolder, rounder and livelier. */
  tone?: ChartTone
}

/**
 * Resolves a style. The chart's preset re-bases the style; the tone comes from the chart, else from the
 * provider, else from the preset; the provider's single knobs (your app-wide rules, say `radius: 0`) stay on top.
 */
export function resolveChartStyle(provider: ChartStyleInput | undefined, chart: ChartStyleProps = {}): ChartStyle {
  const { preset: providerPreset, tone: providerTone, ...rules } = provider ?? {}
  const preset = chart.preset ?? providerPreset
  const tone = chart.tone ?? providerTone
  const base = preset ? presetStyle(preset, tone) : tone ? withTone(defaultChartStyle, tone) : defaultChartStyle
  const ruled = Object.fromEntries(Object.entries(rules).filter(([, value]) => value !== undefined))
  return { ...base, ...ruled, export: { ...base.export, ...rules.export } }
}

const ChartStyleContext = React.createContext<ChartStyleInput | undefined>(undefined)

/**
 * Sets the style of every chart inside: a page, a report, the whole app. Nest providers to refine; the inner
 * one's values win.
 *
 *   <ChartStyleProvider preset="dashboard" tone="serious" radius={0}>…</ChartStyleProvider>
 */
export function ChartStyleProvider({ children, ...value }: ChartStyleInput & { children: React.ReactNode }) {
  const parent = React.useContext(ChartStyleContext)
  const key = JSON.stringify(value)
  const merged = React.useMemo(() => ({ ...parent, ...(JSON.parse(key) as ChartStyleInput) }), [parent, key])
  return React.createElement(ChartStyleContext.Provider, { value: merged }, children)
}

const reducedMotionQuery = "(prefers-reduced-motion: reduce)"

function subscribeReducedMotion(listener: () => void) {
  const query = window.matchMedia(reducedMotionQuery)
  query.addEventListener("change", listener)
  return () => query.removeEventListener("change", listener)
}

/** True when the visitor asked for less motion. */
export function useReducedMotion() {
  return React.useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(reducedMotionQuery).matches,
    () => false
  )
}

/** The style of one chart: provider, then its `preset` and `tone`; no motion with reduced motion. */
export function useChartStyle({ preset, tone }: ChartStyleProps = {}): ChartStyle {
  const provider = React.useContext(ChartStyleContext)
  const reduced = useReducedMotion()
  return React.useMemo(() => {
    const style = resolveChartStyle(provider, { preset, tone })
    return reduced ? { ...style, animation: false, motion: { ...chartMotion(style), tween: false, transition: 0, stagger: 0 } } : style
  }, [provider, preset, tone, reduced])
}

// ---- what the charts take from a style ----------------------------------------------------------------------------

const margins = { compact: 4, comfortable: 8, spacious: 16 } as const

/** The margin around the plot; `top` and `right` can ask for more room, for labels. */
export function chartMargin(style: ChartStyle, room: { top?: number; right?: number; bottom?: number } = {}) {
  const base = margins[style.density]
  return {
    top: Math.max(base, room.top ?? 0),
    right: Math.max(base + 4, room.right ?? 0),
    bottom: Math.max(style.density === "spacious" ? 8 : 0, room.bottom ?? 0),
    left: base + 4,
  }
}

/** Props of a `CartesianGrid`: which lines, dashed or solid, how strong. */
export function gridProps(style: ChartStyle, valueAxis: "x" | "y" = "y") {
  return {
    horizontal: style.grid === "both" || valueAxis === "y",
    vertical: style.grid === "both" || valueAxis === "x",
    strokeDasharray: style.gridDashed ? "3 3" : undefined,
    strokeOpacity: style.gridOpacity,
  }
}

/** Props of an axis: base line, tick marks and, for the value axis, the number of ticks. */
export function axisProps(style: ChartStyle, axis: "index" | "value") {
  const line = style.axisLine === "both" || (axis === "index" && style.axisLine === "index")
  return {
    axisLine: line ? { stroke: "var(--muted-foreground)", strokeOpacity: 0.7 } : false,
    tickLine: style.tickLine ? { stroke: "var(--muted-foreground)", strokeOpacity: 0.7 } : false,
    tickSize: style.tickLine ? 4 : 6,
    tickMargin: style.tickLine ? 4 : 8,
    ...(axis === "value" && style.tickCount ? { tickCount: style.tickCount } : {}),
  }
}

/** Animation props for a Recharts mark (`<Bar>`, `<Line>`, `<Pie>`, ...). */
export function animationProps(style: ChartStyle) {
  if (style.animation === false) return { isAnimationActive: false }
  if (!style.animation) return {}
  return { animationDuration: style.animation.duration, animationEasing: style.animation.easing }
}

/** Props of an `ErrorBar`. */
export function errorBarProps(style: ChartStyle, color: string) {
  return style.errorBars === "emphasis"
    ? { width: 8, strokeWidth: Math.max(1.5, style.strokeWidth), stroke: "var(--foreground)" }
    : { width: 6, strokeWidth: 1.5, stroke: color }
}

const formatters = new Map<string, (value: number) => string>()

/** The number format of a style, or `undefined` for "plain" (the chart's own default). */
export function styleFormatter(style: ChartStyle): ((value: number) => string) | undefined {
  if (style.numberFormat === "plain") return undefined
  let format = formatters.get(style.numberFormat)
  if (!format) {
    const options: Intl.NumberFormatOptions =
      style.numberFormat === "compact" ? { notation: "compact", maximumFractionDigits: 1 } : { maximumFractionDigits: 2 }
    const intl = new Intl.NumberFormat(undefined, options)
    format = (value: number) => intl.format(value)
    formatters.set(style.numberFormat, format)
  }
  return format
}

/** Whether to show the legend: the chart's own prop wins; else the style; else only with more than one series. */
export function showLegendFor(style: ChartStyle, own: boolean | undefined, series: number, fallback = false) {
  if (own !== undefined) return own
  if (style.legend === "none") return false
  if (style.legend) return series > 1
  return fallback
}

/** Grey for context series: the palette's muted role, else a mix of the muted text colour and the background. */
export const contextColor = "var(--chart-muted, color-mix(in oklab, var(--muted-foreground) 60%, var(--background)))"

type ConfigEntry = { label?: React.ReactNode; icon?: React.ComponentType; color?: string; theme?: Record<string, string> }

/**
 * The config with the palette use of the style: with "highlight" the first key keeps its colour and every other
 * key turns grey. Keys missing from the config get an entry, so the grey reaches them too.
 */
export function styledConfig<TConfig extends Record<string, ConfigEntry>>(
  config: TConfig,
  keys: readonly string[],
  style: ChartStyle
): TConfig {
  if (style.palette !== "highlight" || keys.length < 2) return config
  const next: Record<string, ConfigEntry> = { ...config }
  keys.forEach((key, position) => {
    const entry = config[key] ?? {}
    if (position === 0) {
      if (!entry.color && !entry.theme) next[key] = { ...entry, color: "var(--chart-1)" }
      return
    }
    const { theme: _theme, ...rest } = entry
    next[key] = { ...rest, color: contextColor }
  })
  return next as TConfig
}

/** Props for the chart container: type size, tabular figures and data attributes naming the style. */
export function containerProps(style: ChartStyle) {
  return {
    style: { fontSize: style.fontSize } as React.CSSProperties,
    "data-chart-preset": style.preset,
    "data-chart-tone": style.preset || style.tone !== "neutral" ? style.tone : undefined,
    tabular: style.tabularNumbers ? "tabular-nums" : "",
  }
}

/** The code of a style for a page or an app, as it would be pasted. */
export function chartStyleCode(input: ChartStyleInput) {
  const props = Object.entries(input)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => (typeof value === "string" ? `${key}="${value}"` : `${key}={${JSON.stringify(value)}}`))
  return props.length ? `<ChartStyleProvider ${props.join(" ")}>\n  …\n</ChartStyleProvider>` : "<ChartStyleProvider>\n  …\n</ChartStyleProvider>"
}

type LabelConfig = Record<string, { label?: React.ReactNode; icon?: React.ComponentType } | undefined>

/**
 * The tooltip title of a category (pass as `labelFormatter`): its label in the config, else `indexFormatter` (for
 * example a translation of the category), else the category as it is in the data.
 */
export function indexLabel(config: LabelConfig, index: string, indexFormatter?: (value: string) => string) {
  return function label(value: React.ReactNode, payload: readonly { payload?: unknown }[]) {
    const row = payload?.[0]?.payload
    const raw = row && typeof row === "object" ? (row as Record<string, unknown>)[index] : undefined
    if (raw === undefined || raw === null) return value
    const text = String(raw)
    const own = config[text]?.label
    if (own !== undefined) return own
    return indexFormatter ? indexFormatter(text) : value
  }
}

/** One entry of the legend payload Recharts passes to a legend's `content`. */
export type LegendEntry = { value?: unknown; color?: string; dataKey?: unknown; type?: string; payload?: unknown }

/**
 * The label of a legend entry: the config label of its series, or of its slice when `nameKey` names the field
 * that holds the slice name (pie, radial); else the name itself, so an entry is never blank.
 */
export function legendEntry(config: LabelConfig, entry: LegendEntry, nameKey?: string) {
  const key = String(nameKey ?? entry.dataKey ?? "value")
  const row = entry.payload && typeof entry.payload === "object" ? (entry.payload as Record<string, unknown>) : undefined
  const named = typeof row?.[key] === "string" ? (row[key] as string) : undefined
  const item = config[named ?? key] ?? config[key]
  return { key, item, label: item?.label ?? named ?? String(entry.value ?? key) }
}

/** The least height left for the plot and its axes next to a legend, in px (about half the width of a phone screen). */
export const MIN_PLOT_HEIGHT = 160

/**
 * The least height of a chart whose legend is `legendHeight` px tall: the legend plus room for the plot. A chart
 * with a fixed aspect ratio keeps it while that is taller; in a narrow card, where the legend wraps onto more lines,
 * the chart grows instead of squeezing the plot flat.
 */
export const chartMinHeight = (legendHeight: number, plotHeight = 0) => Math.ceil(legendHeight) + Math.max(MIN_PLOT_HEIGHT, Math.ceil(plotHeight))

/**
 * The least height of the plot of a chart with one bar per row (horizontal bars, pyramid, diverging): every row
 * keeps room for its name, so the axis can label each one instead of every second.
 */
export const rowsPlotHeight = (rows: number, fontSize: number) => Math.ceil(rows * (fontSize + 6))

/**
 * How many characters of a name fit `width` px at `fontSize`, by the same estimate the charts use to size their
 * label columns (0.58 of the font size per character), so a name that sized its column always fits it.
 */
export const charsThatFit = (width: number, fontSize: number) => Math.max(4, Math.floor(width / (fontSize * 0.58) + 1e-6))
