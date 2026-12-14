/**
 * Small multiples: one small chart per group of a long table, all with the same axes, so the eye compares shapes
 * instead of untangling a dozen lines. Plain functions without React: split the rows by a column, find one value
 * scale for every panel, and the CSS grid that gives phones fewer columns. `SmallMultiples` in
 * `components/charts/small-multiples.tsx` draws them.
 */

/** One group of rows: the value of the facet column they share. */
export type Facet<TData> = {
  /** The facet value as text, unique per group. */
  key: string
  /** The facet value as it is in the rows. */
  value: unknown
  rows: TData[]
}

/** The order of the panels: as the groups first appear in the rows, by name, or a list of facet values (the rest after it). */
export type FacetOrder = "data" | "name" | readonly string[]

/** Split the rows by the value of `facet`, keeping the order of the rows inside each group. */
export function facetRows<TData extends object>(rows: readonly TData[], facet: string, order: FacetOrder = "data"): Facet<TData>[] {
  const groups = new Map<string, Facet<TData>>()
  for (const row of rows) {
    const value = (row as Record<string, unknown>)[facet]
    if (value === undefined || value === null || value === "") continue
    const key = String(value)
    let group = groups.get(key)
    if (!group) {
      group = { key, value, rows: [] }
      groups.set(key, group)
    }
    group.rows.push(row)
  }
  const list = [...groups.values()]
  if (order === "name") return list.sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true }))
  if (Array.isArray(order)) {
    // the named groups first, in the given order; the rest after them as they come
    const rank = new Map(order.map((key, position) => [String(key), position]))
    return list
      .map((group, position) => ({ group, position }))
      .sort((a, b) => (rank.get(a.group.key) ?? order.length + a.position) - (rank.get(b.group.key) ?? order.length + b.position))
      .map(({ group }) => group)
  }
  return list
}

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value)

/** The lowest and highest value of `keys` in the rows; with `stacked` the sums of the positive and negative parts. */
export function valueExtent(rows: readonly object[], keys: readonly string[], stacked = false): [number, number] | null {
  let low = Infinity
  let high = -Infinity
  for (const row of rows) {
    const fields = row as Record<string, unknown>
    if (stacked) {
      let up = 0
      let down = 0
      let any = false
      for (const key of keys) {
        const value = fields[key]
        if (!isNumber(value)) continue
        any = true
        if (value >= 0) up += value
        else down += value
      }
      if (!any) continue
      low = Math.min(low, down)
      high = Math.max(high, up)
    } else {
      for (const key of keys) {
        const value = fields[key]
        if (!isNumber(value)) continue
        low = Math.min(low, value)
        high = Math.max(high, value)
      }
    }
  }
  return Number.isFinite(low) ? [low, high] : null
}

/** A round step for a scale from `low` to `high` with about `count` ticks: 1, 2, 2.5 or 5 times a power of ten. */
function niceStep(span: number, count: number) {
  const raw = span / Math.max(1, count)
  const power = 10 ** Math.floor(Math.log10(raw))
  const factor = [1, 2, 2.5, 5, 10].find((f) => f * power >= raw) ?? 10
  return factor * power
}

/**
 * A value scale with round ends that covers `[low, high]`. Includes zero unless `zero` is false, as bars and
 * areas need; a line may leave it out.
 */
export function niceDomain(low: number, high: number, { zero = true, ticks = 4 }: { zero?: boolean; ticks?: number } = {}): [number, number] {
  let lo = zero ? Math.min(0, low) : low
  let hi = zero ? Math.max(0, high) : high
  if (lo === hi) {
    if (lo === 0) return [0, 1]
    lo = lo > 0 ? (zero ? 0 : lo * 0.9) : lo * 1.1
    hi = hi > 0 ? hi * 1.1 : zero ? 0 : hi * 0.9
  }
  const step = niceStep(hi - lo, ticks)
  const round = (value: number) => Math.round(value / step) * step
  const floor = Math.floor(lo / step) * step
  const ceil = Math.ceil(hi / step) * step
  // floating point: 0.30000000000000004 back to 0.3
  const clean = (value: number) => Number(round(value).toPrecision(12))
  return [clean(floor), clean(ceil)]
}

/** One value scale for every panel: the extent of all rows, with round ends. Null when there is no number. */
export function sharedValueDomain(
  facets: readonly Facet<object>[],
  keys: readonly string[],
  options: { stacked?: boolean; zero?: boolean } = {}
): [number, number] | null {
  const extent = valueExtent(facets.flatMap((facet) => facet.rows), keys, options.stacked)
  return extent ? niceDomain(extent[0], extent[1], { zero: options.zero ?? true }) : null
}

/**
 * The `grid-template-columns` of the panels: as many columns as fit at `minWidth` each, at most `maxColumns`, so a
 * phone shows one or two and a wide screen up to `maxColumns`, without a media query (it follows the container).
 */
export function gridColumns(minWidth: number, maxColumns: number, gap: number): string {
  const columns = Math.max(1, Math.round(maxColumns))
  const least = Math.max(80, Math.round(minWidth))
  const share = `calc((100% - ${(columns - 1) * gap}px) / ${columns})`
  return `repeat(auto-fill, minmax(min(100%, max(${least}px, ${share})), 1fr))`
}
