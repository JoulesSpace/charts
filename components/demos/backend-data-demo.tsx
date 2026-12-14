"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight, RotateCcw, ZoomIn, ZoomOut } from "lucide-react"

import { BarChart } from "@/components/charts/bar-chart"
import { LineChart } from "@/components/charts/line-chart"
import { useChartData } from "@/components/charts/use-chart-data"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import type { Locale } from "@/lib/core/data-types"
import { buildPayload, payloadBytes, type BuildOptions } from "@/lib/core/payload/build"
import type { ChartDataRequest, ChartPayload, DownsampleMethod } from "@/lib/core/payload/types"
import { cn } from "@/lib/utils"

// Made-up readings of a solar plant: one every 15 seconds for a year, about two million rows, generated in the
// browser. The "server" below is a function that builds a payload from them, as an API route would.
const STEP = 15_000
const ROWS = Math.round((365 * 86_400_000) / STEP)
const START = Date.UTC(2025, 0, 1)

let readings: { time: Float64Array; value: Float64Array } | undefined

function makeReadings() {
  if (readings) return readings
  const time = new Float64Array(ROWS)
  const value = new Float64Array(ROWS)
  let seed = 42
  let cloud = 0
  for (let i = 0; i < ROWS; i++) {
    seed = (seed * 16807) % 2147483647
    const noise = seed / 2147483647
    const t = START + i * STEP
    const dayShare = ((t % 86_400_000) / 86_400_000) * 2 * Math.PI
    const season = 0.55 + 0.45 * Math.sin(((t - START) / (365 * 86_400_000)) * 2 * Math.PI - Math.PI / 2)
    cloud = cloud * 0.999 + (noise - 0.5) * 0.02
    const sun = Math.max(0, -Math.cos(dayShare))
    const spike = noise > 0.999995 ? 45 : 0
    time[i] = t
    value[i] = Math.max(0, sun * season * (80 - Math.abs(cloud) * 160) + (noise - 0.5) * 3 + spike)
  }
  readings = { time, value }
  return readings
}

const fields: BuildOptions["fields"] = {
  time: { type: "temporal" },
  value: { label: "Output", unit: "kW", format: { decimals: 1 } },
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener("abort", () => {
      clearTimeout(timer)
      reject(new DOMException("aborted", "AbortError"))
    })
  })

const methods: { id: DownsampleMethod | "band"; label: { en: string; de: string } }[] = [
  { id: "lttb", label: { en: "LTTB", de: "LTTB" } },
  { id: "minmax", label: { en: "Min-max", de: "Min-Max" } },
  { id: "band", label: { en: "Mean and range", de: "Mittel und Spanne" } },
]

const text = {
  en: {
    source: "rows in the browser",
    shown: "points drawn",
    size: "payload",
    time: "built in",
    requests: "requests",
    hits: "from cache",
    steps: "steps",
    window: "Visible window",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    left: "Earlier",
    right: "Later",
    reset: "Show everything",
    method: "Downsampling",
    title: "Two million readings, at most a thousand points on screen",
    subtitle: "Solar plant output in kW, one reading every 15 seconds (made-up data)",
    monthly: "The same rows as monthly means",
    monthlySub: "Aggregated by the builder: timeUnit month, aggregate mean",
    json: "The payload (first rows)",
    loading: "Generating two million rows…",
  },
  de: {
    source: "Zeilen im Browser",
    shown: "gezeichnete Punkte",
    size: "Payload",
    time: "gebaut in",
    requests: "Anfragen",
    hits: "aus dem Cache",
    steps: "Schritte",
    window: "Sichtbarer Ausschnitt",
    zoomIn: "Hineinzoomen",
    zoomOut: "Herauszoomen",
    left: "Früher",
    right: "Später",
    reset: "Alles zeigen",
    method: "Ausdünnen",
    title: "Zwei Millionen Messwerte, höchstens tausend Punkte auf dem Bildschirm",
    subtitle: "Leistung einer Solaranlage in kW, ein Messwert alle 15 Sekunden (erfundene Daten)",
    monthly: "Dieselben Zeilen als Monatsmittel",
    monthlySub: "Vom Builder zusammengefasst: timeUnit month, aggregate mean",
    json: "Die Payload (erste Zeilen)",
    loading: "Zwei Millionen Zeilen werden erzeugt …",
  },
}

/** Measures the width of an element that may appear after a placeholder (callback ref). */
function useWidth() {
  const [width, setWidth] = React.useState(0)
  const observer = React.useRef<ResizeObserver | null>(null)
  const ref = React.useCallback((element: HTMLElement | null) => {
    observer.current?.disconnect()
    observer.current = null
    if (!element || typeof ResizeObserver === "undefined") return
    const next = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width / 50) * 50
      setWidth((current) => (current === w ? current : w))
    })
    next.observe(element)
    observer.current = next
  }, [])
  return [ref, width] as const
}

function steps(payload: ChartPayload | undefined, locale: Locale) {
  if (!payload) return ""
  const nf = new Intl.NumberFormat(locale === "de" ? "de-DE" : "en-US")
  return payload.meta.transforms
    .map((t) => {
      if (t.op === "window") return `window (${nf.format(t.rows)})`
      if (t.op === "downsample") return `${t.method} ${nf.format(t.from)} → ${nf.format(t.to)}`
      if (t.op === "timeUnit") return `timeUnit ${t.unit}`
      if (t.op === "aggregate") return `${t.fn}`
      return t.op
    })
    .join(" · ")
}

