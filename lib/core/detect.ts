/**
 * Type detection: from rows, columns, CSV text or an Arrow table it infers per column the data type (see
 * `data-types.ts`) with facets, a confidence from 0 to 1, reasons (stable codes plus a sentence in English or
 * German), cardinality, missing values, min and max, sortedness, sample values and likely roles in a chart.
 *
 * Built for messy real data: numbers as text with German or English separators, currency and percent signs,
 * units, ISO, German and US dates, quarters and calendar weeks, Unix timestamps, Excel serial dates (opt-in),
 * years as numbers, ids, uuids, postal codes, German and English yes/no words, latitude and longitude, countries,
 * German, Austrian, Swiss and US states, ordinal scales. Column names help (German and English words).
 * A one-line schema overrides any guess: `{ revenue: "currency:EUR" }`.
 *
 * Pure and deterministic: no React, no DOM, no clock. Values are read, never changed; `coerceRows` returns
 * chart-ready values.
 */
import { formatIssue, type Issue } from "@/lib/core/catalogue"
import { parseCsv, type CsvDelimiter, type CsvIssue } from "@/lib/core/csv"
import { closest, formatTypeSpec, isMeasure, parseTypeSpec, type ColumnRole, type DataType, type Locale, type TemporalFormat, type TemporalGranularity, type TypeFacets } from "@/lib/core/data-types"
import { countryMatch, isDeStateCode, isRegionName, isUsStateCode } from "@/lib/core/geo-names"
import { fillMessage, GEO_NAMES, GRANULARITY_NAMES, reason, shareText, typeName, type MessageVars, type Reason, type ReasonCode } from "@/lib/core/reasons"

// ---- public types ------------------------------------------------------------------------------------------------

/** the part of an Apache Arrow table the detection reads (structural, no dependency on the arrow package):
 *  field names and types from the schema, one iterable column vector per field */
export type ArrowTableLike = {
  numRows: number
  schema: { fields: { name: string; type?: { typeId?: number; unit?: number } }[] }
  getChild(name: string): Iterable<unknown> | null
}

/** rows (array of objects), columns (`{ a: [...], b: [...] }` or `{ columns: {...} }`), CSV text or an Arrow table */
export type DetectInput = Record<string, unknown>[] | Record<string, unknown[]> | { columns: Record<string, unknown[]> } | string | ArrowTableLike

/** one-line schema: column name -> type spec ("currency:EUR", "temporal:month", "nominal") */
export type ColumnSchema = Record<string, string>

export type Sortedness = "ascending" | "descending" | "constant" | "unsorted"

export type DetectedColumn = {
  key: string
  type: DataType
  facets: TypeFacets
  /** 0..1: how sure the detection is (1 for a schema override) */
  confidence: number
  reasons: Reason[]
  /** distinct non-empty values */
  cardinality: number
  /** rows */
  count: number
  /** empty values ("", "NA", "n/a", "-", ...) */
  nulls: number
  nullShare: number
  /** every non-empty value occurs once */
  isUnique: boolean
  /** measures: numbers; temporal: ISO strings; ordinal: lowest and highest level present; else first and last in sort order */
  min?: number | string
  max?: number | string
  /** measures: sum and count of negative values (shares of a whole need no negatives) */
  sum?: number
  negatives?: number
  /** order of the parsed values in row order */
  sortedness: Sortedness
  /** first distinct non-empty values as text */
  samples: string[]
  /** likely roles in a chart, most likely first */
  roles: ColumnRole[]
  isOverridden: boolean
  /** with a schema override: what the detection itself found, so a UI can show "detected: X" next to the choice */
  detected?: { type: DataType; facets: TypeFacets; confidence: number }
}

/** a schema entry that could not be used; `text` is the developer message in the language of the detection */
export type SchemaIssue = Issue & { column?: string; text: string }

export type DetectionResult = {
  rows: number
  columns: DetectedColumn[]
  schemaErrors: SchemaIssue[]
  /** CSV input: the delimiter and decimal separator used, and what was wrong with the file */
  csv?: { delimiter: CsvDelimiter; decimalHint: "," | "."; issues: CsvIssue[]; lines: number[] }
}

export type DetectOptions = {
  /** language of the reasons (default English) */
  locale?: Locale
  /** overrides: `{ revenue: "currency:EUR", month: "temporal:month" }` or the same as one line of text */
  schema?: ColumnSchema | string
  /** slash or dash dates where no value tells day and month apart (03/04/2026): day first when true; default
   *  month first (US); a German dotted date is always day first */
  dayFirst?: boolean
  /** read integers 20000..80000 as Excel serial dates (off by default: they are just as often amounts) */
  excelDates?: boolean
  /** decimal separator of numbers written as text; default from the data (and "," after a ";" CSV) */
  decimal?: "," | "."
  /** values per column read for the type (evenly spread; default 5000); counts use all values */
  sampleSize?: number
  /** sample values kept per column (default 5) */
  samples?: number
}

// ---- input -------------------------------------------------------------------------------------------------------

/** Arrow type ids (from the Arrow format) the detection uses */
const ARROW_BOOL = 6
const ARROW_DATE = 8
const ARROW_TIMESTAMP = 10

const isArrowLike = (input: unknown): input is ArrowTableLike => {
  const t = input as Partial<ArrowTableLike> | null
  return !!t && typeof t === "object" && typeof t.numRows === "number" && typeof t.getChild === "function" && Array.isArray(t.schema?.fields)
}

/** one Arrow value as a plain value: 64-bit integers as numbers (text when not exact), dates and timestamps as Date */
function arrowValue(v: unknown, typeId: number | undefined): unknown {
  if (v === null || v === undefined) return null
  if (typeof v === "bigint") return v <= BigInt(Number.MAX_SAFE_INTEGER) && v >= BigInt(Number.MIN_SAFE_INTEGER) ? Number(v) : v.toString()
  if ((typeId === ARROW_DATE || typeId === ARROW_TIMESTAMP) && typeof v === "number") return new Date(v)
  if (typeId === ARROW_BOOL && (v === 0 || v === 1)) return v === 1
  return v
}

/** the input as columns of raw values, plus CSV facts */
export function toColumns(input: DetectInput): { columns: Record<string, unknown[]>; rows: number; csv?: DetectionResult["csv"] } {
  if (isArrowLike(input)) {
    const columns: Record<string, unknown[]> = {}
    for (const field of input.schema.fields) {
      const vec = input.getChild(field.name)
      columns[field.name] = vec ? Array.from(vec, (v) => arrowValue(v, field.type?.typeId)) : []
    }
    return { columns, rows: input.numRows }
  }
  if (typeof input === "string") {
    const p = parseCsv(input)
    const columns: Record<string, unknown[]> = {}
    for (const h of p.header) columns[h] = p.records.map((r) => r[h])
    return { columns, rows: p.records.length, csv: { delimiter: p.delimiter, decimalHint: p.decimalHint, issues: p.issues, lines: p.lines } }
  }
  if (Array.isArray(input)) {
    const keys: string[] = []
    const seen = new Set<string>()
    for (const r of input) for (const k of Object.keys(r ?? {})) if (!seen.has(k)) (seen.add(k), keys.push(k))
    const columns: Record<string, unknown[]> = {}
    for (const k of keys) columns[k] = input.map((r) => r?.[k])
    return { columns, rows: input.length }
  }
  const cols = (input as { columns?: unknown }).columns
  const raw = cols && typeof cols === "object" && !Array.isArray(cols) ? (cols as Record<string, ArrayLike<unknown>>) : (input as Record<string, ArrayLike<unknown>>)
  // typed arrays and other array-likes become plain arrays
  const columns: Record<string, unknown[]> = {}
  for (const [k, c] of Object.entries(raw)) columns[k] = Array.isArray(c) ? c : Array.from(c ?? [])
  const rows = Math.max(0, ...Object.values(columns).map((c) => c.length))
  return { columns, rows }
}

// ---- value parsing -----------------------------------------------------------------------------------------------

const NULL_TOKENS = new Set(["", "na", "n/a", "n.a.", "nan", "null", "none", "nil", "undefined", "-", "--", "?", "#n/a", "#na", "k.a.", "k. a.", "keine angabe", "\u2013", "\u2014", "(leer)", "(empty)", "---", "??", "n.b.", "n. b.", "#null!", "#div/0!", "#value!", "#wert!", "not available", "not applicable", "nicht verfügbar", ":", "..", "..."])
/** Eurostat writes a missing value as ":" with an optional flag letter (": c" confidential, ": z" not applicable) */
const FLAGGED_NULL = /^:\s*[a-z]{1,3}$/

/** an empty value: undefined, null, NaN, "" and the usual placeholders */
export function isEmptyValue(v: unknown): boolean {
  if (v === null || v === undefined) return true
  if (typeof v === "number") return Number.isNaN(v)
  if (typeof v === "string") {
    const s = v.trim().toLowerCase()
    return NULL_TOKENS.has(s) || FLAGGED_NULL.test(s)
  }
  if (v instanceof Date) return Number.isNaN(v.getTime())
  return false
}

const TRUE_TOKENS = new Set(["true", "yes", "ja", "wahr", "y", "j", "t", "on", "an", "x", "✓", "✔"])
const FALSE_TOKENS = new Set(["false", "no", "nein", "falsch", "n", "f", "off", "aus"])
const boolOf = (v: unknown): boolean | undefined => {
  if (typeof v === "boolean") return v
  if (typeof v !== "string") return undefined
  const s = v.trim().toLowerCase()
  return TRUE_TOKENS.has(s) ? true : FALSE_TOKENS.has(s) ? false : undefined
}

