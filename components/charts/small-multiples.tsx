"use client"

import * as React from "react"

import { useChartMessages } from "@/components/charts/chart-messages"
import type { ChartConfig } from "@/components/ui/chart"
import { facetRows, gridColumns, sharedValueDomain, type Facet, type FacetOrder } from "@/lib/small-multiples"
import { cn } from "@/lib/utils"

export type { Facet, FacetOrder } from "@/lib/small-multiples"

type Key<TData> = Extract<keyof TData, string>

/** What every panel gets: spread it on a chart (`<LineChart {...panel} />`), or pick what you need. */
export type SmallMultiplePanel<TData extends object> = {
  data: TData[]
  config: ChartConfig
  index: Key<TData>
  series: Key<TData>[]
  /** The shared value scale; undefined with `scales="independent"`. */
  valueDomain?: readonly [number, number]
  /** The one legend is above the grid. */
  showLegend: false
  /** The value axis shows the scale every panel shares (or its own). */
  showValueAxis: true
  /** The height every panel shares. */
  className: string
}

/** Texts of the helper, for translations. */
export type SmallMultiplesLabels = {
  /** The accessible name of the grid when there is no title. */
  region: string
  /** Shown when the rows hold no group. */
  empty: string
}

const defaultLabels: Record<"en" | "de", SmallMultiplesLabels> = {
  en: { region: "Small multiples", empty: "No data to show" },
  de: { region: "Kleine Vielfache", empty: "Keine Daten zum Anzeigen" },
}

export type SmallMultiplesProps<TData extends object> = {
  /** A long table: one row per group and position on the index axis. */
  data: TData[]
  /** The column that splits the rows into panels, such as "country". */
  facet: Key<TData>
  /** The key of the category or time field of every panel. */
  index: Key<TData>
  /** Label and color per series key, shared by every panel and the one legend. */
  config: ChartConfig
  /** The keys to draw. Defaults to every key of `config`. */
  series?: Key<TData>[]
  /**
   * The chart of every panel, such as `LineChart`, `AreaChart` or `BarChart`; it gets the panel's rows and the
   * shared props. For more control pass `children` instead: a function from the panel to the chart.
   */
  chart?: React.ElementType
  /** More props for every chart, such as `{ curve: "linear", valueFormatter }`. */
  chartProps?: Record<string, unknown>
  /** Draw a panel yourself: `(panel, facet) => <BarChart {...panel} stacked />`. */
  children?: (panel: SmallMultiplePanel<TData>, facet: Facet<TData>) => React.ReactNode
  /** "shared" (default): one value scale for all, so heights compare; "independent": each panel its own. */
  scales?: "shared" | "independent"
  /** The values are stacked (stacked bars or areas): the shared scale covers the sums. */
  stacked?: boolean
  /** Start the shared scale at zero. Default true; turn it off for lines far from zero. */
  zero?: boolean
  /** The order of the panels: "data" (as they come), "name", or a list of facet values. */
  order?: FacetOrder
  /** The text of a facet value in the panel heading. */
  facetFormatter?: (value: string) => string
  /** The height of every panel's chart in pixels. Default 160. */
  panelHeight?: number
  /** The least width of a panel in pixels; fewer columns when the grid is narrower. Default 220. */
  minPanelWidth?: number
  /** The most columns. Default 4. */
  maxColumns?: number
  /** One legend above the grid. Default: when there is more than one series. */
  showLegend?: boolean
  title?: React.ReactNode
  subtitle?: React.ReactNode
  source?: React.ReactNode
  note?: React.ReactNode
  labels?: Partial<SmallMultiplesLabels>
  className?: string
}

const GAP = 16

/** The colors of the config as CSS variables, light and dark, scoped to one element (as the chart container does). */
function colorCss(id: string, config: ChartConfig, keys: readonly string[]) {
  const rule = (theme: "light" | "dark") =>
    keys
      .map((key) => {
        const entry = config[key]
        const color = entry?.theme?.[theme] ?? entry?.color
        return color ? `--color-${key}: ${color};` : ""
      })
      .join(" ")
  return `[data-small-multiples="${id}"] { ${rule("light")} } .dark [data-small-multiples="${id}"] { ${rule("dark")} }`
}

