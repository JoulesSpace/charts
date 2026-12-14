"use client"

import * as React from "react"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { filtersToParam, filterRows, paramToFilters, toggleFilter, type ChartFilters } from "@/lib/chart-filter"

export { filterRows, filtersToParam, paramToFilters, sumBy, toggleFilter, type ChartFilters } from "@/lib/chart-filter"

export type ChartFilterContextValue = {
  filters: ChartFilters
  setFilters: (filters: ChartFilters) => void
  /** One value on or off: what a click on a bar or slice does. */
  toggle: (field: string, value: string) => void
  /** Removes one value, or the whole field without `value`. */
  remove: (field: string, value?: string) => void
  reset: () => void
  /** Display names of fields and values, from the provider. */
  fieldLabel: (field: string) => string
  valueLabel: (field: string, value: string) => string
}

const ChartFilterContext = React.createContext<ChartFilterContextValue | null>(null)

export type ChartFilterProviderProps = {
  children: React.ReactNode
  /** The filters, controlled. With `onFiltersChange`. */
  filters?: ChartFilters
  defaultFilters?: ChartFilters
  onFiltersChange?: (filters: ChartFilters) => void
  /** Keep the filters in this URL parameter (for example "filter"), so a link opens the same view. */
  urlParam?: string
  /** Display names of fields, for the chips: `{ region: "Region" }`. */
  fieldLabels?: Record<string, string>
  /** Display names of values, for the chips: `{ channel: { web: "Online shop" } }`. */
  valueLabels?: Record<string, Record<string, string>>
}

/** One filter for several charts: a click on a bar or slice in one chart filters the others. */
export function ChartFilterProvider({
  children,
  filters: controlled,
  defaultFilters = {},
  onFiltersChange,
  urlParam,
  fieldLabels,
  valueLabels,
}: ChartFilterProviderProps) {
  const [own, setOwn] = React.useState<ChartFilters>(defaultFilters)
  const filters = controlled ?? own
  const latest = React.useRef(filters)
  const changeRef = React.useRef(onFiltersChange)
  React.useLayoutEffect(() => {
    latest.current = filters
    changeRef.current = onFiltersChange
  })

  const setFilters = React.useCallback(
    (next: ChartFilters) => {
      latest.current = next
      if (controlled === undefined) setOwn(next)
      changeRef.current?.(next)
      if (urlParam) {
        const url = new URL(window.location.href)
        const text = filtersToParam(next)
        if (text) url.searchParams.set(urlParam, text)
        else url.searchParams.delete(urlParam)
        window.history.replaceState(window.history.state, "", url)
      }
    },
    [controlled, urlParam]
  )

  // a link with filters opens with them
  React.useEffect(() => {
    if (!urlParam) return
    const fromUrl = paramToFilters(new URL(window.location.href).searchParams.get(urlParam))
    if (!Object.keys(fromUrl).length) return
    const frame = requestAnimationFrame(() => setFilters(fromUrl))
    return () => cancelAnimationFrame(frame)
  }, [urlParam, setFilters])

  const value = React.useMemo<ChartFilterContextValue>(
    () => ({
      filters,
      setFilters,
      toggle: (field, entry) => setFilters(toggleFilter(latest.current, field, entry)),
      remove: (field, entry) => {
        const current = latest.current
        if (entry !== undefined && (current[field] ?? []).includes(entry)) return setFilters(toggleFilter(current, field, entry))
        const { [field]: _removed, ...rest } = current
        setFilters(rest)
      },
      reset: () => setFilters({}),
      fieldLabel: (field) => fieldLabels?.[field] ?? field,
      valueLabel: (field, entry) => valueLabels?.[field]?.[entry] ?? entry,
    }),
    [filters, setFilters, fieldLabels, valueLabels]
  )

  return <ChartFilterContext.Provider value={value}>{children}</ChartFilterContext.Provider>
}

/** The shared filter of the nearest `ChartFilterProvider`. */
export function useChartFilter(): ChartFilterContextValue {
  const context = React.useContext(ChartFilterContext)
  if (!context) throw new Error("useChartFilter needs a <ChartFilterProvider> around it.")
  return context
}

/**
 * Props for a bar or pie chart that filters by `field`: `selected` mutes the other categories, `onSelect` toggles
 * one. Spread them on the chart: `<BarChart {...useChartFilterProps("region")} ... />`.
 */
export function useChartFilterProps(field: string) {
  const { filters, toggle } = useChartFilter()
  const selected = filters[field]
  const onSelect = React.useCallback((value: string) => toggle(field, value), [toggle, field])
  return { selected: selected ?? emptyValues, onSelect }
}

const emptyValues: string[] = []

/** The rows that pass the shared filter; `except` leaves out the chart's own field. */
export function useFilteredRows<TRow extends object>(rows: readonly TRow[], except?: string): TRow[] {
  const { filters } = useChartFilter()
  return React.useMemo(() => filterRows(rows, filters, except), [rows, filters, except])
}

/** Texts of the chips. `{field}` and `{value}` are filled in. */
export type ChartFilterChipsLabels = {
  group: string
  remove: string
  reset: string
  none: string
}

export const defaultFilterChipsLabels: ChartFilterChipsLabels = {
  group: "Active filters",
  remove: "Remove filter {field}: {value}",
  reset: "Reset filters",
  none: "Click a bar or slice to filter the other charts.",
}

const fillIn = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)

/** The active filters as chips, each with a button to remove it, and one to reset all. */
export function ChartFilterChips({
  labels: ownLabels,
  className,
}: {
  labels?: Partial<ChartFilterChipsLabels>
  className?: string
}) {
  const labels = { ...defaultFilterChipsLabels, ...ownLabels }
  const { filters, remove, reset, fieldLabel, valueLabel } = useChartFilter()
  const chips = Object.entries(filters).flatMap(([field, values]) => values.map((value) => ({ field, value })))

  return (
    <div
      role="group"
      aria-label={labels.group}
      data-slot="chart-filter-chips"
      className={cn("flex min-h-8 min-w-0 flex-wrap items-center gap-1.5", className)}
    >
      {chips.length === 0 ? <p className="text-sm text-muted-foreground">{labels.none}</p> : null}
      {chips.map(({ field, value }) => {
        const text = { field: fieldLabel(field), value: valueLabel(field, value) }
        return (
          <span
            key={`${field}:${value}`}
            data-slot="chart-filter-chip"
            className="inline-flex h-8 items-center gap-1 rounded-full border bg-secondary pr-1 pl-3 text-sm text-secondary-foreground"
          >
            <span className="text-muted-foreground">{text.field}:</span>
            <span className="font-medium">{text.value}</span>
            <button
              type="button"
              onClick={() => remove(field, value)}
              aria-label={fillIn(labels.remove, text)}
              title={fillIn(labels.remove, text)}
              className="relative inline-flex size-6 items-center justify-center rounded-full text-muted-foreground after:absolute after:-inset-1.5 hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        )
      })}
      {chips.length > 0 ? (
        <Button variant="ghost" size="sm" onClick={reset} className="h-8">
          {labels.reset}
        </Button>
      ) : null}
      <span aria-live="polite" className="sr-only">
        {chips.map(({ field, value }) => `${fieldLabel(field)}: ${valueLabel(field, value)}`).join(", ")}
      </span>
    </div>
  )
}