const CURRENCY_SIGNS: Record<string, string> = {
  "€": "EUR", $: "USD", "£": "GBP", "¥": "JPY", "₹": "INR", "₩": "KRW", "₽": "RUB", "₺": "TRY", "₴": "UAH", "₪": "ILS", "฿": "THB", "₫": "VND", "₱": "PHP", "₦": "NGN",
  "r$": "BRL", "a$": "AUD", "c$": "CAD", "us$": "USD", "zł": "PLN", "kč": "CZK", "fr.": "CHF", sfr: "CHF", euro: "EUR",
  eur: "EUR", usd: "USD", gbp: "GBP", chf: "CHF", jpy: "JPY", cny: "CNY", rmb: "CNY", inr: "INR", aud: "AUD", cad: "CAD", nzd: "NZD", nok: "NOK", dkk: "DKK",
  pln: "PLN", czk: "CZK", huf: "HUF", ron: "RON", bgn: "BGN", try: "TRY", rub: "RUB", brl: "BRL", mxn: "MXN", zar: "ZAR", krw: "KRW", sgd: "SGD", hkd: "HKD",
}
/** codes and signs, longest first so "us$" wins over "$" */
const CURRENCY_ALT = Object.keys(CURRENCY_SIGNS).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.$]/g, "\\$&")).join("|")
const CURRENCY_PRE = new RegExp(`^(${CURRENCY_ALT})\\s*`, "i")
const CURRENCY_POST = new RegExp(`\\s*(${CURRENCY_ALT})$`, "i")
const CURRENCY_SIGN_RE = /^(€|\$|£|¥|₹|₩|₽|₺|₴|₪|฿|₫|₱|₦)/
const DURATION_UNIT: Record<string, string> = {
  ms: "ms", s: "s", sec: "s", secs: "s", sek: "s", seconds: "s", sekunden: "s", min: "min", mins: "min", minutes: "min", minuten: "min",
  h: "h", std: "h", hrs: "h", hours: "h", stunden: "h", d: "d", tage: "d", tag: "d", days: "d", day: "d",
}
const OTHER_UNITS = new Set([
  "kg", "g", "mg", "µg", "mcg", "t", "lb", "lbs", "oz", "km", "m", "cm", "mm", "µm", "nm", "mi", "ft", "l", "ml", "dl", "cl", "m²", "m2", "km²", "qm", "ha", "m³", "m3",
  "km/h", "m/s", "mph", "kwh", "wh", "mwh", "w", "kw", "mw", "v", "kv", "mah", "kb", "mb", "gb", "tb", "°c", "°f", "°", "bpm", "hz", "khz", "mhz", "ghz",
  "pa", "hpa", "bar", "psi", "mmhg", "kcal", "kj", "iu", "ie", "u/l", "mmol/l", "µmol/l", "mg/dl", "mg/l", "ppm", "db", "pt", "px", "‰",
])

type NumScan = { value: number; ambiguous?: { sep: "," | "." }; decSep?: "," | "."; grouped?: boolean; currency?: string; percent?: boolean; unit?: string; duration?: string; leadingZero?: boolean; censored?: boolean; isText: boolean; isInteger: boolean }