/**
 * One small chart per group of a long table, in a responsive grid: same size, same scale (unless `scales` says
 * otherwise) and one legend for all, so the panels compare at a glance. Works with every chart of the library
 * that takes `data`, `config`, `index` and `series`.
 */
export function SmallMultiples<TData extends object>({
  data,
  facet,
  index,
  config,
  series = Object.keys(config) as Key<TData>[],
  chart: Chart,
  chartProps,
  children,
  scales = "shared",
  stacked = false,
  zero = true,
  order = "data",
  facetFormatter,
  panelHeight = 160,
  minPanelWidth = 220,
  maxColumns = 4,
  showLegend = series.length > 1,
  title,
  subtitle,
  source,
  note,
  labels: ownLabels,
  className,
}: SmallMultiplesProps<TData>) {
  const { locale = "en" } = useChartMessages()
  const labels = { ...defaultLabels[locale === "de" ? "de" : "en"], ...ownLabels }
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const facets = React.useMemo(() => facetRows(Array.isArray(data) ? data : [], facet, order), [data, facet, order])
  const valueDomain = React.useMemo(
    () => (scales === "shared" ? (sharedValueDomain(facets, series, { stacked, zero }) ?? undefined) : undefined),
    [facets, series, scales, stacked, zero]
  )
  const titleId = `${id}-title`

  const panel = (group: Facet<TData>): SmallMultiplePanel<TData> => ({
    data: group.rows,
    config,
    index,
    series,
    valueDomain,
    showLegend: false,
    showValueAxis: true,
    className: "aspect-auto h-(--small-multiple-height)",
  })

  return (
    <figure
      data-slot="small-multiples"
      data-small-multiples={id}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : labels.region}
      className={cn("flex w-full min-w-0 flex-col gap-3", className)}
      style={{ "--small-multiple-height": `${panelHeight}px` } as React.CSSProperties}
    >
      <style>{colorCss(id, config, series)}</style>
      {title || subtitle ? (
        <div className="grid gap-1">
          {title ? (
            <div id={titleId} data-slot="chart-title" className="text-base leading-snug font-semibold text-foreground">
              {title}
            </div>
          ) : null}
          {subtitle ? (
            <div data-slot="chart-subtitle" className="text-sm text-muted-foreground">
              {subtitle}
            </div>
          ) : null}
        </div>
      ) : null}
      {showLegend ? (
        <ul data-slot="chart-legend" className="flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {series.map((key) => {
            const label = config[key]?.label ?? key
            const Icon = config[key]?.icon
            return (
              <li key={key} title={typeof label === "string" ? label : undefined} className="flex min-w-0 max-w-full items-center gap-1.5">
                {Icon ? <Icon /> : <span aria-hidden className="size-2 shrink-0 rounded-[2px]" style={{ backgroundColor: `var(--color-${key})` }} />}
                <span className="min-w-0 max-w-48 truncate">{label}</span>
              </li>
            )
          })}
        </ul>
      ) : null}
      {facets.length ? (
        <div data-slot="small-multiples-grid" className="grid w-full min-w-0" style={{ gap: GAP, gridTemplateColumns: gridColumns(minPanelWidth, maxColumns, GAP) }}>
          {facets.map((group) => {
            const name = facetFormatter ? facetFormatter(group.key) : group.key
            const props = panel(group)
            return (
              <section key={group.key} aria-label={name} data-slot="small-multiple" data-facet={group.key} className="grid min-w-0 content-start gap-1.5">
                <div data-slot="small-multiple-title" title={name} className="truncate text-sm font-medium text-foreground">
                  {name}
                </div>
                {children ? children(props, group) : Chart ? <Chart {...props} {...chartProps} /> : null}
              </section>
            )
          })}
        </div>
      ) : (
        <div className="flex aspect-video w-full items-center justify-center rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          {labels.empty}
        </div>
      )}
      {source || note ? (
        <figcaption className="grid gap-0.5 text-xs leading-relaxed text-muted-foreground">
          {note ? <span data-slot="chart-note">{note}</span> : null}
          {source ? <span data-slot="chart-source">{source}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  )
}
