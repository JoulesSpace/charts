// Pure helpers of the shared chart filter (no React), so they can be tested and used on a server.

/** The active filters: per field the values that are kept. A field without values filters nothing. */
export type ChartFilters = Record<string, string[]>

/** The rows that pass every filter, except the filter on `except` (a chart does not filter itself, it highlights). */
export function filterRows<TRow extends object>(rows: readonly TRow[], filters: ChartFilters, except?: string): TRow[] {
  const active = Object.entries(filters).filter(([field, values]) => field !== except && values.length > 0)
  if (!active.length) return [...rows]
  return rows.filter((row) =>
    active.every(([field, values]) => values.includes(String((row as Record<string, unknown>)[field])))
  )
}

/** Sums `value` per distinct `by`, in the order the groups first appear: `[{ [by]: "North", [value]: 120 }, ...]`. */
export function sumBy<TRow extends object>(
  rows: readonly TRow[],
  by: string,
  value: string,
  order?: readonly string[]
): Record<string, string | number>[] {
  const sums = new Map<string, number>((order ?? []).map((group) => [group, 0]))
  for (const row of rows) {
    const record = row as Record<string, unknown>
    const group = String(record[by])
    const number = Number(record[value])
    sums.set(group, (sums.get(group) ?? 0) + (Number.isFinite(number) ? number : 0))
  }
  return Array.from(sums, ([group, sum]) => ({ [by]: group, [value]: sum }))
}

/** The filters as one URL parameter value: `region:North|South;channel:Web`. */
export function filtersToParam(filters: ChartFilters): string {
  return Object.entries(filters)
    .filter(([, values]) => values.length > 0)
    .map(([field, values]) => `${encodeURIComponent(field)}:${values.map(encodeURIComponent).join("|")}`)
    .join(";")
}

/** Reads `filtersToParam`'s text back; broken parts are left out. */
export function paramToFilters(param: string | null | undefined): ChartFilters {
  const filters: ChartFilters = {}
  for (const part of (param ?? "").split(";")) {
    const colon = part.indexOf(":")
    if (colon < 1) continue
    try {
      const field = decodeURIComponent(part.slice(0, colon))
      const values = part
        .slice(colon + 1)
        .split("|")
        .filter(Boolean)
        .map(decodeURIComponent)
      if (values.length) filters[field] = Array.from(new Set(values))
    } catch {
      // a broken escape: skip this part
    }
  }
  return filters
}

/** One value on or off for a field. */
export function toggleFilter(filters: ChartFilters, field: string, value: string): ChartFilters {
  const values = filters[field] ?? []
  const next = values.includes(value) ? values.filter((entry) => entry !== value) : [...values, value]
  const { [field]: _removed, ...rest } = filters
  return next.length ? { ...rest, [field]: next } : rest
}
