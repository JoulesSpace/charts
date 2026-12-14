/**
 * Remix: your own CSV in a gallery chart. Detects the column types, asks the ranking for the setup of the
 * example's chart and keeps the example's look (preset, tone, orientation, stacking). When the chart does not fit
 * the data, the result carries the catalogue message and the chart the ranking would pick instead.
 */
import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { formatIssue, type Issue } from "@/lib/core/catalogue"
import { isMeasure, type Locale } from "@/lib/core/data-types"
import type { ChartName } from "@/lib/core/define"
import { coerceRows, detectColumns, type DetectionResult } from "@/lib/core/detect"
import { suggestCharts, type Suggestion } from "@/lib/core/rank"
import { blockingIssue, validateChart } from "@/lib/core/validate"

type Props = Record<string, unknown>
type Row = Record<string, unknown>

/** Props that name fields of the example's own data, or describe its numbers; they do not carry over. */
const DATA_PROPS = ["data", "config", "index", "series", "nameKey", "valueKey", "x", "y", "size", "group", "errors", "xError", "yError"]
const TEXT_PROPS = ["title", "subtitle", "source", "note", "description", "centerLabel", "centerValue"]
const UNIT_PROPS = ["valueFormatter", "rightValueFormatter", "indexFormatter", "xFormatter", "yFormatter", "max", "className"]

/** The look of an example without its data: preset, tone, orientation, stacking and the like. */
export function styleOf(props: Props): Props {
  const dropped = new Set([...DATA_PROPS, ...TEXT_PROPS, ...UNIT_PROPS])
  return Object.fromEntries(Object.entries(props).filter(([key, value]) => !dropped.has(key) && typeof value !== "function"))
}

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

/** Label and colour per drawn field, and per group of a scatter chart; slices and rings colour themselves. */
export function configFor(suggestion: Pick<Suggestion, "chart" | "props">, rows: Row[]): Record<string, { label: string; color?: string }> {
  const props = suggestion.props
  const config: Record<string, { label: string; color?: string }> = {}
  if (suggestion.chart === "scatter") {
    config[String(props.x)] = { label: String(props.x) }
    config[String(props.y)] = { label: String(props.y), color: COLORS[0] }
    if (props.size) config[String(props.size)] = { label: String(props.size) }
    if (props.group) {
      const groups = [...new Set(rows.map((row) => String(row[String(props.group)])))]
      groups.forEach((group, i) => (config[group] = { label: group, color: COLORS[i % COLORS.length] }))
    }
    return config
  }
  const fields =
    suggestion.chart === "composed"
      ? (props.series as { key: string }[]).map((s) => s.key)
      : Array.isArray(props.series)
        ? (props.series as string[])
        : []
  fields.forEach((field, i) => (config[field] = { label: field, color: COLORS[i % COLORS.length] }))
  return config
}

/** A field name that works as a CSS variable and a JS key: "Einwohner in Tsd." becomes "einwohner_in_tsd". */
function safeKey(key: string, taken: Set<string>) {
  let safe = key
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^A-Za-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase()
  if (!safe || /^[0-9]/.test(safe)) safe = `field_${safe}`
  let unique = safe
  for (let i = 2; taken.has(unique); i++) unique = `${safe}_${i}`
  taken.add(unique)
  return unique
}

const FIELD_PROPS = ["index", "nameKey", "valueKey", "x", "y", "size", "group"]

/**
 * Column names from a CSV can hold spaces, dots or umlauts; the chart colours are CSS variables named after the
 * fields (`--color-<field>`), so such names are renamed to safe ones. Labels keep the original names.
 */
function safeKeys(rows: Row[], props: Props): { rows: Row[]; props: Props; renamed: Map<string, string> } {
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))]
  const taken = new Set<string>()
  const renamed = new Map(keys.map((key) => [key, /^[A-Za-z_][A-Za-z0-9_]*$/.test(key) && !taken.has(key) ? (taken.add(key), key) : safeKey(key, taken)]))
  const name = (key: unknown) => (typeof key === "string" ? (renamed.get(key) ?? key) : key)
  const next: Props = { ...props }
  for (const prop of FIELD_PROPS) if (prop in next) next[prop] = name(next[prop])
  if (Array.isArray(next.series)) next.series = next.series.map((item) => (item && typeof item === "object" ? { ...item, key: name((item as { key: string }).key) } : name(item)))
  return {
    rows: rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [renamed.get(key) ?? key, value]))),
    props: next,
    renamed,
  }
}

/** The config with the original column names as labels. */
function withLabels(config: Record<string, { label: string; color?: string }>, original: Props, renamed: Props) {
  const labels = new Map<string, string>()
  const pair = (a: unknown, b: unknown) => typeof a === "string" && typeof b === "string" && labels.set(b, a)
  for (const prop of FIELD_PROPS) pair(original[prop], renamed[prop])
  if (Array.isArray(original.series) && Array.isArray(renamed.series))
    original.series.forEach((item, i) => pair(typeof item === "string" ? item : (item as { key: string }).key, typeof renamed.series[i] === "string" ? renamed.series[i] : (renamed.series[i] as { key: string }).key))
  return Object.fromEntries(Object.entries(config).map(([key, entry]) => [key, { ...entry, label: labels.get(key) ?? entry.label }]))
}