const GROUPED = /^(\d{1,3})([.,'   ])(\d{3}(?:\2\d{3})*)(?:([.,])(\d+))?$/
const SINGLE_SEP = /^(\d*)([.,])(\d+)$/

/** a number written as text (or a JS number); the decimal separator decides "1.234" */
function scanNumber(raw: unknown): NumScan | undefined {
  if (typeof raw === "number") return Number.isFinite(raw) ? { value: raw, isText: false, isInteger: Number.isInteger(raw) } : undefined
  if (typeof raw !== "string") return undefined
  let s = raw.trim().replace(/−/g, "-")
  if (!s || s.length > 40) return undefined
  // statistics offices flag values after a space: "1047148.0 p" (provisional), "12.5 e" (estimated), "3.1 bp"
  const flagged = /^(.*\d)\s+[bcefnpruz]{1,3}$/.exec(s)
  if (flagged) s = flagged[1]
  let negative = false
  // a limit such as "<0.5" or "≥ 10" (lab values): evidence for a number column, not a plottable value
  let censored = false
  const lim = /^(?:<=?|>=?|≤|≥)\s*/.exec(s)
  if (lim && s.length > lim[0].length) {
    censored = true
    s = s.slice(lim[0].length)
  }
  if (/^\(.*\)$/.test(s)) {
    negative = true
    s = s.slice(1, -1).trim()
  }
  let currency: string | undefined
  let percent = false
  let unit: string | undefined
  let duration: string | undefined
  // currency before or after
  const pre = CURRENCY_PRE.exec(s)
  if (pre) {
    currency = CURRENCY_SIGNS[pre[1].toLowerCase()]
    s = s.slice(pre[0].length)
  }
  if (s.startsWith("-") || s.startsWith("+")) {
    negative = negative || s.startsWith("-")
    s = s.slice(1).trim()
  }
  if (!currency && CURRENCY_SIGN_RE.test(s)) {
    currency = CURRENCY_SIGNS[s[0]]
    s = s.slice(1).trim()
  }
  const post = CURRENCY_POST.exec(s)
  if (!currency && post) {
    currency = CURRENCY_SIGNS[post[1].toLowerCase()]
    s = s.slice(0, s.length - post[0].length)
  }
  if (s.endsWith("%")) {
    percent = true
    s = s.slice(0, -1).trim()
  }
  const u = /^(.*\d)\s*([a-zA-Z°µ²³/‰]{1,8})$/.exec(s)
  if (u && !currency && !percent) {
    const name = u[2].toLowerCase()
    if (DURATION_UNIT[name]) duration = DURATION_UNIT[name]
    else if (OTHER_UNITS.has(name)) unit = name
    else return undefined
    s = u[1].trim()
  }
  if (s.endsWith("-") && negative === false && /^\d/.test(s) && currency) s = s.slice(0, -1) // "12,-" style
  let value: number
  const out: Partial<NumScan> = {}
  let m: RegExpExecArray | null
  if (/^\d+$/.test(s)) {
    value = Number(s)
    if (s.length > 1 && s[0] === "0") out.leadingZero = true
  } else if (/^\d*\.?\d+e[+-]?\d+$/i.test(s)) value = Number(s)
  else if ((m = GROUPED.exec(s)) && !(m[4] && m[4] === m[2])) {
    const intPart = m[1] + m[3].split(m[2]).join("")
    if (!m[4] && (m[2] === "." || m[2] === ",") && m[3].length === 3) {
      // "1.234" or "1,234": a thousands group or a decimal; decided by the column
      value = Number(intPart)
      out.ambiguous = { sep: m[2] }
    } else {
      value = Number(m[4] ? `${intPart}.${m[5]}` : intPart)
      out.grouped = true
      if (m[4]) out.decSep = m[4] as "," | "."
      else if (m[2] === "." || m[2] === ",") out.decSep = m[2] === "." ? "," : "."
    }
  } else if ((m = SINGLE_SEP.exec(s))) {
    value = Number(`${m[1] || "0"}.${m[3]}`)
    out.decSep = m[2] as "," | "."
  } else return undefined
  if (!Number.isFinite(value)) return undefined
  if (negative) value = -value
  return { ...out, value, currency, percent: percent || undefined, unit, duration, censored: censored || undefined, isText: true, isInteger: Number.isInteger(value) && !out.decSep }
}

/** the value of a scanned number with the column's decimal separator */
function numberWith(scan: NumScan, decimal: "," | "."): number {
  if (!scan.ambiguous) return scan.value
  // ambiguous: scan.value read it as a thousands group
  if (scan.ambiguous.sep === decimal) return scan.value / 1000
  return scan.value
}

const MONTHS: Record<string, number> = {
  jan: 0, januar: 0, january: 0, jän: 0, jaen: 0, feb: 1, februar: 1, february: 1, mär: 2, mrz: 2, maerz: 2, märz: 2, mar: 2, march: 2, apr: 3, april: 3,
  mai: 4, may: 4, jun: 5, juni: 5, june: 5, jul: 6, juli: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8, september: 8, okt: 9, oct: 9, oktober: 9,
  october: 9, nov: 10, november: 10, dez: 11, dec: 11, dezember: 11, december: 11,
}

type DateScan = { ms: number; format: TemporalFormat; level?: TemporalGranularity; hasTime: boolean; slash?: [number, number] }

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?\s*(Z|[+-]\d{2}:?\d{2})?)?$/
const DE_RE = /^(\d{1,2})\.(\d{1,2})\.(\d{4}|\d{2})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*uhr)?)?$/i
const SLASH_RE = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2})(?:,?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?)?$/i
const YMD_SLASH_RE = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/
const DMN_RE = /^(\d{1,2})\.?[\s-]+([A-Za-zÄäÖöÜü]{3,9})\.?[\s-]+(\d{4})$/
const MDN_RE = /^([A-Za-zÄäÖöÜü]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/
const YM_RE = /^(\d{4})[-/](\d{1,2})$/
const Q_RE = /^(?:(\d{4})\s*[-/ ]?\s*Q([1-4])|Q([1-4])\s*[-/ ]?\s*(\d{4}))$/i
const W_RE = /^(\d{4})-?W(\d{2})$/i
const KW_RE = /^(?:KW|CW|WK)\s*(\d{1,2})\s*[/\s-]\s*(\d{4})$/i
const MN_RE = /^([A-Za-zÄäÖöÜü]{3,9})\.?\s+(\d{4})$/

const year2 = (y: string) => (y.length === 2 ? (Number(y) < 50 ? 2000 + Number(y) : 1900 + Number(y)) : Number(y))
const valid = (y: number, mo: number, d: number, h = 0, mi = 0, s = 0) => mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && h < 24 && mi < 60 && s < 61 && new Date(Date.UTC(y, mo - 1, d)).getUTCDate() === d

/** a date written as text: ISO, German, slash, year-month, quarter, ISO week, month name */
function scanDate(raw: unknown): DateScan | undefined {
  if (raw instanceof Date) return Number.isNaN(raw.getTime()) ? undefined : { ms: raw.getTime(), format: "date", hasTime: true }
  if (typeof raw !== "string") return undefined
  const s = raw.trim()
  if (s.length < 6 || s.length > 40) return undefined
  let m: RegExpExecArray | null
  if ((m = ISO_RE.exec(s))) {
    const [y, mo, d, h, mi, se] = [m[1], m[2], m[3], m[4] ?? "0", m[5] ?? "0", m[6] ?? "0"].map(Number)
    if (!valid(y, mo, d, h, mi, se)) return undefined
    if (m[8]) {
      const ms = Date.parse(s.replace(" ", "T"))
      return Number.isFinite(ms) ? { ms, format: "iso", hasTime: true } : undefined
    }
    return { ms: Date.UTC(y, mo - 1, d, h, mi, se), format: "iso", hasTime: m[4] !== undefined }
  }
  if ((m = DE_RE.exec(s))) {
    const y = year2(m[3])
    const [d, mo, h, mi, se] = [m[1], m[2], m[4] ?? "0", m[5] ?? "0", m[6] ?? "0"].map(Number)
    return valid(y, mo, d, h, mi, se) ? { ms: Date.UTC(y, mo - 1, d, h, mi, se), format: "de", hasTime: m[4] !== undefined } : undefined
  }
  if ((m = SLASH_RE.exec(s))) {
    const a = Number(m[1])
    const b = Number(m[2])
    const y = year2(m[3])
    let h = Number(m[4] ?? 0)
    if (m[7]?.toLowerCase() === "pm" && h < 12) h += 12
    if (m[7]?.toLowerCase() === "am" && h === 12) h = 0
    const mi = Number(m[5] ?? 0)
    const se = Number(m[6] ?? 0)
    // read as month/day first; the column decides later (any first part over 12 means day/month)
    const [mo, d] = a > 12 ? [b, a] : [a, b]
    return valid(y, mo, d, h, mi, se) ? { ms: Date.UTC(y, mo - 1, d, h, mi, se), format: a > 12 ? "dmy-slash" : "us", hasTime: m[4] !== undefined, slash: [a, b] } : undefined
  }
  if ((m = YMD_SLASH_RE.exec(s))) {
    const [y, mo, d] = [m[1], m[2], m[3]].map(Number)
    return valid(y, mo, d) ? { ms: Date.UTC(y, mo - 1, d), format: "iso", hasTime: false } : undefined
  }
  if ((m = DMN_RE.exec(s)) || (m = MDN_RE.exec(s))) {
    const dayFirst = /^\d/.test(m[1])
    const mo = MONTHS[(dayFirst ? m[2] : m[1]).toLowerCase()]
    const d = Number(dayFirst ? m[1] : m[2])
    const y = Number(m[3])
    return mo !== undefined && valid(y, mo + 1, d) ? { ms: Date.UTC(y, mo, d), format: "month-name", hasTime: false } : undefined
  }
  if ((m = YM_RE.exec(s))) {
    const y = Number(m[1])
    const mo = Number(m[2])
    return y >= 1000 && mo >= 1 && mo <= 12 ? { ms: Date.UTC(y, mo - 1, 1), format: "year-month", level: "month", hasTime: false } : undefined
  }
  if ((m = Q_RE.exec(s))) {
    const y = Number(m[1] ?? m[4])
    const q = Number(m[2] ?? m[3])
    return { ms: Date.UTC(y, (q - 1) * 3, 1), format: "year-quarter", level: "quarter", hasTime: false }
  }
  if ((m = W_RE.exec(s)) || (m = KW_RE.exec(s))) {
    const isIso = m[1].length === 4
    const y = Number(isIso ? m[1] : m[2])
    const w = Number(isIso ? m[2] : m[1])
    if (w < 1 || w > 53) return undefined
    // Monday of ISO week w
    const jan4 = Date.UTC(y, 0, 4)
    const dow = (new Date(jan4).getUTCDay() + 6) % 7
    return { ms: jan4 - dow * 864e5 + (w - 1) * 7 * 864e5, format: "iso", level: "week", hasTime: false }
  }
  if ((m = MN_RE.exec(s))) {
    const mo = MONTHS[m[1].toLowerCase()]
    return mo === undefined ? undefined : { ms: Date.UTC(Number(m[2]), mo, 1), format: "month-name", level: "month", hasTime: false }
  }
  return undefined
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const CLOCK_RE = /^(\d{1,3}):([0-5]\d)(?::([0-5]\d))?(?:\s*(am|pm|a\.m\.|p\.m\.|uhr))?$/i
const ISO_DURATION_RE = /^P(?:(\d+(?:[.,]\d+)?)W)?(?:(\d+(?:[.,]\d+)?)D)?(?:T(?:(\d+(?:[.,]\d+)?)H)?(?:(\d+(?:[.,]\d+)?)M)?(?:(\d+(?:[.,]\d+)?)S)?)?$/i
const VERSION_RE = /^(v)?(\d{1,3})\.(\d{1,3})\.(\d{1,4})([-+][\w.]+)?$/i
/** "3.685.265": a number with German thousands separators, not version 3.685.265 */
const THOUSANDS_DOTS_RE = /^\d{1,3}(?:\.\d{3}){2,}$/
/** decades: "1880s", "1880's", "the 1990s", "1990er", "1990er Jahre", "1990er-Jahre" */
const DECADE_RE = /^(?:the\s+)?(\d{3}0)\s*(?:['’]?s|er(?:[\s-]?jahre)?)$/i
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i
const URL_RE = /^(?:https?:\/\/|www\.)\S+$/i
const NUM = "(\\d+(?:[.,]\\d+)?)"
const UNIT_TAIL = "\\s*(?:[\\p{L}€$%.]+)?"
const RANGE_BETWEEN = new RegExp(`^${NUM}\\s*(?:-|–|bis|to)\\s*${NUM}${UNIT_TAIL}$`, "iu")
const RANGE_ABOVE = new RegExp(`^(?:(?:>=?|≥|über|ueber|over|above|ab)\\s*${NUM}${UNIT_TAIL}|${NUM}\\s*(?:\\+|and over|and older|or more|und älter|und mehr|plus)${UNIT_TAIL})$`, "iu")
const RANGE_BELOW = new RegExp(`^(?:<=?|≤|unter|under|below|bis)\\s*${NUM}${UNIT_TAIL}$`, "iu")
const REGION_CODE_RE = /^[A-Z]{2}-[A-Z0-9]{1,3}$/
const NUMBERED_RE = /^(\d{1,2})\s*[-–:.)]\s*\p{L}/u
const CODE_RE = /^(?=.*\d)[\w\-/.#:]{2,40}$/

// ---- name hints (German and English) -----------------------------------------------------------------------------

type Hint = "id" | "postal" | "year" | "month" | "quarter" | "week" | "date" | "lat" | "lon" | "country" | "region" | "currency" | "percent" | "duration" | "quantity" | "boolean" | "rating" | "text"

const HINTS: { hint: Hint; tokens: string[]; ends?: string[] }[] = [
  { hint: "postal", tokens: ["zip", "zipcode", "plz", "postcode", "postal", "postleitzahl"], ends: ["postleitzahl", "plz"] },
  { hint: "id", tokens: ["id", "ids", "uid", "pid", "idx", "uuid", "guid", "pseudonym", "nr", "no", "nummer", "sku", "ean", "isbn", "iban", "ref", "kennung", "schlüssel", "schluessel", "key", "code"], ends: ["nummer", "kennung", "nr"] },
  { hint: "year", tokens: ["year", "years", "jahr", "yr", "yyyy", "jahrgang", "fy"], ends: ["jahr"] },
  { hint: "quarter", tokens: ["quarter", "quartal", "qtr"] },
  { hint: "month", tokens: ["month", "monat", "mon"], ends: ["monat"] },
  { hint: "week", tokens: ["week", "woche", "kw", "wk"], ends: ["woche"] },
  { hint: "duration", tokens: ["duration", "dauer", "laufzeit", "elapsed", "latency", "latenz", "runtime", "ttl", "lieferzeit", "wartezeit", "bearbeitungszeit", "reaktionszeit", "spent", "wait", "waiting", "ms", "sec", "seconds", "sekunden", "minutes", "minuten", "hours", "stunden", "days", "tage"], ends: ["dauer", "laufzeit", "lieferzeit", "wartezeit"] },
  { hint: "date", tokens: ["date", "datum", "day", "tag", "time", "zeit", "timestamp", "ts", "created", "updated", "modified", "at", "zeitpunkt", "uhrzeit", "start", "end", "beginn", "ende", "deadline", "due", "von", "bis", "when", "geboren", "dob", "birthday", "epoch", "datetime", "uhr"], ends: ["datum", "zeitpunkt", "date", "time", "tag"] },
  { hint: "lat", tokens: ["lat", "latitude", "breite", "breitengrad"] },
  { hint: "lon", tokens: ["lon", "lng", "long", "longitude", "länge", "laenge", "längengrad", "laengengrad"] },
  { hint: "region", tokens: ["region", "bundesland", "state", "province", "provinz", "kanton", "county", "bezirk", "district"], ends: ["bundesland", "region"] },
  { hint: "country", tokens: ["country", "land", "staat", "nation", "länder", "laender", "countries", "iso2", "iso3"], ends: ["land"] },
  { hint: "currency", tokens: ["price", "preis", "revenue", "umsatz", "sales", "cost", "costs", "kosten", "amount", "betrag", "gehalt", "salary", "income", "einkommen", "profit", "gewinn", "budget", "eur", "usd", "euro", "dollar", "gbp", "chf", "fee", "gebühr", "miete", "rent", "spend", "ausgaben", "erlös", "erloes", "€", "$", "pence", "penny", "cent", "cents", "chf"], ends: ["preis", "umsatz", "kosten", "betrag", "gehalt", "gewinn", "erlös", "erloes", "euro"] },
  { hint: "percent", tokens: ["percent", "percentage", "pct", "prozent", "share", "anteil", "rate", "quote", "ratio", "proportion", "conversion", "ctr", "%"], ends: ["anteil", "quote", "rate"] },
  { hint: "quantity", tokens: ["count", "anzahl", "menge", "qty", "quantity", "total", "summe", "sum", "num", "visits", "besuche", "clicks", "klicks", "views", "users", "nutzer", "units", "stück", "stueck", "absatz", "value", "wert", "score", "gewicht", "weight", "height", "höhe", "temp", "temperature", "temperatur", "age", "alter", "distance", "entfernung", "population", "einwohner", "km", "kg", "steps", "schritte", "dose", "dosis"], ends: ["anzahl", "menge", "summe", "gewicht", "wert"] },
  { hint: "boolean", tokens: ["is", "has", "can", "ist", "hat", "flag", "active", "aktiv", "enabled", "aktiviert", "deleted", "gelöscht", "valid", "gültig", "bool", "done", "erledigt", "paid", "bezahlt", "churned", "converted"] },
  { hint: "rating", tokens: ["rating", "bewertung", "stufe", "level", "prio", "priority", "priorität", "grade", "schulnote", "rank", "rang", "platz", "severity", "schwere", "zufriedenheit", "satisfaction", "likert", "stars", "sterne", "nrs", "vas", "stage", "stadium", "grad", "schweregrad", "answer", "antwort", "size", "größe", "groesse", "kleidergröße"], ends: ["bewertung", "stufe", "zufriedenheit", "größe", "groesse"] },
  { hint: "text", tokens: ["name", "title", "titel", "label", "bezeichnung", "beschreibung", "description", "desc", "comment", "kommentar", "notiz", "note", "text", "message", "nachricht", "feedback", "bemerkung", "summary"], ends: ["beschreibung", "kommentar", "name", "bezeichnung"] },
]

/** lower-case words of a column name: "createdAt" -> created, at; "Umsatz (EUR)" -> umsatz, eur */
export function nameTokens(key: string): string[] {
  return key
    .replace(/([a-zäöü])([A-ZÄÖÜ])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9äöüß€$%]+/)
    .filter(Boolean)
}

/**
 * A German compound that ends in a hint word ("Geburtenrate", "Kaufpreis"). For "rate" the stem must be a word of
 * its own that does not end in a vowel, so "pirate", "corporate" or "moderate" are no rates.
 */
function endsWithWord(token: string, end: string): boolean {
  if (token.length <= end.length || !token.endsWith(end)) return false
  if (end !== "rate") return true
  const stem = token.slice(0, -end.length)
  return stem.length >= 4 && !/[aeiouy]$/.test(stem)
}

type NameInfo = { hints: Set<Hint>; word: Partial<Record<Hint, string>>; tokens: string[] }

function nameInfo(key: string): NameInfo {
  const tokens = nameTokens(key)
  const hints = new Set<Hint>()
  const word: Partial<Record<Hint, string>> = {}
  const lower = key.toLowerCase()
  for (const h of HINTS) {
    const t = tokens.find((x) => h.tokens.includes(x)) ?? h.ends?.find((e) => tokens.some((x) => endsWithWord(x, e))) ?? (lower.includes("%") && h.tokens.includes("%") ? "%" : undefined)
    if (t) {
      hints.add(h.hint)
      word[h.hint] = t
    }
  }
  // "number of visits", "anzahl kunden": a count, not an id
  if (hints.has("id") && (tokens.includes("of") || hints.has("quantity"))) hints.delete("id")
  // "Bundesland" ends with "land"; a region wins over a country
  if (hints.has("region")) hints.delete("country")
  return { hints, word, tokens }
}

const currencyFromName = (n: NameInfo): string | undefined => {
  for (const t of n.tokens) {
    if (t === "eur" || t === "euro" || t === "€" || t.endsWith("euro")) return "EUR"
    if (t === "usd" || t === "dollar" || t === "$") return "USD"
    if (t === "gbp") return "GBP"
    if (t === "chf") return "CHF"
  }
  return undefined
}

const durationUnitFromName = (n: NameInfo): string | undefined => {
  for (const t of n.tokens) {
    if (t === "ms" || t === "millisekunden" || t === "milliseconds") return "ms"
    if (t === "s" || t === "sec" || t === "seconds" || t === "sekunden" || t === "sek") return "s"
    if (t === "min" || t === "minutes" || t === "minuten") return "min"
    if (t === "h" || t === "std" || t === "hours" || t === "stunden") return "h"
    if (t === "d" || t === "days" || t === "tage" || t === "tagen") return "d"
  }
  return undefined
}

// ---- reference lists ---------------------------------------------------------------------------------------------

/** roman numerals (stages, classes); need three levels or exactly I and II */
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"]

/** known orders of levels, lowest first (matched case-insensitively) */
const ORDINAL_SCALES: string[][] = [
  ["xxs", "xs", "s", "m", "l", "xl", "xxl", "xxxl", "3xl"],
  ["very low", "low", "medium", "high", "very high"],
  ["sehr niedrig", "niedrig", "mittel", "hoch", "sehr hoch"],
  ["gering", "mittel", "hoch"],
  ["klein", "mittel", "groß"],
  ["small", "medium", "large", "extra large"],
  ["none", "minor", "moderate", "major", "critical"],
  ["trivial", "minor", "major", "critical", "blocker"],
  ["niedrig", "normal", "hoch", "kritisch"],
  ["low", "normal", "high", "critical"],
  ["low", "normal", "high", "urgent"],
  ["ungenügend", "mangelhaft", "ausreichend", "befriedigend", "gut", "sehr gut"],
  ["very poor", "poor", "fair", "good", "very good", "excellent"],
  ["poor", "fair", "good", "excellent"],
  ["schlecht", "mäßig", "gut", "sehr gut"],
  ["sehr schlecht", "schlecht", "neutral", "gut", "sehr gut"],
  ["strongly disagree", "disagree", "neutral", "agree", "strongly agree"],
  ["stimme gar nicht zu", "stimme nicht zu", "teils teils", "stimme zu", "stimme voll zu"],
  ["stimme überhaupt nicht zu", "stimme eher nicht zu", "neutral", "stimme eher zu", "stimme voll und ganz zu"],
  ["never", "rarely", "sometimes", "often", "always"],
  ["nie", "selten", "manchmal", "oft", "immer"],
  ["bronze", "silber", "gold", "platin"],
  ["bronze", "silver", "gold", "platinum"],
  ["free", "basic", "pro", "enterprise"],
  ["beginner", "intermediate", "advanced", "expert"],
  ["anfänger", "fortgeschritten", "experte"],
  ["q1", "q2", "q3", "q4"],
  ROMAN,
  ["mo", "di", "mi", "do", "fr", "sa", "so"],
  ["montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag"],
  ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
  ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"],
  ["januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember"],
  ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"],
  ["jan", "feb", "mär", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "dez"],
  ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"],
]

// ---- detection of one column -------------------------------------------------------------------------------------

type Guess = { type: DataType; facets: TypeFacets; confidence: number; reasons: [ReasonCode, MessageVars?][] }

const round2 = (x: number) => Math.round(x * 100) / 100

/** spread sample of the non-empty values */
function sample<T>(values: T[], n: number): T[] {
  if (values.length <= n) return values
  const out: T[] = []
  const step = values.length / n
  for (let i = 0; i < n; i++) out.push(values[Math.floor(i * step)])
  return out
}

function sortednessOf(nums: number[]): Sortedness {
  if (nums.length < 2) return "constant"
  let up = true
  let down = true
  let same = true
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] < nums[i - 1]) up = false
    if (nums[i] > nums[i - 1]) down = false
    if (nums[i] !== nums[i - 1]) same = false
  }
  return same ? "constant" : up ? "ascending" : down ? "descending" : "unsorted"
}

