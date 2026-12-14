/**
 * Reading a chart payload on the client: check it, turn it into rows, and into the props of the chart it names
 * (data, config with labels and colours, the channel props, number and date formatters from the field meta).
 * Also reads a payload that came as an Apache Arrow table, without depending on the arrow package.
 *
 * Plain TypeScript: no React, no DOM.
 */
import type { Issue } from "@/lib/core/catalogue"
import type { Locale } from "@/lib/core/data-types"
import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { CHART_NAMES, type ChartName } from "@/lib/core/define"
import { PayloadError } from "@/lib/core/payload/build"
import { parseIsoTime } from "@/lib/core/payload/time"
import { PAYLOAD_VERSION, type ChartPayload, type FieldMeta, type NumberFormat, type PayloadRow, type PayloadValue } from "@/lib/core/payload/types"

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)

/** The channel props a chart takes (`series[].key` counts as `series`). */
export function channelProps(chart: ChartName): string[] {
  return Object.values(CHART_CONTRACTS[chart].channels).map((c) => (c.prop.endsWith("[].key") ? c.prop.slice(0, -"[].key".length) : c.prop))
}

const invalid = (problem: string): Issue => ({ code: "DATA_E_PAYLOAD_INVALID", severity: "error", params: { problem } })

/** The field names of a payload's data. */
function dataFields(data: ChartPayload["data"]): string[] {
  if ("columns" in data) return Object.keys(data.columns)
  const seen = new Set<string>()
  for (const row of data.rows) for (const key of Object.keys(row)) seen.add(key)
  return [...seen]
}

/**
 * Checks the shape of a payload (what the JSON Schema says, plus: the encoding names channels of its chart and
 * fields of its data). Returns the payload, or the first problem as an issue of the error catalogue.
 */
export function checkPayload(value: unknown): { ok: true; payload: ChartPayload } | { ok: false; issue: Issue } {
  if (!isObject(value)) return { ok: false, issue: invalid(`expected an object, got ${Array.isArray(value) ? "an array" : typeof value}`) }
  if (value.version !== PAYLOAD_VERSION)
    return { ok: false, issue: { code: "DATA_E_PAYLOAD_VERSION", severity: "error", params: { found: String(value.version), supported: String(PAYLOAD_VERSION) } } }
  const chart = value.chart
  if (typeof chart !== "string" || !CHART_NAMES.includes(chart as ChartName)) return { ok: false, issue: invalid(`"chart" must be one of ${CHART_NAMES.join(", ")}`) }
  if (!isObject(value.encoding)) return { ok: false, issue: invalid(`"encoding" must be an object`) }
  const data = value.data
  if (!isObject(data) || (!Array.isArray(data.rows) && !isObject(data.columns))) return { ok: false, issue: invalid(`"data" must hold "rows" or "columns"`) }
  if (isObject(data.columns)) {
    const lengths = Object.values(data.columns).map((col) => (Array.isArray(col) ? col.length : -1))
    if (lengths.some((len) => len < 0 || len !== lengths[0])) return { ok: false, issue: invalid(`every column in "data.columns" must be an array of the same length`) }
  } else if ((data.rows as unknown[]).some((row) => !isObject(row))) return { ok: false, issue: invalid(`every row in "data.rows" must be an object`) }
  if (!isObject(value.meta) || !isObject(value.meta.fields)) return { ok: false, issue: invalid(`"meta.fields" must be an object`) }
  const payload = value as unknown as ChartPayload
  const channels = channelProps(payload.chart)
  const fields = new Set(dataFields(payload.data))
  for (const [channel, target] of Object.entries(payload.encoding)) {
    if (!channels.includes(channel)) return { ok: false, issue: invalid(`"encoding.${channel}" is no channel of the ${chart} chart (${channels.join(", ")})`) }
    const names = typeof target === "string" ? [target] : Array.isArray(target) ? target : Object.values(target)
    for (const name of names) {
      if (typeof name !== "string") return { ok: false, issue: invalid(`"encoding.${channel}" must name fields`) }
      if (fields.size && !fields.has(name)) return { ok: false, issue: invalid(`"encoding.${channel}" names "${name}", which is not in the data`) }
    }
  }
  return { ok: true, payload }
}

