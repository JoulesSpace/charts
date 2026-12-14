/**
 * Checks the props and data of a chart against its contract and returns issues with catalogue codes. Every check
 * that can fail names the prop, the field and what was found, so the message can say how to fix it.
 * Fast enough to run on every render of a chart with a few thousand rows; no React, no DOM.
 */
import { CATALOGUE, type ErrorCode, type Issue, type IssueParams } from "@/lib/core/catalogue"
import { closest, isMeasure } from "@/lib/core/data-types"
import type { ChannelContract, ChartContract } from "@/lib/core/define"

export type ChartProps = Record<string, unknown> & { data?: unknown; config?: unknown }

/** How a single value looks to a chart. */
export type ValueKind = "number" | "nonfinite" | "empty" | "numeric-text" | "date-text" | "date" | "boolean" | "text" | "object"

const NUMERIC_TEXT = /^[-+−(]?\s*(?:[€$£¥]|eur|usd|chf|gbp)?\s*[-+−]?\d[\d.,'’\s]*\s*(?:%|‰|€|\$|eur|usd|chf|gbp|[a-zµ°]{1,4})?\)?$/i
const DATE_TEXT = /^(?:\d{4}-\d{2}(?:-\d{2})?(?:[T ][\d:.]+(?:Z|[+-]\d{2}:?\d{2})?)?|\d{1,2}\.\d{1,2}\.\d{2,4}|\d{1,2}\/\d{1,2}\/\d{2,4})$/

export function valueKind(value: unknown): ValueKind {
  if (value === null || value === undefined) return "empty"
  if (typeof value === "number") return Number.isFinite(value) ? "number" : "nonfinite"
  if (typeof value === "boolean") return "boolean"
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? "empty" : "date"
  if (typeof value === "string") {
    const text = value.trim()
    if (!text) return "empty"
    if (DATE_TEXT.test(text)) return "date-text"
    if (NUMERIC_TEXT.test(text)) return "numeric-text"
    return "text"
  }
  return "object"
}

const KIND_NAMES: Record<ValueKind, string> = {
  number: "numbers",
  nonfinite: "NaN or Infinity",
  empty: "empty values",
  "numeric-text": "numbers written as text",
  "date-text": "dates written as text",
  date: "Date objects",
  boolean: "true/false",
  text: "text",
  object: "objects or lists",
}

const issue = (code: ErrorCode, params: IssueParams): Issue => ({ code, severity: CATALOGUE[code].severity, params })

const show = (value: unknown) => {
  if (typeof value === "string") return value.length > 40 ? `${value.slice(0, 39)}…` : value
  try {
    return JSON.stringify(value) ?? String(value)
  } catch {
    return String(value)
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/** The field names a channel prop points to, and whether the prop was set at all. */
function channelFields(channel: ChannelContract, props: ChartProps, config: Record<string, unknown>): { fields: string[]; set: boolean } {
  if (channel.prop.endsWith("[].key")) {
    const list = props[channel.prop.slice(0, -"[].key".length)]
    if (!Array.isArray(list)) return { fields: [], set: false }
    return { fields: list.filter(isRecord).map((item) => item.key).filter((key): key is string => typeof key === "string"), set: true }
  }
  const value = props[channel.prop]
  if (channel.perSeries) {
    if (!isRecord(value)) return { fields: [], set: false }
    return { fields: Object.values(value).filter((field): field is string => typeof field === "string"), set: true }
  }
  if (value === undefined || value === null) {
    return channel.defaultsToConfig ? { fields: Object.keys(config), set: false } : { fields: [], set: false }
  }
  if (Array.isArray(value)) return { fields: value.filter((field): field is string => typeof field === "string"), set: true }
  return { fields: typeof value === "string" ? [value] : [], set: true }
}

/** A field that fits a channel, to suggest when the prop is missing. */
function fittingField(channel: ChannelContract, rows: Record<string, unknown>[], fields: string[], used: Set<string>) {
  const wantsNumbers = channel.accepts.every(isMeasure)
  return fields.find((field) => {
    if (used.has(field)) return false
    const kinds = rows.slice(0, 50).map((row) => valueKind(row[field]))
    const numbers = kinds.filter((kind) => kind === "number").length
    return wantsNumbers ? numbers > kinds.length / 2 : numbers === 0
  })
}

/** Checks the props of a chart. `props` holds `data`, `config` and the props named in the contract. */
export function validateChart(contract: ChartContract, props: ChartProps): Issue[] {
  const chart = contract.name
  const issues: Issue[] = []
  const data = props.data

  if (!Array.isArray(data)) {
    issues.push(issue("CHART_E_DATA_NOT_ARRAY", { chart, found: data === undefined ? "undefined" : data === null ? "null" : typeof data }))
    return issues
  }

  const config = isRecord(props.config) ? props.config : {}
  const rows = data.filter(isRecord)

  // settings first: they do not need rows
  for (const [name, setting] of Object.entries(contract.settings)) {
    const values = setting.item
      ? (Array.isArray(props[setting.item]) ? (props[setting.item] as unknown[]) : []).filter(isRecord).map((item) => item[name])
      : [props[name]]
    const prop = setting.item ? `${setting.item}[].${name}` : name
    for (const value of values) {
      if (value === undefined) continue
      if (setting.type === "enum" && setting.values && !setting.values.includes(String(value))) {
        issues.push(issue("CHART_E_SETTING_VALUE", { chart, prop, value: show(value), allowed: setting.values.join(", "), suggestion: closest(String(value), setting.values) }))
      } else if (setting.type === "boolean" && typeof value !== "boolean") {
        issues.push(issue("CHART_E_SETTING_VALUE", { chart, prop, value: show(value), allowed: "true, false" }))
      } else if (setting.type === "number" && (typeof value !== "number" || !Number.isFinite(value))) {
        issues.push(issue("CHART_E_SETTING_VALUE", { chart, prop, value: show(value), allowed: "a finite number" }))
      } else if (setting.type === "number" && setting.positive && (value as number) <= 0) {
        issues.push(issue("CHART_E_SETTING_VALUE", { chart, prop, value: show(value), allowed: "a number above 0" }))
      }
    }
  }

  const fieldSet = new Set<string>()
  for (const row of rows) for (const key of Object.keys(row)) fieldSet.add(key)
  const fields = [...fieldSet]
  const used = new Set<string>()

  for (const channel of Object.values(contract.channels)) {
    const { fields: keys, set } = channelFields(channel, props, config)
    for (const key of keys) used.add(key)

    if (!keys.length) {
      if (channel.defaultsToConfig) issues.push(issue("CHART_E_NO_SERIES", { chart }))
      else if (channel.required) {
        issues.push(issue("CHART_E_PROP_MISSING", {
          chart,
          prop: channel.prop,
          accepts: channel.accepts.join(", "),
          suggestion: rows.length ? fittingField(channel, rows, fields, used) : undefined,
        }))
      }
      continue
    }
    if (channel.multiple && channel.minFields && keys.length < channel.minFields) {
      issues.push(issue("CHART_E_TOO_FEW_SERIES", { chart, count: keys.length, min: channel.minFields }))
    }
    if (!rows.length) continue

    if (channel.multiple && channel.maxFields && keys.length > channel.maxFields) {
      issues.push(issue("CHART_W_TOO_MANY_SERIES", { chart, count: keys.length, max: channel.maxFields }))
    }

    for (const field of keys) {
      if (!fieldSet.has(field)) {
        // a config key that is not in the data is a label for something else when the series came from config
        issues.push(issue("CHART_E_FIELD_MISSING", { chart, prop: channel.prop, field, fields: fields.join(", ") || "none", suggestion: closest(field, fields) }))
        continue
      }
      if (channel.needsConfig && !isRecord(config[field])) issues.push(issue("CHART_W_CONFIG_MISSING", { chart, field }))
      checkValues(contract, channel, field, rows, props, issues)
    }
  }

  if (contract.maxUnits && rows.length) {
    const { value, unit, max } = contract.maxUnits
    const field = props[contract.channels[value]?.prop ?? value]
    const per = props[unit] ?? contract.settings[unit]?.default
    if (typeof field === "string" && typeof per === "number" && per > 0) {
      const total = rows.reduce((sum, row) => {
        const amount = row[field]
        return typeof amount === "number" && Number.isFinite(amount) && amount > 0 ? sum + Math.ceil(amount / per) : sum
      }, 0)
      if (total > max) issues.push(issue("CHART_W_TOO_MANY_ICONS", { chart, count: total, max, unit: per }))
    }
  }

  if (!rows.length) issues.push(issue("CHART_I_NO_ROWS", { chart }))
  return issues
}

function checkValues(contract: ChartContract, channel: ChannelContract, field: string, rows: Record<string, unknown>[], props: ChartProps, issues: Issue[]) {
  const chart = contract.name
  const prop = channel.prop
  const values = rows.map((row) => row[field])

  if (channel.uncertainty) {
    const bad = values.filter((value) => {
      if (value === null || value === undefined) return false
      if (typeof value === "number") return !Number.isFinite(value)
      return !(Array.isArray(value) && value.length === 2 && value.every((part) => typeof part === "number" && Number.isFinite(part)))
    })
    if (bad.length) issues.push(issue("CHART_W_ERROR_VALUE", { chart, prop, field, count: bad.length, example: show(bad[0]) }))
    return
  }

  const kinds = values.map(valueKind)
  const count = (kind: ValueKind) => kinds.filter((k) => k === kind).length
  const filled = kinds.filter((kind) => kind !== "empty" && kind !== "nonfinite").length

  if (channel.accepts.every(isMeasure)) {
    const numbers = count("number")
    const numericText = count("numeric-text")
    const other = filled - numbers
    if (!filled) {
      issues.push(issue("CHART_W_SERIES_EMPTY", { chart, prop, field }))
      return
    }
    if (numbers === 0 || other > numbers) {
      if (numericText >= other / 2 && numericText > 0) {
        issues.push(issue("CHART_E_NUMBERS_AS_TEXT", { chart, prop, field, example: show(values[kinds.indexOf("numeric-text")]) }))
      } else {
        const found = mostCommon(kinds.filter((kind) => kind !== "number" && kind !== "empty" && kind !== "nonfinite"))
        issues.push(issue("CHART_E_CHANNEL_TYPE", { chart, prop, field, found: KIND_NAMES[found], accepts: channel.accepts.join(", "), example: show(values[kinds.indexOf(found)]) }))
      }
      return
    }
    if (other > 0) {
      const index = kinds.findIndex((kind) => kind !== "number" && kind !== "empty" && kind !== "nonfinite")
      issues.push(issue("CHART_W_MIXED_VALUES", { chart, prop, field, count: other, example: show(values[index]) }))
    }
    const nums = values.filter((value): value is number => typeof value === "number" && Number.isFinite(value))
    if (channel.nonNegative) {
      const negatives = nums.filter((value) => value < 0)
      if (negatives.length) issues.push(issue("CHART_W_NEGATIVE_SHARE", { chart, prop, field, count: negatives.length, example: negatives[0] }))
    }
    if (channel.atMostSetting) {
      const max = props[channel.atMostSetting] ?? contract.settings[channel.atMostSetting]?.default
      if (typeof max === "number") {
        const above = nums.filter((value) => value > max)
        if (above.length) issues.push(issue("CHART_W_ABOVE_MAX", { chart, field, count: above.length, max, example: above[0] }))
      }
    }
    return
  }

  // a category or time channel
  const objects = count("object")
  if (objects) {
    issues.push(issue("CHART_E_CHANNEL_TYPE", { chart, prop, field, found: KIND_NAMES.object, accepts: channel.accepts.join(", "), example: show(values[kinds.indexOf("object")]) }))
    return
  }
  const labels = values.filter((value) => valueKind(value) !== "empty").map((value) => (value instanceof Date ? value.toISOString() : String(value)))
  const distinct = new Set(labels)
  const alternative = chart === "bar" ? "table" : "bar"
  if (channel.maxCategories && distinct.size > channel.maxCategories) {
    issues.push(issue("CHART_W_TOO_MANY_CATEGORIES", { chart, prop, field, count: distinct.size, max: channel.maxCategories, instead: alternative }))
  }
  if (channel.minCategories && distinct.size < channel.minCategories && labels.length) {
    issues.push(issue("CHART_W_TOO_FEW_CATEGORIES", { chart, prop, field, count: distinct.size, min: channel.minCategories, instead: alternative }))
  }
  if (channel.unique && distinct.size < labels.length) {
    const seen = new Map<string, number>()
    for (const label of labels) seen.set(label, (seen.get(label) ?? 0) + 1)
    const [value, times] = [...seen.entries()].find(([, n]) => n > 1)!
    issues.push(issue("CHART_W_DUPLICATE_INDEX", { chart, prop, field, value, count: times }))
  }
  if (channel.sorted) {
    const times = values.map(timeOf)
    if (times.every((time) => time !== undefined) && times.length > 1) {
      const up = times.every((time, i) => i === 0 || time! >= times[i - 1]!)
      const down = times.every((time, i) => i === 0 || time! <= times[i - 1]!)
      if (!up && !down) {
        // the first row that breaks the direction of the first step
        const ascending = times[1]! >= times[0]!
        const row = times.findIndex((time, i) => i > 0 && (ascending ? time! < times[i - 1]! : time! > times[i - 1]!))
        issues.push(issue("CHART_W_UNSORTED_TIME", { chart, field, row: row + 1, value: show(values[row]), previous: show(values[row - 1]) }))
      }
    }
  }
}

/** Milliseconds of a point in time written as a Date, ISO text, German or slash date; else undefined. */
function timeOf(value: unknown): number | undefined {
  if (value instanceof Date) return value.getTime()
  if (typeof value !== "string") return undefined
  const text = value.trim()
  let m = /^(\d{4})-(\d{2})(?:-(\d{2}))?/.exec(text)
  if (m) return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3] ?? 1)) + (text.length > 10 ? Date.parse(text) % 864e5 || 0 : 0)
  m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text)
  if (m) return Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
  return undefined
}

function mostCommon<T>(items: T[]): T {
  const counts = new Map<T, number>()
  for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
}

/** The issue that keeps the chart from drawing, if any: the first error. */
export const blockingIssue = (issues: readonly Issue[]) => issues.find((item) => item.severity === "error")