const UNIX_S: [number, number] = [946684800, 4102444800] // 2000-01-01 .. 2100-01-01
const UNIX_MS: [number, number] = [UNIX_S[0] * 1000, UNIX_S[1] * 1000]
const inRange = (xs: number[], [lo, hi]: [number, number]) => xs.every((x) => x >= lo && x <= hi)

function granularityOf(ms: number[], format: TemporalFormat, levels: (TemporalGranularity | undefined)[], hasTime: boolean): TemporalGranularity {
  const fixed = levels.find(Boolean)
  if (fixed && levels.every((l) => l === fixed)) return fixed
  if (format === "year") return "year"
  const d = ms.map((x) => new Date(x))
  const utcMidnight = d.every((x) => x.getUTCHours() === 0 && x.getUTCMinutes() === 0 && x.getUTCSeconds() === 0)
  const localMidnight = format === "date" && d.every((x) => x.getHours() === 0 && x.getMinutes() === 0 && x.getSeconds() === 0)
  if (hasTime && !utcMidnight && !localMidnight) {
    if (d.some((x) => x.getUTCSeconds() !== 0 || x.getUTCMilliseconds() !== 0)) return "second"
    if (d.some((x) => x.getUTCMinutes() !== 0)) return "minute"
    return "hour"
  }
  const get = localMidnight && !utcMidnight ? (x: Date) => [x.getDate(), x.getMonth()] : (x: Date) => [x.getUTCDate(), x.getUTCMonth()]
  const parts = d.map(get)
  if (parts.every(([day]) => day === 1)) {
    if (parts.every(([, mo]) => mo === 0) && new Set(ms).size > 1) return "year"
    const months = new Set(parts.map(([, mo]) => mo))
    if (months.size > 1 && [...months].every((mo) => mo % 3 === 0)) return "quarter"
    if (new Set(ms).size > 1) return "month"
  }
  const uniq = [...new Set(ms)].sort((a, b) => a - b)
  if (uniq.length > 2 && uniq.slice(1).every((x, i) => (x - uniq[i]) % (7 * 864e5) === 0)) return "week"
  return "day"
}

type GuessOptions = { excelDates: boolean; decimal?: "," | "."; csvDecimal?: "," | "."; dayFirst?: boolean; hasEmpty?: boolean }

const CHECK_MARKS = new Set(["x", "✓", "✔", "☑", "☒", "*"])

/** semantic version order: 1.2.10 after 1.2.9 */
function compareVersions(a: string, b: string): number {
  const pa = VERSION_RE.exec(a)
  const pb = VERSION_RE.exec(b)
  if (!pa || !pb) return a < b ? -1 : a > b ? 1 : 0
  for (const i of [2, 3, 4]) {
    const d = Number(pa[i]) - Number(pb[i])
    if (d) return d
  }
  // a pre-release ("1.0.0-beta") comes before the release
  return (pa[5] ? 0 : 1) - (pb[5] ? 0 : 1) || (a < b ? -1 : a > b ? 1 : 0)
}

/** lower bound of a range label for sorting ("<18" first, "65+" after "40-64"), or undefined */
function rangeKey(s: string): number | undefined {
  const num = (x: string) => Number(x.replace(",", "."))
  let m: RegExpExecArray | null
  if ((m = RANGE_BETWEEN.exec(s))) return num(m[1])
  if ((m = RANGE_BELOW.exec(s))) return num(m[1]) - 1e-6
  if ((m = RANGE_ABOVE.exec(s))) return num(m[1] ?? m[2]) + 1e-6
  return undefined
}

/** seconds of an ISO 8601 duration without years and months (PT1H30M, P2DT3H) */
function isoDurationSeconds(s: string): number | undefined {
  const m = ISO_DURATION_RE.exec(s.trim())
  if (!m || !m.slice(1).some(Boolean)) return undefined
  const [w, d, h, mi, se] = m.slice(1).map((x) => (x ? Number(x.replace(",", ".")) : 0))
  return w * 604800 + d * 86400 + h * 3600 + mi * 60 + se
}

/** seconds of clock text ("1:30" = 1 h 30 min, "12:05:33") */
function clockSeconds(s: string): number | undefined {
  const m = CLOCK_RE.exec(s.trim())
  if (!m) return undefined
  let h = Number(m[1])
  const suffix = m[4]?.toLowerCase().replace(/\./g, "")
  if (suffix === "pm" && h < 12) h += 12
  if (suffix === "am" && h === 12) h = 0
  return h * 3600 + Number(m[2]) * 60 + Number(m[3] ?? 0)
}

