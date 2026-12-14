"use client"

import * as React from "react"
import { useActiveTooltipDataPoints } from "recharts"

import { useChartMessages, useChartProblem, useEmptyMessage } from "@/components/charts/chart-messages"
import { ChartSkeleton, type ChartSkeletonKind } from "@/components/charts/chart-skeleton"
import { chartMinHeight, legendEntry, type LegendEntry } from "@/components/charts/chart-style"
import type { ChartConfig } from "@/components/ui/chart"
import type { ErrorOverrides, Issue } from "@/lib/core/catalogue"
import { cn } from "@/lib/utils"
import { ChartExplanationReport } from "@/lib/chart-explanation-report"

/** Text around a chart and its states, shared by every chart. */
export type ChartFrameProps = {
  /** The takeaway, as a sentence: "Mobile overtook desktop in April". Also names the chart for screen readers. */
  title?: React.ReactNode
  /** What is measured and where: "Visitors per month, 2026". */
  subtitle?: React.ReactNode
  /** Where the data comes from: "Source: Eurostat". Stays on screenshots. */
  source?: React.ReactNode
  /** A remark below the chart, for example how a value was calculated. */
  note?: React.ReactNode
  /**
   * A text alternative: what the chart shows, in a sentence or two, for screen readers. Without it the chart
   * explains itself: a summary generated from the data it draws (trend, extremes, shares).
   */
  description?: string
  /** Show the generated explanation under the chart as a "How to read this" line. */
  showExplanation?: boolean
  /** Show a placeholder in the shape of the chart while the data loads. */
  loading?: boolean
  /** Shown instead of the chart when there is nothing to draw. */
  emptyMessage?: React.ReactNode
  /**
   * Replace the message of an error code for this chart, such as `{ CHART_E_FIELD_MISSING: { user: "Data is on its way" } }`.
   * Codes and texts: docs page "Errors".
   */
  messages?: ErrorOverrides
  /**
   * A problem found outside the chart, such as a data payload that failed to load (`useChartData` sets it).
   * Shown with its catalogue message in place of the chart.
   */
  issue?: Issue
}

type FrameProps = ChartFrameProps & {
  /** The placeholder shape while `loading`. */
  kind: ChartSkeletonKind
  /** The accessible name when there is no plain-text title. */
  label: string
  /** True when the data holds nothing to draw. */
  empty: boolean
  /** What the validation of the props found; an error replaces the chart with its message. */
  issues?: readonly Issue[]
  /** Whether the chart shows a legend, so the placeholder can leave room for it. */
  legend?: boolean
  /**
   * Height of the placeholder in pixels, legend included, for charts whose height follows their rows: the
   * placeholder then takes exactly the room of the drawn chart and nothing below it moves when it appears.
   */
  skeletonHeight?: number | string
  /** The legend is drawn below the chart box, not inside it; the placeholder then adds its row below too. */
  legendBelow?: boolean
  /** The least height of the chart box, when the chart grows past 16:9 for many rows. */
  skeletonMinHeight?: number
  /** Room the chart takes below its box (the zoom brush), in pixels, so the placeholder has the same height. */
  skeletonBelow?: number
  /** Size of the title, from the style preset. */
  titleSize?: "sm" | "md" | "lg"
  /** Size classes of the chart; the placeholder and the empty state take them too. */
  className?: string
  /**
   * The generated explanation of the chart, shown with `showExplanation`; with the labels of its annotations
   * (`notes`) it is the text alternative when there is no `description`.
   */
  explanation?: { text: string; notes?: string }
  children: React.ReactNode
}

const noIssues: readonly Issue[] = []

/** Nothing to subscribe to: the value only differs between the server render and the browser. */
const noSubscription = () => () => {}

/**
 * Wraps a chart in a figure with its title, subtitle, source and note, and swaps the chart for a placeholder
 * while loading (also during the first render on the server) or a message when there is no data. Without any of these it adds nothing visible.
 */
