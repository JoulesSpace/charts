"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { AlertCircle, MoreHorizontal } from "lucide-react"

import { ChartToolbar, type ChartToolbarLabels, type ChartToolbarProps, type ChartView } from "@/components/charts/chart-toolbar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  chartArea,
  chartPicture,
  chartSvg,
  chartText,
  type ChartExportOptions,
  type ChartPicture,
  type CsvColumn,
} from "@/lib/chart-export"
import { ChartExplanationReport } from "@/lib/chart-explanation-report"
import { ChartZoomReport } from "@/lib/chart-zoom-report"
import { formatCellValue, numberFormats } from "@/lib/column-format"
import { cn } from "@/lib/utils"

/** Texts of the card. Pass your own to translate them (toolbar texts go in `toolbar.labels`). */
export type ChartCardLabels = {
  more: string
  error: string
  retry: string
  table: string
  /** Heading of the "Explain" view. */
  explanation: string
  /** Shown in the "Explain" view while the chart has no explanation (for example while it loads). */
  noExplanation: string
}

export const defaultCardLabels: ChartCardLabels = {
  more: "More actions",
  error: "The chart could not be loaded.",
  retry: "Try again",
  table: "Data of the chart",
  explanation: "How to read this",
  noExplanation: "There is no explanation for this chart yet.",
}

export type { ChartView }

const allViews: readonly ChartView[] = ["chart", "data", "explain"]

export type ChartCardProps = {
  /** The takeaway, as a sentence. Also the file name of downloads. */
  title?: React.ReactNode
  /** What is measured and where. */
  subtitle?: React.ReactNode
  /** Where the data comes from. Stays on downloads. */
  source?: React.ReactNode
  /** A remark below the chart. */
  note?: React.ReactNode
  /** One chart element, for example `<BarChart data={...} config={...} index="month" />`. */
  children: React.ReactElement
  /** The rows of the data view and the CSV. Default: the chart's `data`. */
  data?: readonly object[]
  /** Columns of the data view and the CSV. Default: the chart's keys, named by its `config`. */
  columns?: readonly CsvColumn[]
  /** Shows the chart's placeholder while the data loads. */
  loading?: boolean
  /** Shows an error instead of the chart: `true` for the default text, or your own message. */
  error?: React.ReactNode
  /** Adds a "try again" button to the error. */
  onRetry?: () => void
  /** Shown when the data holds nothing to draw. */
  emptyMessage?: React.ReactNode
  /** The toolbar, or `false` for none. Takes the toolbar's props, for example `actions` or `onReset`. */
  toolbar?: false | Omit<ChartToolbarProps, "target" | "data" | "columns" | "view" | "onViewChange" | "renderPicture">
  /**
   * Items of the "More actions" menu (`DropdownMenuItem`s). With the toolbar they share its menu, below the actions
   * that did not fit.
   */
  menu?: React.ReactNode
  /**
   * Which views the toolbar offers besides the chart: `"data"` (the rows as a table) and `"explain"` (the chart's
   * explanation in words, shown when there is one). Default: all of them; `["chart"]` for none.
   */
  views?: readonly ChartView[]
  /**
   * Your own text for the "Explain" view, instead of the one the chart generates from its numbers (charts
   * without a generated explanation, or a text written for your readers).
   */
  explanation?: React.ReactNode
  /** Chart, data or explain view, controlled. */
  view?: ChartView
  defaultView?: ChartView
  onViewChange?: (view: ChartView) => void
  labels?: Partial<ChartCardLabels>
  /** Gets `picture(options)`: the card's chart as a picture, the same one the toolbar downloads. */
  exportRef?: React.Ref<ChartCardExport>
  className?: string
}

/** What `exportRef` gives: make pictures of the card's chart from your own buttons. One at a time. */
export type ChartCardExport = {
  picture: (options?: ChartExportOptions) => Promise<ChartPicture>
}

type ChartElementProps = {
  data?: readonly object[]
  config?: Record<string, { label?: React.ReactNode }>
  index?: string
  nameKey?: string
  valueKey?: string
  x?: string
  y?: string
  size?: string
  group?: string
  series?: readonly (string | { key: string })[]
}