function guessColumn(key: string, raw: unknown[], opts: GuessOptions): Guess & { decimal?: "," | "."; slashDayFirst?: boolean } {
  const name = nameInfo(key)
  const h = name.hints
  const values = raw
  const n = values.length
  if (!n) return { type: "unknown", facets: {}, confidence: 0, reasons: [["allEmpty"]] }
  const nameReason = (hint: Hint, type: DataType): [ReasonCode, MessageVars] => ["nameHint", { column: key, word: name.word[hint], type }]

  // booleans
  const bools = values.map(boolOf)
  const boolCount = bools.filter((b) => b !== undefined).length
  const distinctTokens = new Set(values.map((v) => String(v).trim().toLowerCase()))
  // a checkbox column: one mark and empty cells
  if (distinctTokens.size === 1 && opts.hasEmpty && CHECK_MARKS.has([...distinctTokens][0])) {
    const mark = String(values[0]).trim()
    const reasons: Guess["reasons"] = [["checkboxMarks", { mark }]]
    if (h.has("boolean")) reasons.unshift(nameReason("boolean", "boolean"))
    return { type: "boolean", facets: { checkbox: true }, confidence: h.has("boolean") ? 0.92 : 0.8, reasons }
  }
  if (boolCount / n >= 0.95 && distinctTokens.size <= 2) {
    // both yes and no must appear (or the name says so): "x, y" or "n, n" are not booleans
    const sides = new Set(bools.filter((b) => b !== undefined))
    if (sides.size === 2 || h.has("boolean")) {
      const reasons: Guess["reasons"] = [["booleanTokens", { values: [...distinctTokens].slice(0, 2).join(", ") }]]
      if (h.has("boolean")) reasons.unshift(nameReason("boolean", "boolean"))
      return { type: "boolean", facets: {}, confidence: h.has("boolean") ? 0.97 : 0.9, reasons }
    }
  }

  const strings = values.filter((v): v is string => typeof v === "string").map((s) => s.trim())

  // version numbers ("1.2.0", "v2.10.3"): never dates or codes; ordered like releases
  // (a dotted value that reads as a date, such as "1.2.26" or "10.05.2026", stays a date)
  const versions = strings.filter((s) => VERSION_RE.test(s) && !THOUSANDS_DOTS_RE.test(s) && !scanDate(s))
  if (versions.length / n >= 0.8) {
    const distinct = [...new Set(strings)]
    const order = [...distinct].sort(compareVersions)
    const reasons: Guess["reasons"] = [["versionStrings", { example: order[order.length - 1] }]]
    return distinct.length <= 50 && versions.length === n ? { type: "ordinal", facets: { order }, confidence: 0.85, reasons } : { type: "nominal", facets: {}, confidence: 0.8, reasons }
  }

  // decades ("1880s", "1990er"): ordered by their first year, never durations in seconds
  const decades = strings.map((s) => DECADE_RE.exec(s))
  if (decades.filter(Boolean).length === n && strings.length === n) {
    const order = [...new Set(strings)].sort((a, b) => Number(DECADE_RE.exec(a)![1]) - Number(DECADE_RE.exec(b)![1]) || (a < b ? -1 : 1))
    const reasons: Guess["reasons"] = [["decades", { order: order.length > 4 ? `${order.slice(0, 3).join(" < ")} < …` : order.join(" < ") }]]
    if (h.has("year") || h.has("date")) reasons.unshift(nameReason(h.has("year") ? "year" : "date", "ordinal"))
    return { type: "ordinal", facets: { order }, confidence: 0.9, reasons }
  }

  // dates (text or Date objects)
  const dates = values.map(scanDate)
  const dateCount = dates.filter(Boolean).length
  const nums = values.map(scanNumber)
  const numCount = nums.filter(Boolean).length
  if (dateCount / n >= 0.8 && dateCount >= numCount) {
    const ds = dates.filter(Boolean) as DateScan[]
    const formats = new Map<TemporalFormat, number>()
    for (const d of ds) formats.set(d.format, (formats.get(d.format) ?? 0) + 1)
    let format = [...formats.entries()].sort((a, b) => b[1] - a[1])[0][0]
    // slash dates: any first part over 12 means day/month for the whole column
    let slashDayFirst: boolean | undefined
    let ms = ds.map((d) => d.ms)
    let orderAmbiguous: string | undefined
    if (ds.some((d) => d.slash)) {
      const firstOver = ds.some((d) => d.slash && d.slash[0] > 12)
      const secondOver = ds.some((d) => d.slash && d.slash[1] > 12)
      // no part over 12: the column cannot tell; the option decides (default month first)
      if (!firstOver && !secondOver) orderAmbiguous = String(values[dates.findIndex((d) => d?.slash)]).trim()
      slashDayFirst = firstOver || (!secondOver && !!opts.dayFirst)
      if (slashDayFirst) {
        format = "dmy-slash"
        ms = ds.map((d) => (d.slash ? reparseSlash(d, true) : d.ms))
      } else format = "us"
    }
    const share = dateCount / n
    const granularity = granularityOf(ms, format, ds.map((d) => d.level), ds.some((d) => d.hasTime))
    const reasons: Guess["reasons"] = [["dateFormat", { share: shareText(share), format }], ["granularity", { granularity }]]
    if (orderAmbiguous) reasons.push(["dateOrderAmbiguous", { example: orderAmbiguous, order: slashDayFirst ? "dd/mm" : "mm/dd" }])
    if (h.has("date") || h.has("month") || h.has("year")) reasons.unshift(nameReason(h.has("date") ? "date" : h.has("month") ? "month" : "year", "temporal"))
    if (share < 0.98) reasons.push(["mixedValues", { share: shareText(1 - share) }])
    const confidence = round2(Math.min(0.99, share * (orderAmbiguous ? 0.75 : format === "us" || format === "dmy-slash" ? 0.85 : 0.97) + (h.has("date") ? 0.03 : 0)))
    return { type: "temporal", facets: { granularity, temporalFormat: format }, confidence, reasons, slashDayFirst }
  }

  // clock text "08:30", "14:30 Uhr", "2:15 pm" (time of day) or "1:30", "125:10" (duration)
  const clocks = strings.map((s) => CLOCK_RE.exec(s)).filter((m): m is RegExpExecArray => !!m)
  if (clocks.length / n >= 0.9) {
    const overDay = clocks.some((m) => Number(m[1]) > 23)
    const suffix = clocks.some((m) => m[4])
    const padded = clocks.every((m) => m[1].length === 2)
    const timeName = h.has("date") && !h.has("duration")
    if (!overDay && !h.has("duration") && (suffix || timeName || padded)) {
      const secs = clocks.map((m) => clockSeconds(m[0]) ?? 0)
      const granularity: TemporalGranularity = clocks.some((m) => m[3] && m[3] !== "00") ? "second" : secs.some((x) => x % 3600) ? "minute" : "hour"
      const reasons: Guess["reasons"] = [["timeOfDay"], ["granularity", { granularity }]]
      if (timeName) reasons.unshift(nameReason("date", "temporal"))
      return { type: "temporal", facets: { granularity, temporalFormat: "time" }, confidence: suffix || timeName ? 0.92 : 0.75, reasons }
    }
    const reasons: Guess["reasons"] = [["durationClock"]]
    if (h.has("duration")) reasons.unshift(nameReason("duration", "duration"))
    return { type: "duration", facets: { unit: "h" }, confidence: h.has("duration") || overDay ? 0.92 : 0.7, reasons }
  }

  // ISO 8601 durations "PT1H30M"
  if (strings.filter((s) => isoDurationSeconds(s) !== undefined).length / n >= 0.9) {
    const reasons: Guess["reasons"] = [["durationIso"]]
    if (h.has("duration")) reasons.unshift(nameReason("duration", "duration"))
    return { type: "duration", facets: { unit: "s" }, confidence: 0.95, reasons }
  }

  // numbers (JS numbers or text)
  if (numCount / n >= 0.8) return { ...guessNumeric(key, name, values, nums, opts), slashDayFirst: undefined }

  // ---- text values
  const distinct = new Set(strings)
  const lowerVals = strings.map((s) => s.toLowerCase())
  const lowerDistinct = [...new Set(lowerVals)]
  const isUnique = distinct.size === strings.length && strings.length === n
  if (strings.filter((s) => UUID_RE.test(s)).length / n >= 0.9) return { type: "id", facets: {}, confidence: 0.98, reasons: [["uuid"]] }
  if (strings.filter((s) => EMAIL_RE.test(s)).length / n >= 0.9) return { type: "id", facets: {}, confidence: 0.9, reasons: [["emailValues"]] }
  if (strings.filter((s) => URL_RE.test(s)).length / n >= 0.9) return { type: "id", facets: {}, confidence: 0.88, reasons: [["urlValues"]] }
  if (strings.filter((s) => /^(\{[\s\S]*\}|\[[\s\S]*\])$/.test(s)).length / n >= 0.9) return { type: "text", facets: {}, confidence: 0.9, reasons: [["jsonValues"]] }

  // ordinal: known scales
  if (lowerDistinct.length >= 2) {
    for (const scale of ORDINAL_SCALES) {
      if (lowerDistinct.every((v) => scale.includes(v))) {
        if (scale === ROMAN && lowerDistinct.length < 3 && !(lowerDistinct.length === 2 && lowerDistinct.includes("i") && lowerDistinct.includes("ii"))) continue
        // single letters (S, M, L) only with at least two of them and no other text
        const order = scale.filter((s) => lowerDistinct.includes(s)).map((s) => strings[lowerVals.indexOf(s)])
        return { type: "ordinal", facets: { order }, confidence: lowerDistinct.length >= 3 ? 0.92 : 0.78, reasons: [["ordinalScale", { order: order.join(" < ") }]] }
      }
    }
    // numbered levels "1 - schlecht", "5: sehr gut"
    if (strings.filter((s) => NUMBERED_RE.test(s)).length / n >= 0.9 && distinct.size <= 12) {
      const order = [...distinct].sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
      return { type: "ordinal", facets: { order }, confidence: 0.86, reasons: [["ordinalNumbered", { example: order[0] }]] }
    }
    // ranges "0-17", "18-39", "65+", "<5": ordered by the lower bound; at least one real "a-b" range
    const keys = [...distinct].map((v) => [v, rangeKey(v)] as const)
    const ranged = strings.filter((v) => rangeKey(v) !== undefined).length
    if (ranged / n >= 0.9 && distinct.size <= 30 && strings.some((v) => RANGE_BETWEEN.test(v))) {
      const order = keys.filter(([, k]) => k !== undefined).sort((a, b) => a[1]! - b[1]! || (a[0] < b[0] ? -1 : 1)).map(([v]) => v)
      return { type: "ordinal", facets: { order }, confidence: 0.85, reasons: [["ordinalRanges", { order: order.join(" < ") }]] }
    }
  }

  // geo
  if (strings.filter((s) => REGION_CODE_RE.test(s)).length / n >= 0.9) {
    const reasons: Guess["reasons"] = [["regionCodes"]]
    if (h.has("region")) reasons.unshift(nameReason("region", "geo"))
    return { type: "geo", facets: { geo: "region" }, confidence: 0.92, reasons }
  }
  const matches = strings.map(countryMatch)
  const countryNames = matches.filter((x) => x === "name").length
  const alpha2 = matches.filter((x) => x === "alpha2").length
  const alpha3 = matches.filter((x) => x === "alpha3").length
  const regionNames = lowerVals.filter(isRegionName).length
  const stateCodes = Math.max(strings.filter(isUsStateCode).length, strings.filter(isDeStateCode).length)
  // with a region name, state codes and names count; values decide, the name breaks the tie with countries
  if (h.has("region") && (regionNames + stateCodes) / n >= 0.6) {
    return { type: "geo", facets: { geo: "region" }, confidence: 0.92, reasons: [nameReason("region", "geo"), ["regionCodes"]] }
  }
  if (h.has("country") && (countryNames + alpha2 + alpha3) / n >= 0.6) {
    return { type: "geo", facets: { geo: "country" }, confidence: 0.95, reasons: [nameReason("country", "geo"), ["countryValues", { share: shareText((countryNames + alpha2 + alpha3) / n) }]] }
  }
  // by the values alone: names, three-letter codes, or two-letter codes that are not all US states
  const countryShare = Math.max(countryNames, alpha3) / n
  if (countryShare >= 0.8 && lowerDistinct.length >= 2 && regionNames <= countryNames) {
    return { type: "geo", facets: { geo: "country" }, confidence: round2(Math.min(0.9, 0.55 + 0.3 * countryShare)), reasons: [["countryValues", { share: shareText(countryShare) }]] }
  }
  if (alpha2 / n >= 0.9 && lowerDistinct.length >= 4 && strings.some((s) => !isUsStateCode(s))) {
    return { type: "geo", facets: { geo: "country" }, confidence: 0.7, reasons: [["countryValues", { share: shareText(alpha2 / n) }]] }
  }
  if (regionNames / n >= 0.8 && (h.has("region") || lowerDistinct.length >= 3)) {
    const reasons: Guess["reasons"] = [["regionCodes"]]
    if (h.has("region")) reasons.unshift(nameReason("region", "geo"))
    return { type: "geo", facets: { geo: "region" }, confidence: h.has("region") ? 0.9 : 0.72, reasons }
  }

  // ids
  if (h.has("id")) {
    const reasons: Guess["reasons"] = [nameReason("id", "id")]
    if (isUnique) reasons.push(["uniqueValues", { count: n }])
    return { type: "id", facets: {}, confidence: isUnique ? 0.93 : 0.75, reasons }
  }
  if (isUnique && n >= 5 && strings.every((s) => CODE_RE.test(s) && !/\s/.test(s))) {
    return { type: "id", facets: {}, confidence: 0.78, reasons: [["uniqueValues", { count: n }]] }
  }

  // long text
  const avgLen = strings.reduce((a, s) => a + s.length, 0) / Math.max(1, strings.length)
  const avgWords = strings.reduce((a, s) => a + s.split(/\s+/).length, 0) / Math.max(1, strings.length)
  if (avgLen > 40 || avgWords > 6 || (h.has("text") && avgWords > 3 && distinct.size / n > 0.8)) {
    const reasons: Guess["reasons"] = [["longText", { length: Math.round(avgLen) }]]
    if (h.has("text")) reasons.unshift(nameReason("text", "text"))
    return { type: "text", facets: {}, confidence: 0.85, reasons }
  }

  // nominal
  const reasons: Guess["reasons"] = []
  let confidence = 0.82
  if (distinct.size <= 12) reasons.push(["fewValues", { count: distinct.size }])
  else if (distinct.size / n > 0.9 && n >= 20) {
    reasons.push(["manyValues", { count: distinct.size }])
    confidence = 0.62
  }
  if (numCount / n >= 0.5) {
    reasons.push(["mixedValues", { share: shareText(1 - numCount / n) }])
    confidence = 0.55
  }
  if (!reasons.length) reasons.push(["fewValues", { count: distinct.size }])
  return { type: "nominal", facets: {}, confidence, reasons }
}