export type RemixResult =
  | { status: "empty"; message: string; detection: DetectionResult }
  | {
      status: "fit"
      /** Props for the example component: its look plus the new data, config and fields. */
      props: Props
      rows: Row[]
      detection: DetectionResult
      /** Why the fields were chosen, from the ranking. */
      reasons: string[]
      /** Warnings from reading the CSV and checking the props. */
      notes: string[]
    }
  | {
      status: "unfit"
      /** The catalogue message for people, and how to fix it. */
      message: string
      fix?: string
      /** The rule of the chart's contract that ruled it out, when there is one. */
      reason?: string
      /** The chart the ranking picks for this data instead. */
      best?: Suggestion
      detection: DetectionResult
    }

/** Your CSV (or rows) in the example's chart, or why it does not fit and what fits better. */
export function remix(input: string | Row[], chart: ChartName, own: Props = {}, locale: Locale = "en"): RemixResult {
  const detection = detectColumns(input, { locale })
  const empty: Issue = { code: "CHART_I_NO_ROWS", severity: "info", params: {} }
  if (!detection.rows || !detection.columns.length) return { status: "empty", message: formatIssue(empty, { locale }).user, detection }

  const ranking = suggestCharts(detection, { chart, locale, limit: 4 })
  // the ranking wants two categories or more; a single ring or slice ("78% of the goal") still fits
  if ((chart === "radial" || chart === "pie") && detection.rows === 1 && !ranking.suggestions.some((s) => s.chart === chart)) {
    const name = detection.columns.find((column) => !isMeasure(column.type))
    const value = detection.columns.find((column) => isMeasure(column.type))
    if (name && value) {
      ranking.suggestions.unshift({ chart, title: CHART_CONTRACTS[chart].title[locale], score: 0.5, props: { nameKey: name.key, valueKey: value.key }, fields: [name.key, value.key], reasons: [], summary: "" })
      ranking.issues = ranking.issues.filter((issue) => issue.code !== "DATA_W_CHART_UNFIT" && issue.code !== "DATA_E_NO_CHART_FITS")
    }
  }
  const first = ranking.suggestions[0]
  const other = ranking.suggestions.find((suggestion) => suggestion.chart !== chart)
  // "no chart fits at all" says more than "this chart does not fit"
  const unfit = ranking.issues.find((issue) => issue.code === "DATA_E_NO_CHART_FITS") ?? ranking.issues.find((issue) => issue.code === "DATA_W_CHART_UNFIT")

  if (unfit || !first || first.chart !== chart) {
    const issue = unfit ?? { code: "DATA_W_CHART_UNFIT" as const, severity: "warning" as const, params: { chart, best: other?.chart ?? "-" } }
    const text = formatIssue(issue, { locale })
    return {
      status: "unfit",
      message: text.user,
      fix: text.fix,
      reason: ranking.rejected.find((rejection) => rejection.chart === chart)?.reason,
      best: first && first.chart !== chart ? first : other,
      detection,
    }
  }

  const { rows, props: fields } = safeKeys(coerceRows(input, detection), first.props)
  const props: Props = { ...styleOf(own), ...fields, data: rows }
  props.config = withLabels(configFor({ chart, props: fields }, rows), first.props, fields)
  const issues = validateChart(CHART_CONTRACTS[chart], props)
  const blocking = blockingIssue(issues)
  if (blocking) {
    const text = formatIssue(blocking, { locale })
    return { status: "unfit", message: text.user, fix: text.fix, best: other, detection }
  }

  const notes = [
    ...(detection.csv?.issues ?? []).map((issue) => formatIssue({ code: issue.code, severity: "warning", params: issue.params }, { locale }).user),
    ...issues.filter((issue) => issue.severity === "warning").map((issue) => formatIssue(issue, { locale }).user),
  ]
  const reasons = first.reasons.filter((reason) => reason !== "Chosen by you." && reason !== "Von Ihnen gewählt.")
  return { status: "fit", props, rows, detection, reasons, notes: [...new Set(notes)] }
}

/** A value as it is written in code: `{ month: "Jan", sales: 12 }`. */
function toSource(value: unknown, indent = ""): string {
  if (Array.isArray(value)) {
    if (value.every((item) => item && typeof item === "object")) return `[\n${value.map((item) => `${indent}  ${toSource(item, `${indent}  `)},`).join("\n")}\n${indent}]`
    return `[${value.map((item) => toSource(item, indent)).join(", ")}]`
  }
  if (value && typeof value === "object") {
    const fields = Object.entries(value)
      .filter(([, field]) => field !== undefined)
      .map(([key, field]) => `${/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)}: ${toSource(field, indent)}`)
    return `{ ${fields.join(", ")} }`
  }
  return JSON.stringify(value) ?? "null"
}

/** A prop as it is written in JSX. */
function attribute(prop: string, value: unknown) {
  if (value === true) return prop
  if (typeof value === "string") return `${prop}=${JSON.stringify(value)}`
  return `${prop}={${toSource(value, "      ")}}`
}

/** Code for a remix: one file with the rows, the config and the chart, ready to paste into a project. */
export function remixCode(chart: ChartName, props: Props): string {
  const contract = CHART_CONTRACTS[chart]
  const { data, config, ...rest } = props
  const attributes = Object.entries(rest)
    .filter(([, value]) => value !== undefined && value !== false && value !== "" && typeof value !== "function")
    .map(([prop, value]) => `      ${attribute(prop, value)}`)
  return `"use client"

import { ${contract.component} } from "@/components/charts/${contract.registry}"
import { type ChartConfig } from "@/components/ui/chart"

const data = ${toSource(data ?? [])}

const config = ${toSource(config ?? {})} satisfies ChartConfig

export function My${contract.component}() {
  return (
    <${contract.component}
      data={data}
      config={config}
${attributes.join("\n")}
    />
  )
}
`
}
