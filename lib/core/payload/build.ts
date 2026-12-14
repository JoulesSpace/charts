/**
 * The payload builder: raw rows or columns in, a small chart payload out. Runs anywhere TypeScript runs (a server,
 * an edge function, a worker, the browser) and does what a chart should not do with a million rows:
 *
 *   1. sort by the index (points in time, numbers) and cut out the requested window (one point beyond each edge,
 *      so the line runs to the border),
 *   2. round points in time down to a calendar unit (`timeUnit`) or cut numbers into bins (`bin`),
 *   3. aggregate per index value (`aggregate`: sum, mean, median, min, max, count, first, last),
 *   4. turn a long table into one series per category (`groupBy`, at most `maxSeries`, the rest as "Others"),
 *   5. keep the largest categories (`topN`, the rest as "Others"),
 *   6. sort (`sort`),
 *   7. thin out long series to `points` (`downsample`: LTTB, min-max, bucket means with an envelope, stride),
 *   8. write rows or columns with the type, label, unit and format of every field, the steps taken and the
 *      count, sum, min, max and mean of every measure over all the rows that went in.
 *
 * The Python package (`charts.build_payload`) follows the same steps with the same arithmetic; shared fixtures in
 * `tests/payload-fixtures/` keep the two identical.
 */
import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import type { ErrorCode, IssueParams } from "@/lib/core/catalogue"
import { closest, type DataType, type TemporalGranularity } from "@/lib/core/data-types"
import { CHART_NAMES, type ChartName } from "@/lib/core/define"
import { safeKey } from "@/lib/core/keys"
import { meanBuckets, seriesIndices, strideIndices } from "@/lib/core/payload/downsample"
import { floorTime, formatTime, isTimeLike, timeGranularity, timeValue } from "@/lib/core/payload/time"
import {
  AGGREGATES,
  DOWNSAMPLE_METHODS,
  PAYLOAD_SCHEMA_URL,
  PAYLOAD_VERSION,
  type Aggregate,
  type AggregateFn,
  type ChartPayload,
  type DownsampleMethod,
  type FieldMeta,
  type IndexValue,
  type PayloadEncoding,
  type PayloadValue,
  type SortOrder,
  type Transform,
} from "@/lib/core/payload/types"

export const BUILDER_VERSION = "0.1.0"
export const GENERATOR = `charts-ts ${BUILDER_VERSION}`

/** Rows (one object per row) or columns (one array or typed array per field). */
export type BuildInput = readonly Record<string, unknown>[] | Record<string, ArrayLike<unknown>>

export type BuildOptions = {
  chart: ChartName
  /** Index charts (line, area, bar, ...): the category or time field and the value fields. */
  index?: string
  series?: string | readonly (string | { key: string })[]
  /** Pie, radial, pictogram: the name and the value field. */
  nameKey?: string
  valueKey?: string
  /** Scatter: the two positions, the point size and a category for the colour. */
  x?: string
  y?: string
  size?: string
  group?: string
  /** Uncertainty per series, `{ seriesKey: errorField }` (kept as it is when nothing is aggregated). */
  errors?: Record<string, string>
  /** A long table: one series per value of this field (needs one value field, or `aggregate: "count"`). */
  groupBy?: string
  /** At most this many series from `groupBy`; the rest are added up as "Others". */
  maxSeries?: number
  aggregate?: AggregateFn
  /** Round points in time down to this unit, then aggregate (default sum). */
  timeUnit?: TemporalGranularity
  /** Cut a numeric index into bins of equal width (default 20 bins, count per bin). */
  bin?: boolean | { step?: number; maxBins?: number }
  /** Keep the largest categories; the rest become one "Others" row (`others: false` drops them). */
  topN?: number | { n: number; others?: string | false; by?: string }
  sort?: SortOrder
  /** The visible part of the index axis; the payload covers it at full detail for its size. */
  window?: readonly [IndexValue, IndexValue] | null
  /** Most rows a long series keeps (default 1000). */
  points?: number
  /** How to thin out a long series; default LTTB for line, area and composed charts, stride for scatter. */
  downsample?: DownsampleMethod | false | { method: DownsampleMethod; envelope?: boolean }
  /** `rows` (default) or `columns`. */
  layout?: "rows" | "columns"
  /** Type, label, unit, format or colour per field (by the input name). */
  fields?: Record<string, Partial<FieldMeta>>
  /** Count, sum, min, max and mean of every measure (default true). */
  aggregates?: boolean
  /** Round measures to this many decimals. */
  digits?: number
  /** Chart settings that travel with the data (title, source, curve, ...). */
  props?: Record<string, unknown>
  /** Label of the merged rest (default "Others"). */
  othersLabel?: string
}