function reparseSlash(d: DateScan, dayFirst: boolean): number {
  if (!d.slash) return d.ms
  const date = new Date(d.ms)
  const [a, b] = d.slash
  const [mo, day] = dayFirst ? [b, a] : [a, b]
  return Date.UTC(date.getUTCFullYear(), mo - 1, day, date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds())
}

/** the most frequent entry and all distinct entries, most frequent first */
function tally(items: string[]): { top: string; all: string[] } {
  const counts = new Map<string, number>()
  for (const x of items) counts.set(x, (counts.get(x) ?? 0) + 1)
  const all = [...counts.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([x]) => x)
  return { top: all[0], all }
}

/** a valid calendar date written as the integer YYYYMMDD */
const isYyyymmdd = (x: number) => {
  if (x < 19000101 || x > 21001231) return false
  const y = Math.floor(x / 10000)
  const mo = Math.floor(x / 100) % 100
  return valid(y, mo, x % 100)
}

function guessNumeric(key: string, name: NameInfo, values: unknown[], scans: (NumScan | undefined)[], opts: GuessOptions): Guess & { decimal?: "," | "." } {
  const h = name.hints
  const n = values.length
  const ok = scans.filter(Boolean) as NumScan[]
  const share = ok.length / n
  const nameReason = (hint: Hint, type: DataType): [ReasonCode, MessageVars] => ["nameHint", { column: key, word: name.word[hint], type }]
  const texts = ok.filter((s) => s.isText)
  // decimal separator of the column: explicit, then evidence, then the CSV hint, then "."
  let decimal = opts.decimal
  let decimalGuessed = false
  if (!decimal) {
    const comma = texts.filter((s) => s.decSep === ",").length
    const dot = texts.filter((s) => s.decSep === ".").length
    decimal = comma > dot ? "," : dot > comma ? "." : (opts.csvDecimal ?? ".")
    decimalGuessed = comma === 0 && dot === 0
  }
  const nums = ok.map((s) => numberWith(s, decimal))
  const reasons: Guess["reasons"] = []
  // lowered by doubts that do not change the type (ambiguous separators, mixed units)
  let doubt = 1
  const mixed = (): void => {
    if (share < 0.97) reasons.push(["mixedValues", { share: shareText(1 - share) }])
  }
  const conf = (c: number) => round2(Math.min(0.99, c * doubt * (share < 0.97 ? share : 1)))
  // "1.250" with no value that tells the separator: either 1250 or 1.25
  const ambiguousText = decimalGuessed ? texts.find((s) => s.ambiguous) : undefined
  if (ambiguousText) {
    const i = scans.indexOf(ambiguousText)
    reasons.push(["decimalAmbiguous", { example: String(values[i]).trim(), decimal }])
    doubt *= 0.85
  }
  const censored = ok.filter((s) => s.censored).length
  if (censored) reasons.push(["censoredValues", { count: censored }])
  const mixedUnits = (list: string[]): void => {
    if (list.length > 1) {
      reasons.push(["mixedUnits", { units: list.join(", ") }])
      doubt *= 0.7
    }
  }
  const textual = texts.length / Math.max(1, ok.length) >= 0.5
  // CSV is always text; say so only when it matters (a decimal comma)
  if (textual && !(opts.csvDecimal && decimal === ".")) reasons.push(["numbersAsText", { decimal }])
  if (texts.some((s) => s.grouped || (s.ambiguous && s.ambiguous.sep !== decimal))) reasons.push(["thousands"])
  const allInt = nums.every((x) => Number.isInteger(x)) && ok.every((s) => !s.decSep || s.isInteger)
  const min = Math.min(...nums)
  const max = Math.max(...nums)
  const distinct = new Set(nums)
  const unique = distinct.size === n

  // codes with leading zeros: postal codes or ids, never amounts
  const leading = ok.filter((s) => s.leadingZero).length
  if (leading > 0 && allInt) {
    const strs = values.map((v) => String(v).trim())
    const lens = new Set(strs.map((s) => s.length))
    if (h.has("postal") || (lens.size === 1 && [4, 5].includes([...lens][0]) && !h.has("id"))) {
      const r: Guess["reasons"] = h.has("postal") ? [nameReason("postal", "geo"), ["postalCode"]] : [["leadingZeros"], ["postalCode"]]
      return { type: "geo", facets: { geo: "postal" }, confidence: h.has("postal") ? 0.95 : 0.7, reasons: r }
    }
    const r: Guess["reasons"] = [["leadingZeros"]]
    if (unique) r.push(["uniqueValues", { count: n }])
    return { type: unique || h.has("id") ? "id" : "nominal", facets: {}, confidence: 0.82, reasons: r }
  }
  if (h.has("postal") && allInt && min >= 1000 && max <= 99999) {
    return { type: "geo", facets: { geo: "postal" }, confidence: 0.93, reasons: [nameReason("postal", "geo"), ["postalCode"]] }
  }

  // signs written into the values
  const curr = ok.filter((s) => s.currency)
  if (curr.length / ok.length >= 0.5) {
    const { top: currency, all } = tally(curr.map((s) => s.currency!))
    reasons.unshift(["currencySymbol", { currency }])
    mixedUnits(all)
    mixed()
    return { type: "currency", facets: { currency, decimal: textual ? decimal : undefined }, confidence: conf(0.96), reasons, decimal }
  }
  if (ok.filter((s) => s.percent).length / ok.length >= 0.5) {
    reasons.unshift(["percentSign"])
    mixed()
    return { type: "percent", facets: { percentScale: "hundred", decimal: textual ? decimal : undefined }, confidence: conf(0.96), reasons, decimal }
  }
  const durs = ok.filter((s) => s.duration)
  if (durs.length / ok.length >= 0.5) {
    const { top: unit, all } = tally(durs.map((s) => s.duration!))
    reasons.unshift(["durationUnit", { unit }])
    mixedUnits(all)
    mixed()
    return { type: "duration", facets: { unit, decimal: textual ? decimal : undefined }, confidence: conf(0.9), reasons, decimal }
  }
  const units = ok.filter((s) => s.unit)
  if (units.length / ok.length >= 0.5) {
    const { top: unit, all } = tally(units.map((s) => s.unit!))
    reasons.unshift(["unitSuffix", { unit }])
    mixedUnits(all)
    mixed()
    return { type: "quantitative", facets: { unit, decimal: textual ? decimal : undefined }, confidence: conf(0.9), reasons, decimal }
  }
  const facetsBase: TypeFacets = textual ? { decimal } : {}

  // coordinates by name and range
  if (h.has("lat") && min >= -90 && max <= 90) return { type: "geo", facets: { geo: "lat" }, confidence: conf(0.95), reasons: [["latRange", { column: key }], ...reasons], decimal }
  if (h.has("lon") && min >= -180 && max <= 180) return { type: "geo", facets: { geo: "lon" }, confidence: conf(0.93), reasons: [["lonRange", { column: key }], ...reasons], decimal }

  if (allInt) {
    // 0/1
    if ([...distinct].every((x) => x === 0 || x === 1) && distinct.size <= 2) {
      if (h.has("boolean")) return { type: "boolean", facets: {}, confidence: 0.9, reasons: [nameReason("boolean", "boolean"), ["booleanTokens", { values: "0, 1" }]] }
      if (!h.has("quantity") && !h.has("currency") && !h.has("percent") && distinct.size === 2) return { type: "boolean", facets: {}, confidence: 0.55, reasons: [["binaryNumbers"]] }
    }
    // dates written as YYYYMMDD (20260131): every value a valid calendar date, no amount in the name
    if (min >= 19000101 && max <= 21001231 && distinct.size >= 2 && nums.every(isYyyymmdd) && !h.has("currency") && !h.has("quantity") && !h.has("id")) {
      const ms = nums.map((x) => Date.UTC(Math.floor(x / 10000), (Math.floor(x / 100) % 100) - 1, x % 100))
      const r: Guess["reasons"] = [["yyyymmdd"]]
      if (h.has("date")) r.unshift(nameReason("date", "temporal"))
      return { type: "temporal", facets: { granularity: granularityOf(ms, "yyyymmdd", [], false), temporalFormat: "yyyymmdd" }, confidence: conf(h.has("date") ? 0.95 : 0.8), reasons: r, decimal }
    }
    // months written as YYYYMM (202601) in a column named month
    if (h.has("month") && min >= 180001 && max <= 210012 && distinct.size >= 2 && nums.every((x) => x % 100 >= 1 && x % 100 <= 12)) {
      return { type: "temporal", facets: { granularity: "month", temporalFormat: "yyyymm" }, confidence: conf(0.9), reasons: [nameReason("month", "temporal"), ["yyyymm"]], decimal }
    }
    // years
    if (min >= 1800 && max <= 2100) {
      const sorted = sortednessOf(nums)
      if (h.has("year")) return { type: "temporal", facets: { granularity: "year", temporalFormat: "year" }, confidence: conf(0.96), reasons: [["yearByName", { min, max, column: key }]], decimal }
      if (h.has("quantity") || h.has("currency") || h.has("percent") || h.has("id")) reasons.push(["yearRejected"])
      else if (distinct.size >= 2 && max - min <= 100 && (sorted === "ascending" || sorted === "descending")) {
        return { type: "temporal", facets: { granularity: "year", temporalFormat: "year" }, confidence: conf(0.66), reasons: [["yearByRange", { min, max }]], decimal }
      }
    }
    // Unix timestamps
    const sorted = sortednessOf(nums)
    if (inRange(nums, UNIX_MS) && !h.has("currency") && !h.has("quantity")) {
      const ms = nums
      const r: Guess["reasons"] = [["unixMs"]]
      if (h.has("date")) r.unshift(nameReason("date", "temporal"))
      return { type: "temporal", facets: { granularity: granularityOf(ms, "unix-ms", [], true), temporalFormat: "unix-ms" }, confidence: conf(h.has("date") ? 0.95 : 0.78), reasons: r, decimal }
    }
    if (inRange(nums, UNIX_S) && (h.has("date") || (sorted === "ascending" && !h.has("currency") && !h.has("quantity") && !h.has("id")))) {
      const r: Guess["reasons"] = [["unixSeconds"]]
      if (h.has("date")) r.unshift(nameReason("date", "temporal"))
      return { type: "temporal", facets: { granularity: granularityOf(nums.map((x) => x * 1000), "unix-s", [], true), temporalFormat: "unix-s" }, confidence: conf(h.has("date") ? 0.92 : 0.6), reasons: r, decimal }
    }
    if (opts.excelDates && min >= 20000 && max <= 80000 && !h.has("currency") && !h.has("quantity")) {
      const r: Guess["reasons"] = [["excelSerial"]]
      if (h.has("date")) r.unshift(nameReason("date", "temporal"))
      return { type: "temporal", facets: { granularity: "day", temporalFormat: "excel" }, confidence: conf(h.has("date") ? 0.95 : 0.8), reasons: r, decimal }
    }
    // footnote numbers point to a note: codes, never amounts
    if (name.tokens.some((t) => ["footnote", "footnotes", "fußnote", "fussnote", "fn"].includes(t))) {
      return { type: "nominal", facets: {}, confidence: conf(0.8), reasons: [["nameHint", { column: key, word: name.tokens.find((t) => t.includes("note") || t === "fn"), type: "nominal" }], ["fewValues", { count: distinct.size }]], decimal }
    }
    // ids
    if (h.has("id")) {
      const r: Guess["reasons"] = [nameReason("id", "id")]
      if (unique) r.push(["uniqueValues", { count: n }])
      return { type: "id", facets: {}, confidence: conf(unique ? 0.93 : 0.78), reasons: r, decimal }
    }
    // ratings 1..5, 0..10
    if (h.has("rating") && min >= 0 && max <= 10 && distinct.size <= 11) {
      const order = [...distinct].sort((a, b) => a - b).map(String)
      return { type: "ordinal", facets: { order }, confidence: conf(0.86), reasons: [nameReason("rating", "ordinal"), ["ratingScale", { min, max }]], decimal }
    }
    if (unique && n >= 5 && sorted === "ascending" && !h.has("quantity") && !h.has("currency") && !h.has("percent") && !h.has("duration") && !h.has("year") && (min === 0 || min === 1) && nums.every((x, i) => i === 0 || x - nums[i - 1] === 1)) {
      return { type: "id", facets: {}, confidence: 0.6, reasons: [["sequentialIntegers"], ["uniqueValues", { count: n }]], decimal }
    }
  }

  // by name
  if (h.has("currency")) {
    const currency = currencyFromName(name)
    reasons.unshift(nameReason("currency", "currency"), ["currencyName"])
    mixed()
    return { type: "currency", facets: { ...facetsBase, currency }, confidence: conf(currency ? 0.88 : 0.8), reasons, decimal }
  }
  const explicitPercent = name.tokens.some((t) => ["percent", "percentage", "pct", "prozent", "prozentpunkte", "%"].includes(t)) || /prozent|percent/i.test(key)
  if (h.has("percent") && explicitPercent && (min < 0 || max > 100)) {
    reasons.unshift(nameReason("percent", "percent"))
    mixed()
    return { type: "percent", facets: { ...facetsBase, percentScale: "hundred" }, confidence: conf(0.8), reasons, decimal }
  }
  if (h.has("percent") && min >= 0) {
    if (max <= 1) {
      reasons.unshift(nameReason("percent", "percent"), ["percentRange", { min, max }])
      mixed()
      return { type: "percent", facets: { ...facetsBase, percentScale: "unit" }, confidence: conf(0.86), reasons, decimal }
    }
    if (max <= 100) {
      reasons.unshift(nameReason("percent", "percent"), ["percentRange", { min, max }])
      mixed()
      return { type: "percent", facets: { ...facetsBase, percentScale: "hundred" }, confidence: conf(0.76), reasons, decimal }
    }
  }
  if (h.has("duration")) {
    const unit = durationUnitFromName(name)
    reasons.unshift(nameReason("duration", "duration"))
    mixed()
    return { type: "duration", facets: { ...facetsBase, unit }, confidence: conf(0.82), reasons, decimal }
  }
  reasons.unshift(["numbers", { share: shareText(share) }])
  if (h.has("quantity")) reasons.unshift(nameReason("quantity", "quantitative"))
  mixed()
  return { type: "quantitative", facets: facetsBase, confidence: conf(h.has("quantity") ? 0.95 : 0.9), reasons, decimal }
}

