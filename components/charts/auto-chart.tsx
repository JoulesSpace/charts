"use client"

import * as React from "react"

import type { ChartConfig } from "@/components/ui/chart"
import { AreaChart } from "@/components/charts/area-chart"
import { BarChart } from "@/components/charts/bar-chart"
import type { ChartFrameProps } from "@/components/charts/chart-frame"
import { useChartMessages } from "@/components/charts/chart-messages"
import { ComposedChart } from "@/components/charts/composed-chart"
import { LineChart } from "@/components/charts/line-chart"
import { PieChart } from "@/components/charts/pie-chart"
import { RadarChart } from "@/components/charts/radar-chart"
import { RadialChart } from "@/components/charts/radial-chart"
import { ScatterChart } from "@/components/charts/scatter-chart"
import { PictogramChart } from "@/components/charts/pictogram-chart"
import { SlopeChart } from "@/components/charts/slope-chart"
import { DumbbellChart } from "@/components/charts/dumbbell-chart"
import { PyramidChart } from "@/components/charts/pyramid-chart"
import { DivergingChart } from "@/components/charts/diverging-chart"
import { formatIssue, severityOf } from "@/lib/core/catalogue"
import type { Locale } from "@/lib/core/data-types"
import type { ChartName, Intent } from "@/lib/core/define"
import { coerceRows, detectColumns, type ColumnSchema, type DetectionResult } from "@/lib/core/detect"
import { safeFields } from "@/lib/core/keys"
import { isNoFitCode, suggestCharts, type Suggestion, type SuggestResult } from "@/lib/core/rank"
import { cn } from "@/lib/utils"

export type AutoChartProps = {
  /** Rows (one object per row) or CSV text. Values may be messy: numbers as text, German formats, dates as text. */
  data: Record<string, unknown>[] | string
  /** Set the type of a column when the detection guesses wrong: `{ revenue: "currency:EUR" }`. */
  schema?: ColumnSchema | string
  /** Use this chart instead of the best fit. */
  chart?: ChartName
  /** What the chart should show: "trend", "compare", "share", ... Boosts charts made for it. */
  intent?: Intent
  /** Props for the chosen chart that replace the picked ones, such as `{ index: "region" }`. */
  chartProps?: Record<string, unknown>
  /** Show why this chart was picked, below it. */
  showReason?: boolean
  /** Show the other charts that fit, as buttons to switch. */
  showAlternatives?: boolean
  /** Language of reasons and messages; defaults to the ChartMessagesProvider, else English. */
  locale?: Locale
  /** Called with the detection and the ranking whenever they change. */
  onSuggest?: (result: { detection: DetectionResult; ranking: SuggestResult }) => void
  className?: string
} & ChartFrameProps

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

/** Label and color per drawn field (and per group of a scatter chart); keys are safe, labels the column names. */
function configFor(suggestion: Pick<Suggestion, "chart" | "props">, rows: Record<string, unknown>[], labels: Record<string, string>): ChartConfig {
  const config: ChartConfig = {}
  const props = suggestion.props
  const fields: string[] =
    suggestion.chart === "scatter"
      ? [String(props.y), String(props.x), ...(props.size ? [String(props.size)] : [])]
      : suggestion.chart === "composed"
        ? (props.series as { key: string }[]).map((s) => s.key)
        : Array.isArray(props.series)
          ? (props.series as string[])
          : []
  // the levels of a diverging chart take its own palette, from negative to positive
  const ownColors = suggestion.chart === "diverging" && fields.length > 1
  fields.forEach((field, i) => (config[field] = ownColors ? { label: labels[field] ?? field } : { label: labels[field] ?? field, color: COLORS[i % COLORS.length] }))
  if (suggestion.chart === "scatter" && props.group) {
    // group values are config keys too; scatter reads their color directly, so they keep their text
    const groups = [...new Set(rows.map((row) => String(row[String(props.group)])))]
    groups.forEach((group, i) => (config[group] = { label: group, color: COLORS[i % COLORS.length] }))
  }
  return config
}