export function ChartFrame({
  kind,
  label,
  empty,
  legend,
  skeletonHeight,
  legendBelow,
  skeletonMinHeight,
  skeletonBelow,
  title,
  subtitle,
  source,
  note,
  description: ownDescription,
  showExplanation = false,
  explanation,
  loading = false,
  emptyMessage,
  messages,
  issue,
  issues = noIssues,
  titleSize = "md",
  className,
  children,
}: FrameProps) {
  const id = React.useId()
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`
  const name = typeof title === "string" ? title : label

  // On the server and until the page is interactive there is no drawn chart yet (it needs the size of its
  // container, which only the browser knows). Show the placeholder for that moment too, instead of a gap.
  const inBrowser = React.useSyncExternalStore(
    noSubscription,
    () => true,
    () => false
  )
  const pending = loading || !inBrowser
  // generated after hydration only: numbers are formatted in the visitor's locale, which the server does not know
  const generated = inBrowser ? [explanation?.text, explanation?.notes].filter(Boolean).join(" ") : ""
  const description = ownDescription ?? (generated || undefined)
  const { locale = "en" } = useChartMessages()
  const allIssues = React.useMemo(() => (issue ? [issue, ...issues] : issues), [issue, issues])
  const problem = useChartProblem(allIssues, messages)
  const defaultEmpty = useEmptyMessage(messages)
  const emptyText = emptyMessage ?? defaultEmpty

  // a surrounding card shows the explanation in its "Explain" view
  const report = React.useContext(ChartExplanationReport)
  const reported = !pending && !empty && !problem ? (explanation?.text ?? "") : ""
  React.useEffect(() => {
    report?.(reported)
    return () => report?.("")
  }, [report, reported])

  let body: React.ReactNode = children
  if (pending) {
    body = <ChartSkeleton kind={kind} legend={legend} className={className} height={skeletonHeight} legendBelow={legendBelow} minHeight={skeletonMinHeight} below={skeletonBelow} />
  } else if (problem && problem.code !== "CHART_I_NO_ROWS") {
    // the same box as the empty state, with the message of the error; the code is there for tests and support
    body = (
      <div
        role="img"
        aria-label={`${name}: ${problem.user}`}
        data-error-code={problem.code}
        title={problem.code}
        className={cn(
          "flex aspect-video w-full items-center justify-center rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground",
          className
        )}
      >
        {problem.user}
      </div>
    )
  } else if (empty) {
    body = (
      <div
        role="img"
        aria-label={`${name}: ${typeof emptyText === "string" ? emptyText : "no data"}`}
        className={cn(
          "flex aspect-video w-full items-center justify-center rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground",
          className
        )}
      >
        {emptyText}
      </div>
    )
  }

  return (
    <figure
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : name}
      aria-describedby={description ? descriptionId : undefined}
      aria-busy={pending || undefined}
      data-slot="chart-frame"
      className="flex w-full min-w-0 flex-col gap-3"
    >
      {title || subtitle ? (
        <div className="grid gap-1">
          {title ? (
            <div
              id={titleId}
              data-slot="chart-title"
              className={cn(
                "leading-snug font-semibold text-foreground",
                titleSize === "sm" ? "text-sm" : titleSize === "lg" ? "text-lg tracking-tight" : "text-base"
              )}
            >
              {title}
            </div>
          ) : null}
          {subtitle ? (
            <div data-slot="chart-subtitle" className="text-sm text-muted-foreground">
              {subtitle}
            </div>
          ) : null}
        </div>
      ) : null}
      {description ? (
        <p id={descriptionId} className="sr-only">
          {description}
        </p>
      ) : null}
      {body}
      {showExplanation && pending ? (
        // the text is written in the browser (in the visitor's language and number format): keep two lines of
        // room for it until then, so the page below moves as little as possible when it appears
        <div aria-hidden data-slot="chart-explanation-placeholder" className="grid h-[2lh] content-center gap-2 text-sm leading-relaxed">
          <span className="h-2.5 w-full rounded-full bg-muted" />
          <span className="h-2.5 w-2/3 rounded-full bg-muted" />
        </div>
      ) : null}
      {showExplanation && explanation?.text && !pending && !empty && !problem ? (
        <p data-slot="chart-explanation" className="text-sm leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">{locale === "de" ? "So liest man das:" : "How to read this:"}</span>{" "}
          {explanation.text}
        </p>
      ) : null}
      {source || note ? (
        <figcaption className="grid gap-0.5 text-xs leading-relaxed text-muted-foreground">
          {note ? <span data-slot="chart-note">{note}</span> : null}
          {source ? <span data-slot="chart-source">{source}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  )
}

/**
 * Keeps room for the plot next to the legend: sets the least height of the chart box around the legend to
 * `chartMinHeight` of its current height, and updates it when the legend wraps onto more or fewer lines.
 */
function useLegendRoom() {
  const [list, setList] = React.useState<HTMLUListElement | null>(null)
  React.useLayoutEffect(() => {
    const box = list?.closest<HTMLElement>("[data-slot=chart]")
    if (!list || !box) return
    const update = () => {
      // a chart that needs a taller plot (one row per name) says so in `data-min-plot`
      const plot = Number(box.dataset.minPlot) || 0
      box.style.minHeight = `${chartMinHeight(list.getBoundingClientRect().height, plot)}px`
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(list)
    return () => {
      observer.disconnect()
      box.style.minHeight = ""
    }
  }, [list])
  return setList
}

/**
 * The legend of every chart: entries wrap onto more lines instead of overflowing a narrow card, and a long label
 * is cut with an ellipsis, with the full text in its title. Pass it as `content` of the Recharts `Legend`; Recharts
 * fills in `payload`. `nameKey` names the field whose value labels an entry (slices of a pie, rings of a radial).
 */
export function ChartLegendList({
  config,
  payload,
  nameKey,
  verticalAlign = "bottom",
  className,
}: {
  config: ChartConfig
  payload?: readonly LegendEntry[]
  nameKey?: string
  verticalAlign?: "top" | "middle" | "bottom"
  className?: string
}) {
  const entries = (payload ?? []).filter((entry) => entry.type !== "none")
  const list = useLegendRoom()
  if (!entries.length) return null

  return (
    <ul
      ref={list}
      data-slot="chart-legend"
      className={cn(
        "flex w-full min-w-0 flex-wrap items-center justify-center gap-x-4 gap-y-1 px-1",
        verticalAlign === "top" ? "pb-3" : "pt-3",
        className
      )}
    >
      {entries.map((entry, index) => {
        const { key, label, item } = legendEntry(config, entry, nameKey)
        const Icon = item?.icon
        const text = typeof label === "string" || typeof label === "number" ? String(label) : undefined

        return (
          <li key={`${key}-${index}`} title={text} className="flex min-w-0 max-w-full items-center gap-1.5">
            {Icon ? (
              <Icon />
            ) : (
              <span aria-hidden className="size-2 shrink-0 rounded-[2px]" style={{ backgroundColor: entry.color }} />
            )}
            <span className="min-w-0 max-w-48 truncate">{label}</span>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * A keyboard focus ring around the chart surface; Recharts makes it focusable, the shadcn container hides the outline.
 * A click focuses the surface or a layer inside it (bars, slices): no ring then, only for keyboard focus.
 */
export const chartFocusRing =
  "[&_.recharts-wrapper_:focus:not(:focus-visible)]:outline-none [&_.recharts-surface:focus-visible]:outline-solid [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:-outline-offset-2 [&_.recharts-surface:focus-visible]:outline-ring [&_.recharts-surface:focus-visible]:rounded-sm"

/**
 * Arrow keys step through the marks of a chart whose tooltip belongs to single marks (pie, scatter), where Recharts
 * has no keyboard support of its own. Spread `keyboard` on the chart container and pass `tooltip` to the tooltip.
 */
export function useKeyboardTooltip(count: number) {
  const [index, setIndex] = React.useState<number | null>(null)

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") return setIndex(null)
    if (!count || !["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key)) return
    event.preventDefault()
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1
    setIndex((current) => (current === null ? (step > 0 ? 0 : count - 1) : (current + step + count) % count))
  }

  return {
    keyboard: { onKeyDown, onBlur: () => setIndex(null) },
    tooltip: index === null ? {} : { active: true, defaultIndex: index },
  }
}

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value)

/** The rows with NaN and infinite values of `keys` replaced by `null`, so the chart leaves a gap instead of breaking. */
export function cleanRows<TData extends object>(data: readonly TData[] | null | undefined, keys: readonly string[]): TData[] {
  if (!Array.isArray(data)) return []

  return data.map((row) => {
    let copy: Record<string, unknown> | null = null
    for (const key of keys) {
      const value = (row as Record<string, unknown>)[key]
      if (typeof value === "number" && !Number.isFinite(value)) {
        copy ??= { ...(row as Record<string, unknown>) }
        copy[key] = null
      }
    }
    return (copy ?? row) as TData
  })
}

/** True when at least one row holds a finite number in one of `keys`. */
export function hasValues(data: readonly object[], keys: readonly string[]) {
  return data.some((row) => keys.some((key) => isNumber((row as Record<string, unknown>)[key])))
}

/** True when a row lacks a number in one of `keys`: a line breaks there, and a point between two gaps needs a dot. */
export function hasGaps(data: readonly object[], keys: readonly string[]) {
  return data.some((row) => keys.some((key) => !isNumber((row as Record<string, unknown>)[key])))
}

/** True when a value of `keys` is below zero. */
export function hasNegatives(data: readonly object[], keys: readonly string[]) {
  return data.some((row) =>
    keys.some((key) => {
      const value = (row as Record<string, unknown>)[key]
      return isNumber(value) && value < 0
    })
  )
}

/** Cuts a long label to `max` characters with an ellipsis; the tooltip still shows it in full. */
export function shorten(value: unknown, max = 14) {
  const text = String(value ?? "")
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

/** The accessible name of a chart without a plain-text title: its type and the labels of its series. */
export function chartLabel(type: string, labels: readonly React.ReactNode[]) {
  const names = labels.filter((label): label is string | number => typeof label === "string" || typeof label === "number")
  return names.length ? `${type}: ${names.join(", ")}` : type
}

/** The German names of the chart types in accessible names. */
const germanTypes: Record<string, string> = {
  "Area chart": "Flächendiagramm",
  "Bar chart": "Balkendiagramm",
  "Composed chart": "Kombiniertes Diagramm",
  "Diverging bar chart": "Divergierendes Balkendiagramm",
  "Line chart": "Liniendiagramm",
  "Pie chart": "Kreisdiagramm",
  "Population pyramid": "Bevölkerungspyramide",
  "Radar chart": "Netzdiagramm",
  "Radial chart": "Radialdiagramm",
  "Scatter chart": "Streudiagramm",
  "Pictogram chart": "Piktogrammdiagramm",
  "Slope chart": "Steigungsdiagramm",
  "Dumbbell chart": "Hanteldiagramm",
}

/** `chartLabel` with the type in the language of the `ChartMessagesProvider`. */
export function useChartLabel(type: string, labels: readonly React.ReactNode[]) {
  const { locale = "en" } = useChartMessages()
  return chartLabel(locale === "de" ? (germanTypes[type] ?? type) : type, labels)
}

/**
 * Select a category of a chart with a click, or with Enter or Space on the one the arrow keys point at, for linked
 * charts (one filter for several charts). `selected` mutes every other category; empty or missing mutes nothing.
 */
export type ChartSelectProps = {
  /** Called with the category (bar chart) or slice name (pie chart) that was clicked or chosen with the keyboard. */
  onSelect?: (value: string) => void
  /** The selected categories or slices: the rest is drawn faint. */
  selected?: readonly string[]
}

/** Remembers the data row the tooltip points at, so Enter can select it. Renders nothing; place it inside the chart. */
export function ChartActiveRow({ rowRef }: { rowRef: React.RefObject<object | undefined> }) {
  const points = useActiveTooltipDataPoints<object>()
  React.useEffect(() => {
    rowRef.current = points?.[0]
  }, [points, rowRef])
  return null
}

/** Opacity of a category under a selection: full when selected or when nothing is. */
export function selectOpacity(selected: readonly string[] | undefined, value: unknown) {
  return !selected?.length || selected.includes(String(value)) ? 1 : 0.25
}

/** The keyboard part of `onSelect`: Enter or Space selects the row the tooltip points at. */
export function useChartSelect(onSelect: ((value: string) => void) | undefined, key: string) {
  const rowRef = React.useRef<object | undefined>(undefined)
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!onSelect || (event.key !== "Enter" && event.key !== " ")) return
    const value = (rowRef.current as Record<string, unknown> | undefined)?.[key]
    if (value === undefined || value === null) return
    event.preventDefault()
    onSelect(String(value))
  }
  return { rowRef, onKeyDown, active: Boolean(onSelect) }
}