/** Like `checkPayload`, but throws a `PayloadError`. */
export function readPayload(value: unknown): ChartPayload {
  const checked = checkPayload(value)
  if (!checked.ok) throw new PayloadError(checked.issue.code, checked.issue.params, String(checked.issue.params.problem ?? `version ${checked.issue.params.found}`))
  return checked.payload
}

/** The payload's data as rows (columns are turned around). */
export function payloadRows(payload: ChartPayload): PayloadRow[] {
  const data = payload.data
  if ("rows" in data) return data.rows
  const keys = Object.keys(data.columns)
  const n = keys.length ? data.columns[keys[0]].length : 0
  const rows: PayloadRow[] = new Array(n)
  for (let i = 0; i < n; i++) {
    const row: PayloadRow = {}
    for (const key of keys) row[key] = data.columns[key][i] as PayloadValue
    rows[i] = row
  }
  return rows
}

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

/** A number formatter from a field's format and unit. */
export function numberFormatter(meta: FieldMeta | undefined, locale: Locale = "en"): ((value: number) => string) | undefined {
  const format: NumberFormat | undefined = meta?.format
  if (!format && !meta?.unit) return undefined
  const options: Intl.NumberFormatOptions = {}
  if (format?.style === "percent") options.style = "percent"
  if (format?.style === "currency" && format.currency) {
    options.style = "currency"
    options.currency = format.currency
  }
  if (format?.decimals !== undefined) {
    options.minimumFractionDigits = format.decimals
    options.maximumFractionDigits = format.decimals
  }
  if (format?.compact) options.notation = "compact"
  const nf = new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-US", options)
  const unit = meta?.unit && options.style !== "currency" ? ` ${meta.unit}` : ""
  return (value: number) => `${nf.format(value)}${unit}`
}