/** A builder or reader problem with a code of the error catalogue. */
export class PayloadError extends Error {
  code: ErrorCode
  params: IssueParams
  constructor(code: ErrorCode, params: IssueParams, message: string) {
    super(`${code}: ${message}`)
    this.name = "PayloadError"
    this.code = code
    this.params = params
  }
}

const optionError = (option: string, problem: string) => new PayloadError("DATA_E_PAYLOAD_OPTION", { option, problem }, `${option}: ${problem}`)

// ---- input --------------------------------------------------------------------------------------------------------

type Columns = { columns: Record<string, ArrayLike<unknown>>; n: number }

function toColumns(input: BuildInput): Columns {
  if (Array.isArray(input)) {
    const rows = input as readonly Record<string, unknown>[]
    const keys: string[] = []
    const seen = new Set<string>()
    for (const row of rows) for (const key of Object.keys(row)) if (!seen.has(key)) seen.add(key), keys.push(key)
    const columns: Record<string, unknown[]> = {}
    for (const key of keys) columns[key] = rows.map((row) => row[key])
    return { columns, n: rows.length }
  }
  if (input && typeof input === "object") {
    const columns = input as Record<string, ArrayLike<unknown>>
    const lengths = Object.values(columns).map((col) => col.length)
    const n = lengths.length ? lengths[0] : 0
    if (lengths.some((len) => len !== n)) throw optionError("data", "every column must have the same length")
    return { columns, n }
  }
  throw new PayloadError("CHART_E_DATA_NOT_ARRAY", { chart: "payload", found: typeof input }, "data must be rows or columns")
}

const isMissing = (v: unknown) => v === null || v === undefined || v === "" || (typeof v === "number" && !Number.isFinite(v))
const isPair = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && typeof v[0] === "number" && typeof v[1] === "number"

/**
 * The basic type of a field, the same in TypeScript and Python: yes/no, number, point in time (Date or ISO text),
 * else category; empty fields are unknown. Numbers written as text stay categories: parse them first.
 */
export function fieldType(values: ArrayLike<unknown>): DataType {
  if (ArrayBuffer.isView(values)) return "quantitative"
  let total = 0
  let numbers = 0
  let times = 0
  let flags = 0
  for (let i = 0; i < values.length; i++) {
    const v = values[i]
    if (isMissing(v)) continue
    total++
    if (typeof v === "boolean") flags++
    else if (typeof v === "number" || isPair(v)) numbers++
    else if (isTimeLike(v)) times++
  }
  if (total === 0) return "unknown"
  if (flags === total) return "boolean"
  if (numbers === total) return "quantitative"
  if (times === total) return "temporal"
  return "nominal"
}

/** A value as text for a category, the same in both languages (integers without ".0", true/false lower case). */
export function textOf(v: unknown): string {
  if (typeof v === "string") return v
  if (typeof v === "boolean") return v ? "true" : "false"
  if (v instanceof Date) return v.toISOString()
  return String(v)
}

const MEASURE_TYPES: readonly DataType[] = ["quantitative", "currency", "percent", "duration"]
const ORDERED_TYPES: readonly DataType[] = ["temporal", ...MEASURE_TYPES]

// ---- roles --------------------------------------------------------------------------------------------------------

type Roles = { dim: string; dimProp: string; measures: string[]; measureProp: string; extras: { key: string; prop: string }[] }

const NAME_CHARTS: readonly ChartName[] = ["pie", "radial", "pictogram"]
const LTTB_CHARTS: readonly ChartName[] = ["line", "area", "composed"]

function seriesList(series: BuildOptions["series"]): string[] {
  if (series === undefined) return []
  if (typeof series === "string") return [series]
  return series.map((item) => (typeof item === "string" ? item : item.key))
}