/** Two million rows made in the browser, served through a payload builder with zoom round trips. */
export function BackendDataDemo({ lang = "en" }: { lang?: Locale }) {
  const t = text[lang]
  const nf = new Intl.NumberFormat(lang === "de" ? "de-DE" : "en-US")
  const [method, setMethod] = React.useState<DownsampleMethod | "band">("lttb")
  const [sizeRef, width] = useWidth()
  const [built, setBuilt] = React.useState<{ bytes: number; ms: number }>({ bytes: 0, ms: 0 })

  // the "server": reads the request (window, points) and answers with a payload, after a short network pause
  const answer = React.useCallback(
    async (request: ChartDataRequest, signal: AbortSignal) => {
      await wait(120, signal)
      const data = makeReadings()
      const started = performance.now()
      const payload = buildPayload(data, {
        chart: "line",
        index: "time",
        series: ["value"],
        fields,
        window: request.window ?? null,
        points: request.points ?? 1000,
        downsample: method === "band" ? { method: "mean", envelope: true } : method,
        digits: 2,
        props: { curve: "linear" },
      })
      setBuilt({ bytes: payloadBytes(payload), ms: Math.round(performance.now() - started) })
      return payload
    },
    [method]
  )
  const chart = useChartData(answer, { key: method, width: width || 640, locale: lang, debounce: 120 })

  const monthlySource = React.useCallback(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0))
    return buildPayload(makeReadings(), { chart: "bar", index: "time", series: ["value"], fields, timeUnit: "month", aggregate: "mean", digits: 1 })
  }, [])
  const monthly = useChartData(monthlySource, { key: "monthly", locale: lang })

  const extent = chart.extent
  const window = chart.window ?? extent
  const fmt = React.useMemo(() => new Intl.DateTimeFormat(lang === "de" ? "de-DE" : "en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }), [lang])
  const shown = chart.payload
  const preview = shown ? JSON.stringify({ ...shown, data: "rows" in shown.data ? { rows: shown.data.rows.slice(0, 3) } : shown.data }, null, 2) : ""

  return (
    <div className="not-prose my-6 grid gap-4 rounded-xl border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1" role="group" aria-label={t.method}>
          {methods.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={method === m.id}
              onClick={() => setMethod(m.id)}
              className={cn("h-8 rounded-md border px-2.5 text-xs transition-colors", method === m.id ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
            >
              {m.label[lang]}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-1">
          <Button variant="outline" size="icon-sm" aria-label={t.left} title={t.left} disabled={!chart.window} onClick={() => chart.pan(-0.5)}>
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label={t.zoomIn} title={t.zoomIn} disabled={!extent} onClick={() => chart.zoom(0.25)}>
            <ZoomIn />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label={t.zoomOut} title={t.zoomOut} disabled={!chart.window} onClick={() => chart.zoom(4)}>
            <ZoomOut />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label={t.right} title={t.right} disabled={!chart.window} onClick={() => chart.pan(0.5)}>
            <ChevronRight />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label={t.reset} title={t.reset} disabled={!chart.window} onClick={chart.reset}>
            <RotateCcw />
          </Button>
        </div>
      </div>

      <div ref={sizeRef} className="flex min-w-0 flex-col" aria-busy={chart.refining || undefined}>
        <LineChart
          index="time"
          series={["value"]}
          title={t.title}
          subtitle={t.subtitle}
          emptyMessage={t.loading}
          {...chart.props}
          className={cn("transition-opacity", chart.refining ? "opacity-70" : "")}
        />
      </div>

      {extent && window ? (
        <label className="grid gap-2 text-sm">
          <span className="flex flex-wrap justify-between gap-2 text-muted-foreground">
            <span className="font-medium text-foreground">{t.window}</span>
            <span className="tabular-nums">
              {fmt.format(window[0])} – {fmt.format(window[1])}
            </span>
          </span>
          <Slider
            min={extent[0]}
            max={extent[1]}
            step={STEP}
            minStepsBetweenThumbs={20}
            value={[window[0], window[1]]}
            onValueChange={(value) => chart.setWindow([value[0], value[1]])}
            aria-label={t.window}
          />
        </label>
      ) : null}

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3 lg:grid-cols-6">
        {[
          [t.source, nf.format(ROWS)],
          [t.shown, nf.format(shown?.meta.rows ?? 0)],
          [t.size, `${nf.format(Math.round(built.bytes / 102.4) / 10)} KB`],
          [t.time, `${nf.format(built.ms)} ms`],
          [t.requests, nf.format(chart.stats.fetches)],
          [t.hits, nf.format(chart.stats.cacheHits)],
        ].map(([label, value]) => (
          <div key={label} className="grid">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-medium tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs break-words text-muted-foreground">
        <span className="font-medium text-foreground">{t.steps}:</span> {steps(shown, lang)}
      </p>

      <BarChart index="time" series={["value"]} title={t.monthly} subtitle={t.monthlySub} {...monthly.props} />

      <details className="rounded-lg border p-3 text-sm">
        <summary className="cursor-pointer font-medium">{t.json}</summary>
        <pre className="mt-3 max-h-80 overflow-auto rounded-md bg-muted p-3 text-xs" tabIndex={0}>
          {preview}
        </pre>
      </details>
    </div>
  )
}