const TIME_OPTIONS: Record<string, Intl.DateTimeFormatOptions> = {
  year: { year: "numeric" },
  month: { year: "numeric", month: "short" },
  day: { month: "short", day: "numeric" },
  hour: { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" },
  minute: { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" },
  second: { hour: "2-digit", minute: "2-digit", second: "2-digit" },
}

/** A formatter for the index axis: dates at their step in the reader's language, bins as ranges. */
export function indexFormatter(payload: ChartPayload, locale: Locale = "en"): ((value: string) => string) | undefined {
  const key = payload.encoding.index ?? payload.encoding.nameKey
  if (typeof key !== "string") return undefined
  const meta = payload.meta.fields[key]
  const tag = locale === "de" ? "de-DE" : "en-US"
  const bin = payload.meta.transforms.find((t) => t.op === "bin")
  if (bin && bin.op === "bin") {
    const nf = new Intl.NumberFormat(tag, { maximumFractionDigits: 6 })
    return (value) => `${nf.format(Number(value))}–${nf.format(Number(value) + bin.step)}`
  }
  if (meta?.type !== "temporal" || !meta.granularity) return undefined
  const granularity = meta.granularity
  if (granularity === "quarter" || granularity === "week") return (value) => String(value)
  // the visible span decides how much of the date the ticks need: a year of seconds reads as months
  const rows = payloadRows(payload)
  const first = parseIsoTime(String(rows[0]?.[key] ?? ""))
  const last = parseIsoTime(String(rows[rows.length - 1]?.[key] ?? ""))
  const span = first !== undefined && last !== undefined ? last - first : 0
  const DAY = 86_400_000
  const coarse = span > 3 * 365 * DAY ? "year" : span > 60 * DAY ? "month" : span > 2 * DAY ? "day" : span > 2 * 3_600_000 ? "minute" : "second"
  const order = ["year", "month", "day", "hour", "minute", "second"]
  const step = order.indexOf(coarse) < order.indexOf(granularity) ? coarse : granularity
  const df = new Intl.DateTimeFormat(tag, { ...TIME_OPTIONS[step], timeZone: "UTC" })
  return (value) => {
    const t = parseIsoTime(String(value))
    return t === undefined ? String(value) : df.format(t)
  }
}

/** Chart props from a payload: spread them onto the chart it names. */
export type PayloadProps = {
  data: PayloadRow[]
  config: Record<string, { label?: string; color?: string }>
  valueFormatter?: (value: number) => string
  indexFormatter?: (value: string) => string
  [prop: string]: unknown
}

/**
 * The props of the payload's chart: rows, a config (labels from the field meta, colours from the meta or the
 * theme), the channels from the encoding, formatters from the field formats, and the settings in `props`.
 */
export function payloadToProps(payload: ChartPayload, options: { locale?: Locale } = {}): PayloadProps {
  const locale = options.locale ?? "en"
  const fields = payload.meta.fields
  const enc = payload.encoding
  const drawn: string[] =
    payload.chart === "scatter"
      ? ([enc.y, enc.x, enc.size].filter((key) => typeof key === "string") as string[])
      : Array.isArray(enc.series)
        ? enc.series
        : typeof enc.valueKey === "string"
          ? [enc.valueKey]
          : []
  // the levels of a diverging chart take its own palette
  const ownColors = payload.chart === "diverging" && drawn.length > 1
  const config: PayloadProps["config"] = {}
  drawn.forEach((key, i) => {
    const meta = fields[key]
    config[key] = { label: meta?.label ?? key, ...(ownColors ? {} : { color: meta?.color ?? COLORS[i % COLORS.length] }) }
  })
  const data = payloadRows(payload)
  if (payload.chart === "scatter" && typeof enc.group === "string") {
    const group = enc.group
    const groups = [...new Set(data.map((row) => String(row[group])))]
    groups.forEach((name, i) => (config[name] = { label: name, color: COLORS[i % COLORS.length] }))
  }
  const props: PayloadProps = { data, config }
  for (const [channel, target] of Object.entries(enc)) props[channel] = target
  if (payload.chart === "composed" && Array.isArray(enc.series)) props.series = enc.series.map((key) => ({ key, type: "line" }))
  const valueFormatter = numberFormatter(fields[drawn[0]], locale)
  if (valueFormatter) props.valueFormatter = valueFormatter
  const formatIndex = indexFormatter(payload, locale)
  if (formatIndex) props.indexFormatter = formatIndex
  return { ...props, ...(payload.props ?? {}) }
}

/** The part of an Apache Arrow table this reader needs (structural: no dependency on the arrow package). */
export type ArrowTableLike = {
  numRows: number
  schema: { fields: { name: string }[]; metadata: Map<string, string> | Record<string, string> }
  getChild(name: string): Iterable<unknown> | null
}

/** The metadata key under which an Arrow payload keeps everything but its data, as JSON. */
export const ARROW_PAYLOAD_KEY = "charts.payload"

/**
 * A payload sent as Arrow IPC (the Python package writes it with `to_arrow`): read the bytes with the arrow
 * package (`tableFromIPC(bytes)`) and pass the table here. Numbers come back as numbers, missing values as null.
 */
export function payloadFromArrowTable(table: ArrowTableLike): ChartPayload {
  const metadata = table.schema.metadata
  const text = metadata instanceof Map ? metadata.get(ARROW_PAYLOAD_KEY) : metadata[ARROW_PAYLOAD_KEY]
  if (!text) throw new PayloadError("DATA_E_PAYLOAD_INVALID", { problem: `the Arrow table has no "${ARROW_PAYLOAD_KEY}" metadata` }, "no payload metadata")
  const head = JSON.parse(text) as Omit<ChartPayload, "data">
  const columns: Record<string, PayloadValue[]> = {}
  for (const field of table.schema.fields) {
    // iterate (not toArray): iteration gives null for missing values, a typed array would give 0
    const values = Array.from(table.getChild(field.name) ?? [])
    columns[field.name] = values.map((v): PayloadValue => {
      if (v === undefined || v === null || (typeof v === "number" && !Number.isFinite(v))) return null
      if (typeof v === "bigint") return Number(v)
      if (typeof v === "object" && Symbol.iterator in v) {
        const pair = Array.from(v as Iterable<unknown>, Number)
        return [pair[0], pair[1]]
      }
      return v as PayloadValue
    })
  }
  return readPayload({ ...head, data: { columns } })
}
