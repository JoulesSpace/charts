/**
 * The chart payload, version 1: what a server (or a build step, or the browser itself) sends to a chart instead of
 * raw rows. It names the chart, says which field feeds which channel, carries the prepared data (rows or columns),
 * describes every field (type, unit, format, label) and records what was done to get there (window, buckets,
 * aggregation, top-N, downsampling). Optional aggregates (count, sum, min, max, mean per measure) are computed over
 * all the rows that went in, so totals stay honest after a series was thinned out.
 *
 * The same format comes out of the TypeScript builder (`build.ts`) and the Python package; the JSON Schema
 * (`schema.ts`, published at `/schema/payload.v1.schema.json`) is the contract between them.
 *
 * Plain TypeScript: no React, no DOM.
 */
import type { DataType, TemporalGranularity } from "@/lib/core/data-types"
import type { ChartName } from "@/lib/core/define"

export const PAYLOAD_VERSION = 1
export const PAYLOAD_SCHEMA_URL = "https://joulesspace.github.io/charts/schema/payload.v1.schema.json"

/** One value in the data: text, a number, yes/no, missing, or a `[below, above]` pair (an error or a range). */
export type PayloadValue = string | number | boolean | null | [number, number]
export type PayloadRow = Record<string, PayloadValue>

/** Rows (one object per row) or columns (one array per field, all of the same length). */
export type PayloadData = { rows: PayloadRow[] } | { columns: Record<string, PayloadValue[]> }

/** How numbers of a field are written; maps onto `Intl.NumberFormat`. */
export type NumberFormat = {
  style?: "number" | "percent" | "currency"
  /** ISO 4217 code for `style: "currency"`. */
  currency?: string
  /** Digits after the decimal point. */
  decimals?: number
  /** Short form: 1.2K, 3.4M. */
  compact?: boolean
}

/** What one field holds. */
export type FieldMeta = {
  type: DataType
  /** The name to show (the original column name when the key had to be made safe). */
  label?: string
  /** "kg", "ms", "EUR". */
  unit?: string
  format?: NumberFormat
  /** Temporal fields: the step of the values, which also fixes how they are written. */
  granularity?: TemporalGranularity
  /** Series colour, such as "var(--chart-2)". */
  color?: string
}

export const AGGREGATES = ["sum", "mean", "median", "min", "max", "count", "first", "last"] as const
export type AggregateFn = (typeof AGGREGATES)[number]

export const DOWNSAMPLE_METHODS = ["lttb", "minmax", "mean", "stride"] as const
export type DownsampleMethod = (typeof DOWNSAMPLE_METHODS)[number]

export const SORT_ORDERS = ["index", "value-desc", "value-asc", "none"] as const
export type SortOrder = (typeof SORT_ORDERS)[number]

/** A position on the index axis: a number, or an ISO 8601 text for points in time. */
export type IndexValue = number | string

/** One step of the preparation, in the order it ran. */
export type Transform =
  | { op: "window"; field: string; from: IndexValue; to: IndexValue; rows: number }
  | { op: "timeUnit"; field: string; unit: TemporalGranularity }
  | { op: "bin"; field: string; step: number; bins: number }
  | { op: "aggregate"; groupBy: string[]; fn: AggregateFn; fields: string[] }
  | { op: "pivot"; field: string; value: string; series: string[] }
  | { op: "topN"; field: string; n: number; by: string; others?: string }
  | { op: "sort"; by: string; order: Exclude<SortOrder, "none"> }
  | { op: "downsample"; field: string; method: DownsampleMethod; from: number; to: number }
  | { op: "prereduce"; field: string; method: "m4"; buckets: number; from: number; to: number }

/** Count, sum, min, max and mean of a measure over every row that went in (inside the window). */
export type Aggregate = { count: number; sum: number; min: number | null; max: number | null; mean: number | null }

export type PayloadMeta = {
  /** Description of every field in the data. */
  fields: Record<string, FieldMeta>
  /** Rows in `data`. */
  rows: number
  /** Rows that went into the preparation. */
  sourceRows: number
  transforms: Transform[]
  /** First and last position of the whole index axis, so a client knows how far it can zoom out. */
  extent?: [IndexValue, IndexValue]
  /** The part of the index axis this payload covers; absent when it covers everything. */
  window?: [IndexValue, IndexValue]
  /** What made the payload: "charts-ts 0.1.0", "charts-python 0.1.0". */
  generator?: string
}

/** Which field feeds which channel; the names are the props of the chart (`index`, `series`, `nameKey`, ...). */
export type PayloadEncoding = Record<string, string | string[] | Record<string, string>>

export type ChartPayload = {
  $schema?: string
  version: typeof PAYLOAD_VERSION
  chart: ChartName
  encoding: PayloadEncoding
  data: PayloadData
  meta: PayloadMeta
  aggregates?: Record<string, Aggregate>
  /** Chart settings that travel with the data: title, subtitle, source, curve, ... */
  props?: Record<string, unknown>
}

/** What a client asks a payload endpoint for: the visible part of the index axis and the room it has. */
export type ChartDataRequest = {
  /** First and last visible position; absent for the whole axis. */
  window?: [IndexValue, IndexValue]
  /** Width of the plot in CSS pixels. */
  width?: number
  /** Points the answer may hold (the builder's `points`). */
  points?: number
  /** Increases with every request, so a late answer to an old request can be dropped. */
  seq?: number
}
