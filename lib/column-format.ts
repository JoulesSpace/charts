/**
 * How a table shows the numbers of a column. Years, ids and postal codes are names written in digits, not amounts:
 * "1958" must not become "1.958" in German. Real quantities keep the grouping of the visitor's language.
 */
import type { DataType } from "@/lib/core/data-types"
import { detectColumns } from "@/lib/core/detect"

/** Digits as written, without a thousands separator. One object, so formatters cached by options are reused. */
export const plainDigits: Intl.NumberFormatOptions = Object.freeze({ useGrouping: false })

/** Types whose numbers are labels (years, ids, codes, levels) rather than amounts. */
const labelTypes: readonly DataType[] = ["temporal", "id", "geo", "ordinal"]

/** The number format of a column of this type: plain digits for labels, the default (grouped) for amounts. */
export const numberFormatFor = (type: DataType): Intl.NumberFormatOptions | undefined =>
  labelTypes.includes(type) ? plainDigits : undefined

/** The number format of every column of `rows`, from the detected data type. */
export function numberFormats(rows: readonly Record<string, unknown>[]): Record<string, Intl.NumberFormatOptions | undefined> {
  if (!rows.length) return {}
  return Object.fromEntries(detectColumns([...rows]).columns.map((column) => [column.key, numberFormatFor(column.type)]))
}

/**
 * A cell of a data table as text: numbers in the format of their column (see `numberFormats`) and the reader's
 * language, lists joined with " / ", dates as dates, nothing as "-".
 */
export function formatCellValue(value: unknown, format?: Intl.NumberFormatOptions, locale?: string): string {
  if (value === null || value === undefined) return "-"
  if (typeof value === "number") return Number.isFinite(value) ? value.toLocaleString(locale, format) : "-"
  if (Array.isArray(value)) return value.map((item) => formatCellValue(item, format, locale)).join(" / ")
  if (value instanceof Date) return value.toLocaleDateString(locale)
  return String(value)
}