function rolesOf(o: BuildOptions, columns: Record<string, ArrayLike<unknown>>, types: (key: string) => DataType): Roles {
  if (o.chart === "scatter") {
    if (!o.x || !o.y) throw optionError(o.x ? "y" : "x", "a scatter chart needs `x` and `y`")
    const extras = [
      ...(o.group ? [{ key: o.group, prop: "group" }] : []),
      ...(o.errors ? Object.values(o.errors).map((key) => ({ key, prop: "error" })) : []),
    ]
    return { dim: o.x, dimProp: "x", measures: [o.y, ...(o.size ? [o.size] : [])], measureProp: "y", extras }
  }
  if (NAME_CHARTS.includes(o.chart)) {
    const dim = o.nameKey ?? o.index
    if (!dim) throw optionError("nameKey", `a ${o.chart} chart needs \`nameKey\``)
    const value = o.valueKey ?? seriesList(o.series)[0]
    return { dim, dimProp: "nameKey", measures: value ? [value] : [], measureProp: "valueKey", extras: [] }
  }
  if (!o.index) throw optionError("index", `a ${o.chart} chart needs \`index\``)
  let measures = seriesList(o.series)
  if (!measures.length && o.aggregate !== "count") {
    // every number field that has no other role
    measures = Object.keys(columns).filter((key) => key !== o.index && key !== o.groupBy && !Object.values(o.errors ?? {}).includes(key) && MEASURE_TYPES.includes(types(key)))
  }
  const extras = o.errors ? Object.values(o.errors).map((key) => ({ key, prop: "error" })) : []
  return { dim: o.index, dimProp: "index", measures, measureProp: "series", extras }
}

// ---- aggregation --------------------------------------------------------------------------------------------------

type Acc = { sum: number; count: number; min: number; max: number; first: number; last: number; values: number[] | null }

const newAcc = (median: boolean): Acc => ({ sum: 0, count: 0, min: Infinity, max: -Infinity, first: Number.NaN, last: Number.NaN, values: median ? [] : null })

function addTo(acc: Acc, v: number) {
  if (v !== v) return
  acc.sum += v
  if (acc.count === 0) acc.first = v
  acc.count++
  acc.last = v
  if (v < acc.min) acc.min = v
  if (v > acc.max) acc.max = v
  acc.values?.push(v)
}

function merge(into: Acc, from: Acc) {
  if (from.count === 0) return
  if (into.count === 0) into.first = from.first
  into.sum += from.sum
  into.count += from.count
  into.last = from.last
  if (from.min < into.min) into.min = from.min
  if (from.max > into.max) into.max = from.max
  if (into.values && from.values) into.values.push(...from.values)
}

function result(acc: Acc | undefined, fn: AggregateFn): number | null {
  if (fn === "count") return acc ? acc.count : 0
  if (!acc || acc.count === 0) return null
  switch (fn) {
    case "sum":
      return acc.sum
    case "mean":
      return acc.sum / acc.count
    case "min":
      return acc.min
    case "max":
      return acc.max
    case "first":
      return acc.first
    case "last":
      return acc.last
    case "median": {
      const sorted = [...(acc.values ?? [])].sort((a, b) => a - b)
      const mid = Math.floor(sorted.length / 2)
      return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
    }
  }
}

/** A step for about `maxBins` bins: 1, 2 or 5 times a power of ten. */
export function niceStep(span: number, maxBins: number): number {
  if (!(span > 0)) return 1
  const raw = span / Math.max(1, maxBins)
  const power = Math.pow(10, Math.floor(Math.log10(raw)))
  for (const m of [1, 2, 5, 10]) if (raw <= m * power) return m * power
  return 10 * power
}

// ---- the working table --------------------------------------------------------------------------------------------

/** One output column; `get(i)` reads row i of the working table. */
type Col = { name: string; out: string; role: "measure" | "extra" | "range"; meta: FieldMeta; get: (i: number) => PayloadValue }

type Work = { n: number; x: Float64Array | null; keys: string[] | null; cols: Col[]; others: number }

const numberOf = (v: PayloadValue): number => (typeof v === "number" ? v : Number.NaN)

function roundTo(digits: number | undefined) {
  if (digits === undefined) return (v: number) => v
  const f = Math.pow(10, digits)
  return (v: number) => Math.round(v * f) / f
}

function outValue(v: unknown): PayloadValue {
  if (v === null || v === undefined) return null
  if (typeof v === "number") return Number.isFinite(v) ? v : null
  if (typeof v === "boolean" || typeof v === "string") return v
  if (isPair(v)) return [v[0], v[1]]
  if (v instanceof Date) return v.toISOString()
  return String(v)
}