/** A point in time from `coerceRows` (ISO text) as a short label of its granularity: "2026", "2026 Q1", "Mar 2026". */
function timeLabel(granularity: string | undefined, locale: Locale) {
  return (value: string) => {
    const date = new Date(value)
    if (!/^\d{4}-\d{2}/.test(value) || Number.isNaN(date.getTime())) return value
    const tag = locale === "de" ? "de-DE" : "en-US"
    switch (granularity) {
      case "year":
        return value.slice(0, 4)
      case "quarter":
        return `${value.slice(0, 4)} Q${Math.floor(date.getUTCMonth() / 3) + 1}`
      case "month":
        return date.toLocaleDateString(tag, { month: "short", year: "numeric", timeZone: "UTC" })
      case "week":
      case "day":
        return date.toLocaleDateString(tag, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
      default:
        return value
    }
  }
}

function renderChart(name: ChartName, props: Record<string, unknown>) {
  // the contracts guarantee the props fit; the components are generic over the row type
  const p = props as any
  switch (name) {
    case "area":
      return <AreaChart {...p} />
    case "bar":
      return <BarChart {...p} />
    case "line":
      return <LineChart {...p} />
    case "pie":
      return <PieChart {...p} />
    case "radar":
      return <RadarChart {...p} />
    case "radial":
      return <RadialChart {...p} />
    case "composed":
      return <ComposedChart {...p} />
    case "scatter":
      return <ScatterChart {...p} />
    case "pictogram":
      return <PictogramChart {...p} />
    case "slope":
      return <SlopeChart {...p} />
    case "dumbbell":
      return <DumbbellChart {...p} />
    case "pyramid":
      return <PyramidChart {...p} />
    case "diverging":
      return <DivergingChart {...p} />
  }
}

/**
 * Data in, the best chart out, with the reason shown. Detects the column types of rows or CSV text, ranks the
 * charts against their contracts, converts the values and draws the winner. Everything can be overridden:
 * `chart`, `chartProps`, `schema`.
 */
export function AutoChart({
  data,
  schema,
  chart,
  intent,
  chartProps,
  showReason = true,
  showAlternatives = true,
  locale: localeProp,
  onSuggest,
  className,
  ...frame
}: AutoChartProps) {
  const context = useChartMessages()
  const locale = localeProp ?? context.locale ?? "en"
  const [picked, setPicked] = React.useState<ChartName | undefined>(undefined)
  const wanted = picked ?? chart

  const detection = React.useMemo(() => detectColumns(data, { schema, locale }), [data, schema, locale])
  const ranking = React.useMemo(
    () => suggestCharts(detection, { locale, intent, chart: wanted, props: chartProps, limit: 4 }),
    [detection, locale, intent, wanted, chartProps]
  )
  // column names become config keys and so CSS variables: rename them to safe keys, keep the names as labels
  const best = ranking.suggestions[0]
  const safe = React.useMemo(() => safeFields(coerceRows(data, detection), best?.props ?? {}), [data, detection, best])
  const rows = safe.rows

  React.useEffect(() => {
    onSuggest?.({ detection, ranking })
  }, [detection, ranking, onSuggest])

  const csvIssues = detection.csv?.issues ?? []
  const notes = [
    ...csvIssues.map((issue) => formatIssue({ code: issue.code, severity: severityOf(issue.code), params: issue.params }, { locale }).user),
    ...detection.schemaErrors.map((issue) => issue.text),
    ...ranking.issues.filter((issue) => !isNoFitCode(issue.code)).map((issue) => formatIssue(issue, { locale }).user),
  ]

  const reason = best ? `${best.title}: ${best.reasons.join(" · ")}` : undefined
  // a time axis shows "2026" or "Mar 2026", not the ISO text the rows carry
  const indexColumn = best && typeof best.props.index === "string" ? detection.columns.find((column) => column.key === best.props.index) : undefined
  const indexFormatter = indexColumn?.type === "temporal" ? timeLabel(indexColumn.facets.granularity, locale) : undefined
  const noFit = ranking.issues.find((issue) => isNoFitCode(issue.code))

  return (
    <div data-slot="auto-chart" data-chart={best?.chart} className="flex w-full min-w-0 flex-col gap-3">
      {notes.length ? (
        <ul role="status" className="grid gap-1 text-xs text-amber-700 dark:text-amber-300">
          {notes.slice(0, 5).map((note) => (
            <li key={note}>{note}</li>
          ))}
          {notes.length > 5 ? <li>+{notes.length - 5}</li> : null}
        </ul>
      ) : null}
      {best ? (
        renderChart(best.chart, {
          ...frame,
          ...(indexFormatter ? { indexFormatter } : {}),
          ...safe.props,
          data: rows,
          config: configFor({ chart: best.chart, props: safe.props }, rows, safe.labels),
          className,
          ...(best.chart === "line" || best.chart === "area" || best.chart === "bar" || best.chart === "composed" ? { showLegend: best.fields.length > 2 } : {}),
          note: frame.note ?? (showReason ? reason : undefined),
        })
      ) : (
        <div
          role="img"
          aria-label={noFit ? formatIssue(noFit, { locale }).user : "No data"}
          data-error-code={noFit?.code}
          className={cn(
            "flex aspect-video w-full items-center justify-center rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground",
            className
          )}
        >
          {noFit ? formatIssue(noFit, { locale }).user : null}
        </div>
      )}
      {showAlternatives && ranking.suggestions.length > 1 ? (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span>{locale === "de" ? "Passt auch:" : "Also fits:"}</span>
          {ranking.suggestions.slice(1).map((suggestion) => (
            <button
              key={suggestion.chart}
              type="button"
              title={suggestion.reasons.join(" · ")}
              onClick={() => setPicked(suggestion.chart)}
              className="h-7 rounded-md border px-2 text-foreground hover:bg-muted"
            >
              {suggestion.title}
            </button>
          ))}
          {picked ? (
            <button type="button" onClick={() => setPicked(undefined)} className="h-7 rounded-md px-2 underline underline-offset-4">
              {locale === "de" ? "Beste Wahl" : "Best fit"}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