// ---- parsing a value by its detected type ------------------------------------------------------------------------

/** the value as a number (measures, lat/lon, ordinal index, temporal ms), or undefined */
const SECONDS_PER: Record<string, number> = { ms: 0.001, s: 1, min: 60, h: 3600, d: 86400 }

export function numericValue(raw: unknown, col: Pick<DetectedColumn, "type" | "facets">): number | undefined {
  const f = col.facets
  if (col.type === "boolean" && f.checkbox && isEmptyValue(raw)) return 0
  if (isEmptyValue(raw)) return undefined
  if (col.type === "temporal") return temporalValue(raw, col)
  if (col.type === "ordinal" && f.order) {
    const i = f.order.findIndex((o) => o.toLowerCase() === String(raw).trim().toLowerCase())
    return i < 0 ? undefined : i
  }
  if (col.type === "boolean") {
    const b = typeof raw === "number" ? raw === 1 : f.checkbox ? true : boolOf(raw)
    return b === undefined ? undefined : b ? 1 : 0
  }
  if (col.type === "duration" && typeof raw === "string") {
    // clock text and ISO durations in the unit of the column
    const secs = clockSeconds(raw) ?? isoDurationSeconds(raw)
    if (secs !== undefined) return secs / (SECONDS_PER[f.unit ?? "s"] ?? 1)
  }
  const s = scanNumber(raw)
  return s && !s.censored ? numberWith(s, f.decimal ?? (s.decSep === "," ? "," : ".")) : undefined
}

/** a temporal value as ms since 1970 (UTC) */
export function temporalValue(raw: unknown, col: Pick<DetectedColumn, "facets">): number | undefined {
  if (isEmptyValue(raw)) return undefined
  const f = col.facets
  if (raw instanceof Date) return raw.getTime()
  if (f.temporalFormat === "time" && typeof raw === "string") {
    // a time of day: ms after midnight of 1970-01-01 (UTC), so times share one axis
    const secs = clockSeconds(raw)
    return secs === undefined ? undefined : secs * 1000
  }
  const num = typeof raw === "number" ? raw : f.temporalFormat === "year" || f.temporalFormat === "unix-s" || f.temporalFormat === "unix-ms" || f.temporalFormat === "excel" || f.temporalFormat === "yyyymmdd" || f.temporalFormat === "yyyymm" ? scanNumber(raw)?.value : undefined
  if (num !== undefined) {
    if (f.temporalFormat === "yyyymmdd") return isYyyymmdd(num) ? Date.UTC(Math.floor(num / 10000), (Math.floor(num / 100) % 100) - 1, num % 100) : undefined
    if (f.temporalFormat === "yyyymm") return num % 100 >= 1 && num % 100 <= 12 ? Date.UTC(Math.floor(num / 100), (num % 100) - 1, 1) : undefined
    if (f.temporalFormat === "unix-s") return num * 1000
    if (f.temporalFormat === "excel") return Math.round((num - 25569) * 864e5)
    if (f.temporalFormat === "year" || (num >= 1000 && num <= 9999 && Number.isInteger(num))) return Date.UTC(num, 0, 1)
    return num
  }
  const d = scanDate(raw)
  if (!d) return undefined
  return d.slash && f.temporalFormat === "dmy-slash" ? reparseSlash(d, true) : d.ms
}

const isoOf = (ms: number, g?: TemporalGranularity) => {
  const s = new Date(ms).toISOString()
  return g && ["year", "quarter", "month", "week", "day"].includes(g) ? s.slice(0, 10) : s
}

/** a chart-ready value: numbers for measures and lat/lon, ISO strings for temporal, booleans, else trimmed text */
export function coerceValue(raw: unknown, col: Pick<DetectedColumn, "type" | "facets">): number | string | boolean | null {
  if (col.type === "boolean" && col.facets.checkbox) return !isEmptyValue(raw)
  if (isEmptyValue(raw)) return null
  switch (col.type) {
    case "temporal": {
      const ms = temporalValue(raw, col)
      return ms === undefined ? null : isoOf(ms, col.facets.granularity)
    }
    case "quantitative":
    case "currency":
    case "percent":
    case "duration":
      return numericValue(raw, col) ?? null
    case "geo":
      return col.facets.geo === "lat" || col.facets.geo === "lon" ? (numericValue(raw, { type: "quantitative", facets: col.facets }) ?? null) : String(raw).trim()
    case "boolean": {
      const b = typeof raw === "number" ? raw === 1 : boolOf(raw)
      return b ?? null
    }
    default:
      return raw instanceof Date ? raw.toISOString() : String(raw).trim()
  }
}

/** rows with chart-ready values for every detected column (CSV text, rows or columns as input) */
export function coerceRows(input: DetectInput, detection: DetectionResult): Record<string, unknown>[] {
  const { columns, rows } = toColumns(input)
  const out: Record<string, unknown>[] = Array.from({ length: rows }, () => ({}))
  for (const col of detection.columns) {
    const vals = columns[col.key] ?? []
    for (let i = 0; i < rows; i++) out[i][col.key] = coerceValue(vals[i], col)
  }
  return out
}

// ---- schema ------------------------------------------------------------------------------------------------------