/** Builds a chart payload from rows or columns. Throws a `PayloadError` with a catalogue code on bad options. */
export function buildPayload(input: BuildInput, options: BuildOptions): ChartPayload {
  const o = options
  if (!CHART_NAMES.includes(o.chart)) throw optionError("chart", `unknown chart "${String(o.chart)}"; one of ${CHART_NAMES.join(", ")}`)
  if (o.aggregate && !AGGREGATES.includes(o.aggregate)) throw optionError("aggregate", `one of ${AGGREGATES.join(", ")}`)
  const { columns, n: sourceRows } = toColumns(input)
  const fieldsIn = Object.keys(columns)
  const typeCache = new Map<string, DataType>()
  const typeOf = (key: string): DataType => {
    let t = typeCache.get(key)
    if (!t) {
      t = o.fields?.[key]?.type ?? fieldType(columns[key])
      typeCache.set(key, t)
    }
    return t
  }
  const roles = rolesOf(o, columns, typeOf)
  const missing = (prop: string, field: string) => {
    if (field in columns) return
    throw new PayloadError(
      "CHART_E_FIELD_MISSING",
      { chart: o.chart, prop, field, fields: fieldsIn.join(", "), suggestion: closest(field, fieldsIn) },
      `${prop} is "${field}", but the data has no such field (fields: ${fieldsIn.join(", ")})`
    )
  }
  missing(roles.dimProp, roles.dim)
  for (const m of roles.measures) missing(roles.measureProp, m)
  for (const e of roles.extras) missing(e.prop, e.key)
  if (o.groupBy) missing("groupBy", o.groupBy)

  const dimType = typeOf(roles.dim)
  const ordered = ORDERED_TYPES.includes(dimType)
  const temporal = dimType === "temporal"
  const transforms: Transform[] = []
  const round = roundTo(o.digits)
  const othersLabel = o.othersLabel ?? "Others"

  // ---- 1. index values, sort, window
  const dimCol = columns[roles.dim]
  let order: Int32Array
  let xs: Float64Array | null = null
  let extent: [number, number] | undefined
  let source: { granularity: TemporalGranularity; withMs: boolean } | undefined
  if (ordered) {
    const all = new Float64Array(sourceRows)
    let valid = 0
    let sorted = true
    let prev = -Infinity
    for (let i = 0; i < sourceRows; i++) {
      const raw = dimCol[i]
      const v = temporal ? (timeValue(raw) ?? Number.NaN) : typeof raw === "number" ? raw : Number.NaN
      all[i] = v
      if (v === v) {
        valid++
        if (v < prev) sorted = false
        prev = v
      }
    }
    order = new Int32Array(valid)
    let k = 0
    for (let i = 0; i < sourceRows; i++) if (all[i] === all[i]) order[k++] = i
    if (!sorted) order.sort((a, b) => all[a] - all[b] || a - b)
    xs = all
    if (valid) extent = [all[order[0]], all[order[valid - 1]]]
    if (temporal) source = timeGranularity(all)
  } else {
    const kept: number[] = []
    for (let i = 0; i < sourceRows; i++) if (!isMissing(dimCol[i])) kept.push(i)
    order = Int32Array.from(kept)
  }

  const parseIndex = (v: IndexValue): number => {
    const t = temporal ? timeValue(v) : typeof v === "number" ? v : Number(v)
    if (t === undefined || !Number.isFinite(t)) throw optionError("window", `"${String(v)}" is not a position on the index axis`)
    return t
  }
  let windowOut: [number, number] | undefined
  if (o.window && ordered && xs) {
    let from = parseIndex(o.window[0])
    let to = parseIndex(o.window[1])
    if (from > to) [from, to] = [to, from]
    const x = xs
    // first position at or after `from`, last at or before `to`, plus one beyond each edge
    let lo = 0
    let hi = order.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (x[order[mid]] < from) lo = mid + 1
      else hi = mid
    }
    let end = lo
    hi = order.length
    while (end < hi) {
      const mid = (end + hi) >> 1
      if (x[order[mid]] <= to) end = mid + 1
      else hi = mid
    }
    const start = Math.max(0, lo - 1)
    const stop = Math.min(order.length, end + 1)
    order = order.slice(start, stop)
    windowOut = [from, to]
    const asText = (v: number) => (temporal && source ? formatTime(v, source.granularity, source.withMs) : v)
    transforms.push({ op: "window", field: roles.dim, from: asText(from), to: asText(to), rows: order.length })
  } else if (o.window && !ordered) {
    throw optionError("window", "needs an index of numbers or points in time")
  }

  // ---- precomputed aggregates over every row in the window
  const aggregates: Record<string, Aggregate> = {}
  const measureAccs = roles.measures.map(() => newAcc(false))
  for (const i of order) {
    for (let m = 0; m < roles.measures.length; m++) {
      const v = columns[roles.measures[m]][i]
      if (typeof v === "number") addTo(measureAccs[m], v)
    }
  }

  // ---- keys
  const taken = new Set<string>()
  const keyFor = (name: string) => safeKey(name, taken)
  const dimOut = keyFor(roles.dim)
  const fieldMeta = (name: string, type: DataType): FieldMeta => {
    const given = o.fields?.[name] ?? {}
    const meta: FieldMeta = { type: given.type ?? type }
    if (given.label !== undefined) meta.label = given.label
    if (given.unit !== undefined) meta.unit = given.unit
    if (given.format !== undefined) meta.format = given.format
    if (given.color !== undefined) meta.color = given.color
    return meta
  }
  const labelled = (meta: FieldMeta, name: string, out: string): FieldMeta => (meta.label === undefined && name !== out ? { ...meta, label: name } : meta)

  // ---- 2-5. buckets, aggregation, pivot, top-N
  const binOption = o.bin === true ? {} : o.bin || undefined
  if (o.timeUnit && !temporal) throw optionError("timeUnit", "needs an index of points in time")
  if (binOption && (!ordered || temporal)) throw optionError("bin", "needs an index of numbers")
  const topN = typeof o.topN === "number" ? { n: o.topN } : o.topN
  if (topN && ordered) throw optionError("topN", "works on categories; use `window` or `downsample` for an axis of numbers or time")
  const grouping = Boolean(o.aggregate || o.timeUnit || binOption || o.groupBy || topN)
  if (o.groupBy && roles.measures.length > 1) throw optionError("groupBy", "takes one value field (or `aggregate: \"count\"`)")

  let work: Work
  let granularity = source?.granularity ?? "day"
  const withMs = source?.withMs ?? false

  if (!grouping) {
    const x = xs
    const cols: Col[] = []
    for (let m = 0; m < roles.measures.length; m++) {
      const name = roles.measures[m]
      const col = columns[name]
      const out = keyFor(name)
      cols.push({ name, out, role: "measure", meta: labelled(fieldMeta(name, typeOf(name)), name, out), get: (i) => {
        const v = outValue(col[order[i]])
        return typeof v === "number" ? round(v) : v
      } })
    }
    for (const extra of roles.extras) {
      if (cols.some((c) => c.name === extra.key)) continue
      const col = columns[extra.key]
      const out = keyFor(extra.key)
      cols.push({ name: extra.key, out, role: "extra", meta: labelled(fieldMeta(extra.key, typeOf(extra.key)), extra.key, out), get: (i) => outValue(col[order[i]]) })
    }
    const keys = ordered ? null : Array.from(order, (i) => textOf(dimCol[i]))
    const xw = x ? Float64Array.from(order, (i) => x[i]) : null
    work = { n: order.length, x: xw, keys, cols, others: -1 }
  } else {
    const fn: AggregateFn = o.aggregate ?? (binOption ? "count" : "sum")
    const median = fn === "median"
    const counting = roles.measures.length === 0
    if (counting && fn !== "count") throw optionError("series", "no value field; name one, or use `aggregate: \"count\"`")
    const x = xs
    // index key per row
    let step = 0
    let binStart = 0
    if (binOption && extent) {
      step = binOption.step ?? niceStep(extent[1] - extent[0], binOption.maxBins ?? 20)
      if (!(step > 0)) throw optionError("bin", "`step` must be above zero")
      binStart = Math.floor(extent[0] / step) * step
    }
    const unit = o.timeUnit
    const dimKey = (i: number): number | string => {
      if (!x) return textOf(dimCol[i])
      const v = x[i]
      if (unit) return floorTime(v, unit)
      if (step) return binStart + Math.floor((v - binStart) / step) * step
      return v
    }
    const groupCol = o.groupBy ? columns[o.groupBy] : null
    const measureCols = roles.measures.map((m) => columns[m])
    const nAcc = counting ? 1 : measureCols.length
    // dim key -> group key -> accumulators
    const groups = new Map<number | string, Map<string, Acc[]>>()
    const groupTotals = new Map<string, number>()
    for (const i of order) {
      const key = dimKey(i)
      let byGroup = groups.get(key)
      if (!byGroup) groups.set(key, (byGroup = new Map()))
      const g = groupCol ? (isMissing(groupCol[i]) ? null : textOf(groupCol[i])) : ""
      if (g === null) continue
      let accs = byGroup.get(g)
      if (!accs) {
        byGroup.set(g, (accs = Array.from({ length: nAcc }, () => newAcc(median))))
        if (!groupTotals.has(g)) groupTotals.set(g, 0)
      }
      if (counting) addTo(accs[0], 1)
      else
        for (let m = 0; m < nAcc; m++) {
          const v = measureCols[m][i]
          if (typeof v === "number") addTo(accs[m], v)
        }
    }
    if (unit) {
      granularity = unit
      transforms.push({ op: "timeUnit", field: roles.dim, unit })
    }
    let dimKeys = [...groups.keys()]
    if (ordered) (dimKeys as number[]).sort((a, b) => a - b)
    if (step && dimKeys.length) {
      // empty bins between the first and the last stay visible
      const first = dimKeys[0] as number
      const last = dimKeys[dimKeys.length - 1] as number
      const count = Math.round((last - first) / step) + 1
      const filled: number[] = []
      for (let b = 0; b < count; b++) filled.push(first + b * step)
      for (const key of filled) if (!groups.has(key)) groups.set(key, new Map())
      dimKeys = filled
      transforms.push({ op: "bin", field: roles.dim, step, bins: count })
    }
    const countName = "count"
    const valueNames = counting ? [countName] : roles.measures
    transforms.push({ op: "aggregate", groupBy: [roles.dim, ...(o.groupBy ? [o.groupBy] : [])], fn, fields: valueNames })

    // series: one per measure, or one per group value
    let seriesNames: string[] = valueNames
    let seriesOfGroup: Map<string, string> | null = null
    if (groupCol) {
      for (const byGroup of groups.values()) for (const [g, accs] of byGroup) groupTotals.set(g, (groupTotals.get(g) ?? 0) + (result(accs[0], fn) ?? 0))
      const ranked = [...groupTotals.keys()].sort((a, b) => (groupTotals.get(b) ?? 0) - (groupTotals.get(a) ?? 0))
      const max = o.maxSeries && o.maxSeries > 0 ? o.maxSeries : Infinity
      const keep = ranked.length > max ? ranked.slice(0, max) : ranked
      seriesOfGroup = new Map(ranked.map((g) => [g, keep.includes(g) ? g : othersLabel]))
      seriesNames = ranked.length > max ? [...keep, othersLabel] : keep
      transforms.push({ op: "pivot", field: o.groupBy!, value: valueNames[0], series: seriesNames })
    }
    // per dim key: one accumulator per series
    const cells = new Map<number | string, Acc[]>()
    for (const key of dimKeys) {
      const accs = seriesNames.map(() => newAcc(median))
      for (const [g, groupAccs] of groups.get(key) ?? []) {
        if (seriesOfGroup) merge(accs[seriesNames.indexOf(seriesOfGroup.get(g) ?? othersLabel)], groupAccs[0])
        else groupAccs.forEach((acc, m) => merge(accs[m], acc))
      }
      cells.set(key, accs)
    }
    let othersRow = -1
    if (topN) {
      const n = Math.max(0, Math.floor(topN.n))
      const byName = topN.by ?? seriesNames[0]
      const by = seriesNames.indexOf(byName)
      if (by < 0) throw optionError("topN", `\`by\` must name a value field (${seriesNames.join(", ")})`)
      const score = (key: number | string) => result(cells.get(key)?.[by], fn) ?? -Infinity
      const ranked = [...dimKeys].sort((a, b) => score(b) - score(a))
      const keep = new Set(ranked.slice(0, n))
      const rest = dimKeys.filter((key) => !keep.has(key))
      const others = topN.others === false ? false : (topN.others ?? othersLabel)
      dimKeys = ranked.slice(0, n)
      if (rest.length && others !== false) {
        const accs = seriesNames.map(() => newAcc(median))
        for (const key of rest) cells.get(key)?.forEach((acc, s) => merge(accs[s], acc))
        cells.set(others, accs)
        dimKeys.push(others)
        othersRow = dimKeys.length - 1
      }
      transforms.push({ op: "topN", field: roles.dim, n, by: byName, ...(others !== false ? { others } : {}) })
    }
    const valueType = counting ? "quantitative" : typeOf(roles.measures[0])
    const cols: Col[] = seriesNames.map((name, s) => {
      const out = keyFor(name)
      const base = seriesOfGroup ? fieldMeta(valueNames[0], valueType) : counting ? { type: "quantitative" as DataType } : fieldMeta(name, typeOf(name))
      const meta = seriesOfGroup ? { ...base, label: name } : labelled(base, name, out)
      if (fn === "count") meta.type = "quantitative"
      return {
        name,
        out,
        role: "measure",
        meta,
        get: (i: number) => {
          const v = result(cells.get(dimKeys[i])?.[s], fn)
          return v === null ? null : round(v)
        },
      }
    })
    work = {
      n: dimKeys.length,
      x: ordered ? Float64Array.from(dimKeys as number[]) : null,
      keys: ordered ? null : dimKeys.map(String),
      cols,
      others: othersRow,
    }
  }

  // ---- 6. sort
  const sort = o.sort ?? (topN ? "value-desc" : "none")
  if (sort !== "none" && sort !== "index") {
    const first = work.cols.find((c) => c.role === "measure")
    if (first) {
      const sign = sort === "value-desc" ? -1 : 1
      const idx = Array.from({ length: work.n }, (_, i) => i)
      const vals = idx.map((i) => numberOf(first.get(i)))
      idx.sort((a, b) => {
        if (a === work.others) return 1
        if (b === work.others) return -1
        const va = vals[a]
        const vb = vals[b]
        if (va !== va) return vb !== vb ? a - b : 1
        if (vb !== vb) return -1
        return sign * (va - vb) || a - b
      })
      work = pick(work, idx)
      transforms.push({ op: "sort", by: first.out, order: sort })
    }
  } else if (sort === "index") {
    if (!ordered && work.keys) {
      const keys = work.keys
      const idx = Array.from({ length: work.n }, (_, i) => i).sort((a, b) => (a === work.others ? 1 : b === work.others ? -1 : keys[a] < keys[b] ? -1 : keys[a] > keys[b] ? 1 : a - b))
      work = pick(work, idx)
    }
    transforms.push({ op: "sort", by: dimOut, order: "index" })
  }

  // ---- 7. downsample
  const points = Math.max(3, Math.floor(o.points ?? 1000))
  const ds = o.downsample === undefined ? (LTTB_CHARTS.includes(o.chart) ? "lttb" : o.chart === "scatter" ? "stride" : false) : o.downsample
  const method: DownsampleMethod | false = ds === false ? false : typeof ds === "string" ? ds : ds.method
  if (method && !DOWNSAMPLE_METHODS.includes(method)) throw optionError("downsample", `one of ${DOWNSAMPLE_METHODS.join(", ")}`)
  const envelope = typeof ds === "object" && ds !== null && ds.envelope === true
  if (envelope && (method !== "mean" || !Object.values(CHART_CONTRACTS[o.chart].channels).some((c) => c.prop === "errors")))
    throw optionError("downsample", "`envelope` needs the method \"mean\" and a chart with an `errors` channel (line, bar)")
  let rangeKeys: Record<string, string> | undefined
  if (method && work.n > points && (work.x || method === "stride")) {
    const before = work.n
    const measures = work.cols.filter((c) => c.role === "measure")
    if (method === "stride") work = pick(work, strideIndices(work.n, points))
    else {
      const x = work.x!
      const ys = measures.map((c) => Float64Array.from({ length: work.n }, (_, i) => numberOf(c.get(i))))
      if (method === "mean") {
        const buckets = meanBuckets(x, ys, points)
        const firsts = buckets.map((b) => b.first)
        const base = pick(work, firsts)
        const cols: Col[] = base.cols.map((c) => {
          const s = measures.findIndex((m) => m.out === c.out)
          if (s < 0) return c
          return { ...c, get: (i: number) => (buckets[i].mean[s] === null ? null : round(buckets[i].mean[s]!)) }
        })
        if (envelope) {
          rangeKeys = {}
          measures.forEach((m, s) => {
            const out = keyFor(`${m.out}_range`)
            rangeKeys![m.out] = out
            cols.push({
              name: out,
              out,
              role: "range",
              meta: { type: "quantitative", label: `${m.meta.label ?? m.out} (range)` },
              get: (i: number) => {
                const b = buckets[i]
                const mean = b.mean[s]
                if (mean === null || b.min[s] === null || b.max[s] === null) return null
                return [round(mean - b.min[s]!), round(b.max[s]! - mean)]
              },
            })
          })
        }
        work = { ...base, cols }
      } else work = pick(work, seriesIndices(method, x, ys, points))
    }
    transforms.push({ op: "downsample", field: dimOut, method, from: before, to: work.n })
  }

  // ---- 8. write
  const indexText = (v: number) => (temporal ? formatTime(v, granularity, withMs) : v)
  const dimValues: PayloadValue[] = work.x ? Array.from(work.x, (v) => indexText(v)) : work.keys!.slice()
  const dimMeta: FieldMeta = labelled(fieldMeta(roles.dim, dimType), roles.dim, dimOut)
  if (temporal) dimMeta.granularity = granularity
  const fields: Record<string, FieldMeta> = { [dimOut]: dimMeta }
  for (const c of work.cols) fields[c.out] = c.meta
  const outCols: Record<string, PayloadValue[]> = { [dimOut]: dimValues }
  for (const c of work.cols) {
    const values = new Array<PayloadValue>(work.n)
    for (let i = 0; i < work.n; i++) values[i] = c.get(i)
    outCols[c.out] = values
  }
  const names = Object.keys(outCols)
  const data =
    o.layout === "columns"
      ? { columns: outCols }
      : {
          rows: Array.from({ length: work.n }, (_, i) => {
            const row: Record<string, PayloadValue> = {}
            for (const key of names) row[key] = outCols[key][i]
            return row
          }),
        }

  // encoding: the chart's own props
  const measureOut = work.cols.filter((c) => c.role === "measure").map((c) => c.out)
  const outOf = (name: string) => work.cols.find((c) => c.name === name)?.out ?? name
  let encoding: PayloadEncoding
  if (o.chart === "scatter") {
    encoding = { x: dimOut, y: outOf(roles.measures[0]) }
    if (o.size) encoding.size = outOf(o.size)
    if (o.group) encoding.group = outOf(o.group)
  } else if (NAME_CHARTS.includes(o.chart)) {
    encoding = { nameKey: dimOut, valueKey: measureOut[0] ?? "" }
  } else {
    encoding = { index: dimOut, series: measureOut }
    const errors: Record<string, string> = {}
    if (!grouping && o.errors) for (const [key, field] of Object.entries(o.errors)) errors[outOf(key)] = outOf(field)
    if (rangeKeys) Object.assign(errors, rangeKeys)
    if (Object.keys(errors).length) encoding.errors = errors
  }

  if (o.aggregates !== false && roles.measures.length) {
    roles.measures.forEach((name, m) => {
      const acc = measureAccs[m]
      const out = work.cols.find((c) => c.name === name)?.out ?? safeKey(name)
      aggregates[out] = {
        count: acc.count,
        sum: round(acc.sum),
        min: acc.count ? round(acc.min) : null,
        max: acc.count ? round(acc.max) : null,
        mean: acc.count ? round(acc.sum / acc.count) : null,
      }
    })
  }

  const meta: ChartPayload["meta"] = { fields, rows: work.n, sourceRows, transforms, generator: GENERATOR }
  if (extent) {
    const e: [number, number] = o.timeUnit ? [floorTime(extent[0], o.timeUnit), floorTime(extent[1], o.timeUnit)] : extent
    meta.extent = [indexText(e[0]), indexText(e[1])]
  }
  if (windowOut) meta.window = [indexText(windowOut[0]), indexText(windowOut[1])]

  const payload: ChartPayload = { $schema: PAYLOAD_SCHEMA_URL, version: PAYLOAD_VERSION, chart: o.chart, encoding, data, meta }
  if (Object.keys(aggregates).length) payload.aggregates = aggregates
  if (rangeKeys) payload.props = { ...(o.chart === "line" ? { errorStyle: "band" } : {}), ...(o.props ?? {}) }
  else if (o.props) payload.props = { ...o.props }
  return payload
}

/** The working table reduced to some of its rows, in the given order. */
function pick(work: Work, idx: readonly number[]): Work {
  const x = work.x
  const keys = work.keys
  return {
    n: idx.length,
    x: x ? Float64Array.from(idx, (i) => x[i]) : null,
    keys: keys ? idx.map((i) => keys[i]) : null,
    cols: work.cols.map((c) => ({ ...c, get: (i: number) => c.get(idx[i]) })),
    others: idx.indexOf(work.others),
  }
}

/** Bytes of a payload as JSON text (UTF-8). */
export function payloadBytes(payload: unknown): number {
  return new TextEncoder().encode(JSON.stringify(payload)).length
}
