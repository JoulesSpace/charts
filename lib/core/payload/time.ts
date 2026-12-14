/**
 * Points in time for the payload: read them (Date objects, epoch milliseconds, ISO 8601 text), find their step
 * (year to second), round them down to a calendar unit and write them as ISO text at that step. Everything in UTC,
 * so the TypeScript and the Python builder write the same text for the same instant.
 *
 * Written forms: year "2026", quarter "2026-Q1", month "2026-03", week "2026-W09" (ISO week), day "2026-03-01",
 * hour and minute "2026-03-01T14:00", second "2026-03-01T14:00:05" (".250" added when any value has milliseconds).
 */
import type { TemporalGranularity } from "@/lib/core/data-types"

const DAY = 86_400_000

const ISO =
  /^(\d{4})-(\d{2})(?:-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?)?)?(Z|[+-]\d{2}:?\d{2})?$/

/** An ISO 8601 date or date-time as epoch milliseconds (no zone means UTC); undefined when it is no such text. */
export function parseIsoTime(text: string): number | undefined {
  const m = ISO.exec(text.trim())
  if (!m) return undefined
  const [, y, mo, d, h, mi, s, frac, zone] = m
  const month = Number(mo)
  const day = d === undefined ? 1 : Number(d)
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined
  const ms = frac === undefined ? 0 : Number(frac.slice(0, 3).padEnd(3, "0"))
  let t = Date.UTC(Number(y), month - 1, day, h === undefined ? 0 : Number(h), mi === undefined ? 0 : Number(mi), s === undefined ? 0 : Number(s), ms)
  if (zone && zone !== "Z") {
    const sign = zone[0] === "-" ? -1 : 1
    const digits = zone.slice(1).replace(":", "")
    t -= sign * (Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2, 4))) * 60_000
  }
  return t
}

/** A value as epoch milliseconds when it is a point in time (Date or ISO text); numbers count as epoch ms. */
export function timeValue(value: unknown): number | undefined {
  if (value instanceof Date) {
    const t = value.getTime()
    return Number.isFinite(t) ? t : undefined
  }
  if (typeof value === "number") return Number.isFinite(value) ? Math.floor(value) : undefined
  if (typeof value === "string") return parseIsoTime(value)
  return undefined
}

/** Does this value look like a point in time (a Date or ISO text, not a plain number)? */
export const isTimeLike = (value: unknown) => value instanceof Date || (typeof value === "string" && ISO.test(value.trim()))

const pad = (n: number, width = 2) => String(n).padStart(width, "0")

/** ISO week year and week number of a UTC day. */
function isoWeek(t: number): [number, number] {
  const date = new Date(t)
  const weekday = (date.getUTCDay() + 6) % 7 // Monday 0
  const thursday = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() - weekday + 3)
  const year = new Date(thursday).getUTCFullYear()
  const week = Math.floor((thursday - Date.UTC(year, 0, 1)) / (7 * DAY)) + 1
  return [year, week]
}

/** Epoch milliseconds as ISO text at a step; `withMs` adds milliseconds to seconds. */
export function formatTime(t: number, granularity: TemporalGranularity, withMs = false): string {
  const d = new Date(t)
  const y = pad(d.getUTCFullYear(), 4)
  const mo = d.getUTCMonth()
  const date = `${y}-${pad(mo + 1)}-${pad(d.getUTCDate())}`
  switch (granularity) {
    case "year":
      return y
    case "quarter":
      return `${y}-Q${Math.floor(mo / 3) + 1}`
    case "month":
      return `${y}-${pad(mo + 1)}`
    case "week": {
      const [wy, w] = isoWeek(t)
      return `${pad(wy, 4)}-W${pad(w)}`
    }
    case "day":
      return date
    case "hour":
    case "minute":
      return `${date}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
    default:
      return `${date}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}${withMs ? `.${pad(d.getUTCMilliseconds(), 3)}` : ""}`
  }
}

/** Rounds a point in time down to the start of its calendar unit (weeks start on Monday). */
export function floorTime(t: number, unit: TemporalGranularity): number {
  const d = new Date(t)
  const y = d.getUTCFullYear()
  const mo = d.getUTCMonth()
  switch (unit) {
    case "year":
      return Date.UTC(y, 0, 1)
    case "quarter":
      return Date.UTC(y, mo - (mo % 3), 1)
    case "month":
      return Date.UTC(y, mo, 1)
    case "week": {
      const weekday = (d.getUTCDay() + 6) % 7
      return Date.UTC(y, mo, d.getUTCDate() - weekday)
    }
    case "day":
      return Date.UTC(y, mo, d.getUTCDate())
    case "hour":
      return Date.UTC(y, mo, d.getUTCDate(), d.getUTCHours())
    case "minute":
      return Date.UTC(y, mo, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes())
    default:
      return Date.UTC(y, mo, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds())
  }
}

/**
 * The step of a set of points in time: the coarsest unit every value starts on (year, month, day, hour, minute,
 * else second), and whether any value has milliseconds. Quarters and weeks are never guessed; ask for them with
 * `timeUnit`.
 */
export function timeGranularity(values: Iterable<number>): { granularity: TemporalGranularity; withMs: boolean } {
  let year = true
  let month = true
  let day = true
  let hour = true
  let minute = true
  let withMs = false
  let any = false
  for (const t of values) {
    if (!Number.isFinite(t)) continue
    any = true
    const d = new Date(t)
    if (d.getUTCMilliseconds() !== 0) withMs = true
    if (minute && (d.getUTCSeconds() !== 0 || d.getUTCMilliseconds() !== 0)) minute = false
    if (hour && (!minute || d.getUTCMinutes() !== 0)) hour = false
    if (day && (!hour || d.getUTCHours() !== 0)) day = false
    if (month && (!day || d.getUTCDate() !== 1)) month = false
    if (year && (!month || d.getUTCMonth() !== 0)) year = false
  }
  if (!any) return { granularity: "day", withMs: false }
  const granularity: TemporalGranularity = year ? "year" : month ? "month" : day ? "day" : hour ? "hour" : minute ? "minute" : "second"
  return { granularity, withMs }
}