/** reads a one-line schema: an object, JSON text, or relaxed `{ revenue: "currency:EUR", month: temporal:month }` */
export function parseSchema(input: ColumnSchema | string): { schema: ColumnSchema; error?: "syntax" } {
  if (typeof input !== "string") return { schema: input }
  const text = input.trim()
  if (!text) return { schema: {} }
  try {
    const j = JSON.parse(text)
    if (j && typeof j === "object" && !Array.isArray(j) && Object.values(j).every((v) => typeof v === "string")) return { schema: j as ColumnSchema }
  } catch {
    // relaxed form below
  }
  const body = text.replace(/^\{/, "").replace(/\}$/, "")
  const parts: string[] = []
  let cur = ""
  let quote = ""
  for (const ch of body) {
    if (quote) {
      if (ch === quote) quote = ""
      cur += ch
    } else if (ch === '"' || ch === "'") {
      quote = ch
      cur += ch
    } else if (ch === "," || ch === ";" || ch === "\n") {
      parts.push(cur)
      cur = ""
    } else cur += ch
  }
  parts.push(cur)
  const schema: ColumnSchema = {}
  const unq = (s: string) => s.trim().replace(/^(["'])(.*)\1$/, "$2").trim()
  for (const p of parts) {
    if (!p.trim()) continue
    let at = -1
    let q = ""
    for (let i = 0; i < p.length; i++) {
      const ch = p[i]
      if (q) {
        if (ch === q) q = ""
      } else if (ch === '"' || ch === "'") q = ch
      else if (ch === ":") {
        at = i
        break
      }
    }
    if (at < 0) return { schema, error: "syntax" }
    const k = unq(p.slice(0, at))
    const v = unq(p.slice(at + 1))
    if (!k || !v) return { schema, error: "syntax" }
    schema[k] = v
  }
  return { schema }
}

// ---- main --------------------------------------------------------------------------------------------------------

const ROLE_GROUP_MAX = 12

function rolesOf(type: DataType, facets: TypeFacets, cardinality: number, negatives: number): ColumnRole[] {
  switch (type) {
    case "temporal":
      return ["time", "x"]
    case "quantitative":
    case "currency":
    case "percent":
    case "duration":
      return negatives ? ["y", "x"] : ["y", "size", "x"]
    case "ordinal":
      return cardinality <= ROLE_GROUP_MAX ? ["x", "series"] : ["x"]
    case "nominal":
      return cardinality <= ROLE_GROUP_MAX ? ["x", "series", "label"] : cardinality <= 50 ? ["x", "label"] : ["label"]
    case "boolean":
      return ["series", "x"]
    case "geo":
      return facets.geo === "lat" ? ["y"] : facets.geo === "lon" ? ["x"] : ["label", "x"]
    case "id":
    case "text":
      return ["label"]
    default:
      return []
  }
}

/** detects the type of every column. Input: rows, columns or CSV text. Deterministic. */
export function detectColumns(input: DetectInput, options: DetectOptions = {}): DetectionResult {
  const locale = options.locale ?? "en"
  const { columns, rows, csv } = toColumns(input)
  const keys = Object.keys(columns)
  const sampleSize = options.sampleSize ?? 5000
  const sampleCount = options.samples ?? 5
  const schemaErrors: SchemaIssue[] = []
  const schemaIssue = (issue: Issue, column?: string) => schemaErrors.push({ ...issue, column, text: formatIssue(issue, { locale }).dev })
  let schema: ColumnSchema = {}
  if (options.schema !== undefined) {
    const parsed = parseSchema(options.schema)
    schema = parsed.schema
    if (parsed.error) schemaIssue({ code: "DATA_E_SCHEMA_SYNTAX", severity: "error", params: { input: String(options.schema) } })
  }
  const overrides = new Map<string, ReturnType<typeof parseTypeSpec>>()
  for (const [col, spec] of Object.entries(schema)) {
    if (!keys.includes(col)) {
      schemaIssue({ code: "DATA_E_SCHEMA_COLUMN", severity: "error", params: { column: col, columns: keys.join(", "), suggestion: closest(col, keys) } }, col)
      continue
    }
    const t = parseTypeSpec(spec)
    if ("error" in t) {
      const e = t.error
      const type = spec.split(":")[0].trim()
      schemaIssue({ code: e.code === "badFacet" ? "DATA_E_SCHEMA_FACET" : "DATA_E_SCHEMA_TYPE", severity: "error", params: { column: col, input: e.input, type, allowed: e.allowed.join(", ") || "-", suggestion: e.suggestion } }, col)
      continue
    }
    overrides.set(col, t)
  }

  const out: DetectedColumn[] = keys.map((key) => {
    const all = columns[key]
    const nonEmpty: unknown[] = []
    for (let i = 0; i < rows; i++) if (!isEmptyValue(all[i])) nonEmpty.push(all[i])
    const nulls = rows - nonEmpty.length
    const g = guessColumn(key, sample(nonEmpty, sampleSize), { excelDates: !!options.excelDates, decimal: options.decimal, csvDecimal: csv?.decimalHint, dayFirst: options.dayFirst, hasEmpty: nulls > 0 })
    let type = g.type
    let facets: TypeFacets = g.facets
    let confidence = g.confidence
    let reasonList: [ReasonCode, MessageVars?][] = g.reasons
    const ov = overrides.get(key)
    const isOverridden = !!ov && !("error" in ov)
    const detected = isOverridden ? { type: g.type, facets: stripUndefined(g.facets), confidence: g.confidence } : undefined
    if (ov && !("error" in ov)) {
      // facets of the same detected type stay unless the schema sets them (e.g. "temporal" keeps the granularity)
      facets = ov.type === type ? { ...facets, ...ov.facets } : { ...ov.facets, decimal: facets.decimal }
      type = ov.type
      if (type === "temporal" && !facets.temporalFormat && nonEmpty.some((v) => typeof v === "number" || /^\d{4}$/.test(String(v).trim()))) facets.temporalFormat = "year"
      if (type === "temporal" && !facets.granularity) facets.granularity = "day"
      confidence = 1
      reasonList = [["override", { spec: formatTypeSpec({ type, facets }) }], ...reasonList]
    }
    // stats over all values
    const distinct = new Set<string>()
    for (const v of nonEmpty) {
      distinct.add(v instanceof Date ? v.toISOString() : String(v).trim())
      if (distinct.size > 100000) break
    }
    const parsed: number[] = []
    if (isMeasure(type) || type === "temporal" || type === "ordinal" || (type === "geo" && (facets.geo === "lat" || facets.geo === "lon"))) {
      const col = { type: type === "geo" ? ("quantitative" as const) : type, facets }
      for (const v of nonEmpty) {
        const x = numericValue(v, col)
        if (x !== undefined && Number.isFinite(x)) parsed.push(x)
      }
    }
    let min: number | string | undefined
    let max: number | string | undefined
    let sum: number | undefined
    let negatives: number | undefined
    let sortedness: Sortedness
    if (parsed.length) {
      let lo = Number.POSITIVE_INFINITY
      let hi = Number.NEGATIVE_INFINITY
      let s = 0
      let neg = 0
      for (const x of parsed) {
        if (x < lo) lo = x
        if (x > hi) hi = x
        s += x
        if (x < 0) neg++
      }
      if (type === "temporal") {
        min = isoOf(lo, facets.granularity)
        max = isoOf(hi, facets.granularity)
      } else if (type === "ordinal" && facets.order) {
        min = facets.order[lo]
        max = facets.order[hi]
      } else {
        min = lo
        max = hi
        if (isMeasure(type)) {
          sum = s
          negatives = neg
        }
      }
      sortedness = sortednessOf(parsed)
    } else {
      const strs = nonEmpty.map((v) => String(v).trim())
      const sorted = [...distinct].sort()
      if (sorted.length) {
        min = sorted[0]
        max = sorted[sorted.length - 1]
      }
      let up = true
      let down = true
      for (let i = 1; i < strs.length; i++) {
        if (strs[i] < strs[i - 1]) up = false
        if (strs[i] > strs[i - 1]) down = false
      }
      sortedness = distinct.size <= 1 ? "constant" : up ? "ascending" : down ? "descending" : "unsorted"
    }
    const samples: string[] = []
    for (const v of distinct) {
      if (samples.length >= sampleCount) break
      samples.push(v)
    }
    // the cardinality decides about grouping: add the reason when it was not given
    if (!reasonList.some(([c]) => c === "fewValues" || c === "manyValues") && (type === "nominal" || type === "ordinal") && distinct.size > ROLE_GROUP_MAX) reasonList.push(["manyValues", { count: distinct.size }])
    const reasons = reasonList.map(([code, vars]) => reason(locale, code, vars))
    return {
      key,
      type,
      facets: stripUndefined(facets),
      confidence,
      reasons,
      // a checkbox column has two values: the mark and the empty cell
      cardinality: distinct.size + (type === "boolean" && facets.checkbox && nulls > 0 ? 1 : 0),
      count: rows,
      nulls,
      nullShare: rows ? round2(nulls / rows) : 0,
      isUnique: distinct.size === nonEmpty.length && nonEmpty.length > 0,
      min,
      max,
      sum,
      negatives,
      sortedness,
      samples,
      roles: rolesOf(type, facets, distinct.size, negatives ?? 0),
      isOverridden,
      ...(detected ? { detected } : {}),
    }
  })
  return { rows, columns: out, schemaErrors, ...(csv ? { csv } : {}) }
}

function stripUndefined<T extends object>(o: T): T {
  const out = {} as T
  for (const [k, v] of Object.entries(o)) if (v !== undefined) (out as Record<string, unknown>)[k] = v
  return out
}

/** one column of a detection by key */
export const detectedColumn = (d: DetectionResult | DetectedColumn[], key: string): DetectedColumn | undefined => (Array.isArray(d) ? d : d.columns).find((c) => c.key === key)

const DESCRIBE: Record<Locale, { temporal: string; currency: string; categories: string; unit: string; geo: string }> = {
  en: { temporal: "point in time by {granularity}", currency: "amount of money {currency}", categories: "{type}, {count} values", unit: "{type} in {unit}", geo: "place: {geo}" },
  de: { temporal: "Zeitpunkt nach {granularity}", currency: "Geldbetrag {currency}", categories: "{type}, {count} Werte", unit: "{type} in {unit}", geo: "Ort: {geo}" },
}

/** a short description of a column for reasons and fix hints: "point in time by month", "category, 6 values" */
export function describeColumn(col: Pick<DetectedColumn, "type" | "facets" | "cardinality">, locale: Locale = "en"): string {
  const d = DESCRIBE[locale]
  const type = typeName(col.type, locale)
  const f = col.facets
  if (col.type === "temporal" && f.granularity) return fillMessage(d.temporal, { granularity: GRANULARITY_NAMES[locale][f.granularity] })
  if (col.type === "currency" && f.currency) return fillMessage(d.currency, { currency: f.currency })
  if (col.type === "geo" && f.geo) return fillMessage(d.geo, { geo: GEO_NAMES[locale][f.geo] })
  if ((col.type === "duration" || col.type === "quantitative") && f.unit) return fillMessage(d.unit, { type, unit: f.unit })
  if (col.type === "nominal" || col.type === "ordinal" || col.type === "boolean" || col.type === "id") return fillMessage(d.categories, { type, count: col.cardinality })
  return type
}