/** The columns of a chart's rows: its category first, then its values, then any other field; named by `config`. */
export function chartColumns(props: ChartElementProps, rows: readonly object[]): CsvColumn[] {
  const series = (props.series ?? Object.keys(props.config ?? {})).map((entry) => (typeof entry === "string" ? entry : entry.key))
  const preferred = [props.index, props.nameKey, props.x, props.group, ...series, props.valueKey, props.y, props.size]
  const present = new Set(rows.flatMap((row) => Object.keys(row)))
  const keys = Array.from(new Set([...preferred, ...present])).filter(
    (key): key is string => typeof key === "string" && present.has(key)
  )
  return keys.map((key) => {
    const label = props.config?.[key]?.label
    return { key, label: typeof label === "string" ? label : key }
  })
}

/**
 * The rows as a plain table, numbers right aligned. Each column is formatted by its detected type: years, ids and
 * codes as written ("1958"), amounts with the grouping of the reader's language.
 */
function DataView({ rows, columns, caption }: { rows: readonly object[]; columns: readonly CsvColumn[]; caption: string }) {
  const formats = React.useMemo(() => numberFormats(rows as readonly Record<string, unknown>[]), [rows])
  return (
    // one box scrolls both ways (the table has no scrolling wrapper of its own), reachable with Tab for the arrow keys
    <div
      data-slot="chart-data"
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="max-h-96 overflow-auto rounded-lg border outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <table data-slot="table" className="w-full caption-bottom text-sm">
        <caption className="sr-only">{caption}</caption>
        <TableHeader className="sticky top-0 bg-card">
          <TableRow>
            {columns.map((column, position) => (
              <TableHead key={column.key} className={cn(position > 0 && "text-right")}>
                {column.label ?? column.key}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={index}>
              {columns.map((column, position) => {
                const value = (row as Record<string, unknown>)[column.key]
                return (
                  <TableCell
                    key={column.key}
                    className={cn(position > 0 && "text-right", typeof value === "number" && "tabular-nums")}
                  >
                    {formatCellValue(value, formats[column.key])}
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </table>
    </div>
  )
}

type Stage = {
  width: number
  height: number
  options: ChartExportOptions
  resolve: (picture: ChartPicture) => void
  reject: (error: unknown) => void
}

/**
 * The chart drawn once more, off screen, at the size of a picture (for example 9:16), so a download is laid out for
 * its shape instead of shrunk into it. Hands back the picture as soon as the chart has stopped moving.
 */
function ExportStage({ stage, children, onDone }: { stage: Stage; children: React.ReactElement; onDone: () => void }) {
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    let last = ""
    let calm = 0
    const started = performance.now()
    const timer = setInterval(() => {
      const element = ref.current
      const svg = element ? chartSvg(element) : null
      const markup = svg?.innerHTML ?? ""
      calm = markup && markup === last ? calm + 1 : 0
      last = markup
      const waited = performance.now() - started
      // drawn and unchanged for a moment (entry animations done), or waited long enough
      if (element && svg && ((calm >= 2 && waited > 400) || waited > 4000)) {
        clearInterval(timer)
        try {
          stage.resolve(chartPicture(element, stage.options))
        } catch (error) {
          stage.reject(error)
        }
        onDone()
      } else if (waited > 6000) {
        clearInterval(timer)
        stage.reject(new Error("The chart did not draw for the export."))
        onDone()
      }
    }, 120)
    return () => clearInterval(timer)
  }, [stage, onDone])

  return createPortal(
    <div
      ref={ref}
      aria-hidden
      inert
      data-slot="chart-export-stage"
      className="bg-card text-card-foreground"
      style={{ position: "fixed", left: -10000, top: 0, width: stage.width, pointerEvents: "none" }}
    >
      <style>{`[data-slot="chart-export-stage"] [data-slot="chart"] { aspect-ratio: auto !important; width: 100% !important; max-width: none !important; height: ${stage.height}px !important; max-height: none !important; }`}</style>
      {children}
    </div>,
    document.body
  )
}

/** The chart's explanation in words, as large as the chart it stands for. */
function ExplainView({ heading, minHeight, children }: { heading: string; minHeight?: number; children: React.ReactNode }) {
  const id = React.useId()
  return (
    <div
      data-slot="chart-card-explanation"
      role="region"
      aria-labelledby={id}
      style={{ minHeight }}
      className="flex flex-col justify-center gap-2 rounded-lg bg-muted/50 p-4 sm:p-6"
    >
      <p id={id} className="text-sm font-medium text-muted-foreground">
        {heading}
      </p>
      <div className="max-w-prose text-base leading-relaxed text-pretty">{children}</div>
    </div>
  )
}

/**
 * A card around one chart: title, subtitle, source and note, a toolbar (download, copy, data view, explanation,
 * full screen), an optional actions menu, and the states loading, empty and error. The data view shows the chart's
 * rows as a table, the explain view the chart's explanation in words. Downloads in a fixed size draw the chart again in that shape.
 */
export function ChartCard({
  title,
  subtitle,
  source,
  note,
  children,
  data,
  columns,
  loading = false,
  error,
  onRetry,
  emptyMessage,
  toolbar,
  menu,
  views = allViews,
  explanation: ownExplanation,
  view: controlledView,
  defaultView = "chart",
  onViewChange,
  labels: ownLabels,
  exportRef,
  className,
}: ChartCardProps) {
  const labels = { ...defaultCardLabels, ...ownLabels }
  const id = React.useId()
  const card = React.useRef<HTMLElement>(null)
  const body = React.useRef<HTMLDivElement>(null)
  const [ownView, setOwnView] = React.useState<ChartView>(defaultView)
  const view = controlledView ?? ownView
  const [stage, setStage] = React.useState<Stage | null>(null)
  // the explanation the chart inside generates (reported by its frame), for the "Explain" view
  const [generated, setGenerated] = React.useState("")
  const explanation = ownExplanation ?? (generated || null)
  const offered = views.filter((v): v is Exclude<ChartView, "chart"> => v === "data" || (v === "explain" && Boolean(explanation)))
  // the views keep the chart's height, so the card does not jump when switching
  const chartBox = React.useRef<HTMLDivElement>(null)
  const [chartHeight, setChartHeight] = React.useState<number | undefined>(undefined)
  const endStage = React.useCallback(() => setStage(null), [])
  // a zoomed chart inside hands its reset to the toolbar ("Reset zoom" instead of a button of its own)
  const [zoomReset, setZoomReset] = React.useState<(() => void) | null>(null)
  const reportZoom = React.useCallback((reset: (() => void) | null) => setZoomReset(() => reset), [])

  const chartProps = (React.isValidElement(children) ? children.props : {}) as ChartElementProps
  const rows = data ?? chartProps.data ?? []
  const tableColumns = columns ?? chartColumns(chartProps, rows)

  const setView = (next: ChartView) => {
    // measured while the chart still shows
    const height = view === "chart" ? chartBox.current?.getBoundingClientRect().height : undefined
    if (height) setChartHeight(height)
    setOwnView(next)
    onViewChange?.(next)
  }

  const chart = React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
    ...(loading ? { loading: true } : {}),
    ...(emptyMessage !== undefined ? { emptyMessage } : {}),
  })

  /** Pictures as shown, or drawn again off screen for a fixed size (and while the data view hides the chart). */
  const renderPicture = (options: ChartExportOptions): Promise<ChartPicture> | ChartPicture => {
    const element = body.current
    const visible = element && view === "chart" ? chartSvg(element) : null
    if ((!options.size || options.size === "auto") && visible && element) return chartPicture(element, options)

    const legend = Boolean(element?.querySelector('.recharts-legend-wrapper, [data-slot="chart-legend"]'))
    const area =
      options.size && options.size !== "auto"
        ? chartArea(options.size, options.text ?? {}, { credit: options.credit, legend })
        : { width: element?.clientWidth || 600, height: Math.round((element?.clientWidth || 600) * 0.5625) }
    return new Promise((resolve, reject) => setStage({ ...area, options, resolve, reject }))
  }

  React.useImperativeHandle(exportRef, () => ({
    picture: async (options = {}) => {
      const text = { ...(card.current ? chartText(card.current) : {}), ...options.text }
      return renderPicture({ ...options, text })
    },
  }))

  const hasError = error !== undefined && error !== false && error !== null
  const showToolbar = toolbar !== false && !loading && !hasError

  return (
    <section
      ref={card}
      aria-labelledby={title ? `${id}-title` : undefined}
      aria-busy={loading || undefined}
      data-slot="chart-card"
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4 text-card-foreground shadow-xs sm:p-6",
        "[&:fullscreen]:overflow-auto [&:fullscreen]:rounded-none [&:fullscreen]:border-0 [&:fullscreen]:p-8",
        "[&:fullscreen_[data-slot=chart]]:max-h-[calc(100vh-12rem)] [&:fullscreen_[data-slot=chart-data]]:max-h-[calc(100vh-12rem)]",
        className
      )}
    >
      {title || subtitle || showToolbar || menu ? (
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="grid min-w-0 flex-1 basis-48 gap-1">
            {title ? (
              <h3 id={`${id}-title`} data-slot="chart-title" className="text-base leading-snug font-semibold">
                {title}
              </h3>
            ) : null}
            {subtitle ? (
              <p data-slot="chart-subtitle" className="text-sm text-muted-foreground">
                {subtitle}
              </p>
            ) : null}
          </div>
          {showToolbar || menu ? (
            <div className="-my-1 -mr-2 flex max-w-[calc(100%+0.5rem)] min-w-0 items-center justify-end">
              {showToolbar ? (
                <ChartToolbar
                  {...toolbar}
                  target={card}
                  data={rows.length ? rows : undefined}
                  columns={tableColumns}
                  view={view}
                  onViewChange={offered.length ? setView : undefined}
                  views={offered}
                  renderPicture={renderPicture}
                  onReset={toolbar?.onReset ?? zoomReset ?? undefined}
                  // one "More actions" menu: the card's items go below the actions that did not fit
                  menu={menu || toolbar?.menu ? (
                    <>
                      {toolbar?.menu}
                      {menu}
                    </>
                  ) : undefined}
                  labels={{
                    ...(ownLabels?.more ? { more: ownLabels.more } : {}),
                    ...(toolbar?.labels as Partial<ChartToolbarLabels> | undefined),
                  }}
                />
              ) : menu ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon-sm" aria-label={labels.more} title={labels.more} className="text-muted-foreground">
                      <MoreHorizontal />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="motion-reduce:data-open:animate-none motion-reduce:data-closed:animate-none">{menu}</DropdownMenuContent>
                </DropdownMenu>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <div ref={body} data-slot="chart-card-body" className="min-w-0">
        {hasError ? (
          <div
            role="alert"
            className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground"
          >
            <AlertCircle className="size-5 text-destructive" aria-hidden />
            <p>{error === true ? labels.error : error}</p>
            {onRetry ? (
              <Button variant="outline" size="sm" onClick={onRetry}>
                {labels.retry}
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <div ref={chartBox} hidden={view !== "chart"}>
              <ChartExplanationReport.Provider value={setGenerated}>
                <ChartZoomReport.Provider value={toolbar === false ? null : reportZoom}>{chart}</ChartZoomReport.Provider>
              </ChartExplanationReport.Provider>
            </div>
            {view === "data" ? <DataView rows={rows} columns={tableColumns} caption={labels.table} /> : null}
            {view === "explain" ? (
              <ExplainView heading={labels.explanation} minHeight={chartHeight}>
                {explanation ?? labels.noExplanation}
              </ExplainView>
            ) : null}
          </>
        )}
      </div>

      {source || note ? (
        <div className="grid gap-0.5 text-xs leading-relaxed text-muted-foreground">
          {note ? <p data-slot="chart-note">{note}</p> : null}
          {source ? <p data-slot="chart-source">{source}</p> : null}
        </div>
      ) : null}

      {stage ? (
        <ExportStage stage={stage} onDone={endStage}>
          {React.cloneElement(children as React.ReactElement<Record<string, unknown>>, { loading: undefined })}
        </ExportStage>
      ) : null}
    </section>
  )
}
