"use client"

import * as React from "react"

import { AutoChart } from "@/components/charts/auto-chart"
import { autoChartSamples, confidenceLabel } from "@/components/demos/auto-chart-samples"
import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { CHART_NAMES, type ChartName } from "@/lib/core/define"
import type { DetectionResult } from "@/lib/core/detect"
import type { Locale } from "@/lib/core/data-types"
import { cn } from "@/lib/utils"
import { ScrollRegion } from "@/components/scroll-region"

/** Paste a CSV, get the best chart with the reason, and see what was detected per column. All sample data is made up. */
export function AutoChartDemo({ lang = "en" }: { lang?: Locale }) {
  const de = lang === "de"
  const [sample, setSample] = React.useState(autoChartSamples[0].id)
  const [text, setText] = React.useState(autoChartSamples[0].csv)
  const [chart, setChart] = React.useState<ChartName | "">("")
  const [detection, setDetection] = React.useState<DetectionResult | undefined>(undefined)
  const [deferred, setDeferred] = React.useState(text)

  // parse after a short pause while typing, not on every key
  React.useEffect(() => {
    const timer = setTimeout(() => setDeferred(text), 250)
    return () => clearTimeout(timer)
  }, [text])

  const onSuggest = React.useCallback(({ detection }: { detection: DetectionResult }) => setDetection(detection), [])

  return (
    <div className="not-prose my-6 grid gap-4 rounded-xl border p-4">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={de ? "Beispieldaten" : "Sample data"}>
        {autoChartSamples.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={sample === item.id}
            onClick={() => {
              setSample(item.id)
              setText(item.csv)
              setDeferred(item.csv)
              setChart("")
            }}
            className={cn(
              "h-8 rounded-md border px-2.5 text-xs transition-colors",
              sample === item.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"
            )}
          >
            {item.label[lang]}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">{de ? "CSV einfügen oder bearbeiten" : "Paste or edit a CSV"}</span>
          <textarea
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setSample("")
            }}
            spellCheck={false}
            rows={10}
            className="min-h-48 w-full resize-y rounded-md border bg-background p-2 font-mono text-xs leading-relaxed"
          />
          <span className="text-xs text-muted-foreground">
            {de
              ? "Komma, Semikolon, Tab oder |; deutsche und englische Zahlen und Daten. Nichts verlässt den Browser."
              : "Comma, semicolon, tab or |; German and English numbers and dates. Nothing leaves your browser."}
          </span>
        </label>
        <div className="grid min-w-0 content-start gap-2">
          <label className="flex items-center gap-2 text-sm">
            <span className="font-medium">{de ? "Diagramm" : "Chart"}</span>
            <select
              value={chart}
              onChange={(event) => setChart(event.target.value as ChartName | "")}
              className="h-8 rounded-md border bg-background px-2 text-sm"
            >
              <option value="">{de ? "Automatisch" : "Automatic"}</option>
              {CHART_NAMES.map((name) => (
                <option key={name} value={name}>
                  {CHART_CONTRACTS[name].title[lang]}
                </option>
              ))}
            </select>
          </label>
          <AutoChart key={`${sample}-${chart}`} data={deferred} chart={chart || undefined} locale={lang} onSuggest={onSuggest} />
        </div>
      </div>
      {detection && detection.columns.length ? (
        <ul aria-label={de ? "Erkannte Spalten" : "Detected columns"} className="grid gap-2 sm:hidden">
          {detection.columns.map((column) => (
            <li key={column.key} className="rounded-lg border p-3 text-sm">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-medium">{column.key}</span>
                <code className="text-xs">{column.type}</code>
                <span className="text-xs text-muted-foreground">{confidenceLabel(column.confidence, lang)}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{column.reasons.map((reason) => reason.text).join(" ")}</p>
            </li>
          ))}
        </ul>
      ) : null}
      {detection && detection.columns.length ? (
        <ScrollRegion label={de ? "Erkannte Spalten" : "Detected columns"} className="hidden overflow-x-auto rounded-lg border sm:block">
          <table className="w-full text-sm">
            <caption className="sr-only">{de ? "Erkannte Spalten" : "Detected columns"}</caption>
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="px-3 py-2 font-medium">{de ? "Spalte" : "Column"}</th>
                <th className="px-3 py-2 font-medium">{de ? "Typ" : "Type"}</th>
                <th className="px-3 py-2 font-medium">{de ? "Sicherheit" : "Confidence"}</th>
                <th className="px-3 py-2 font-medium">{de ? "Warum" : "Why"}</th>
              </tr>
            </thead>
            <tbody>
              {detection.columns.map((column) => (
                <tr key={column.key} className="border-t align-top">
                  <td className="px-3 py-2 font-medium">{column.key}</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <code className="text-xs">{column.type}</code>
                    {column.facets.granularity || column.facets.currency || column.facets.geo || column.facets.unit ? (
                      <span className="text-xs text-muted-foreground">
                        {" "}
                        {column.facets.granularity ?? column.facets.currency ?? column.facets.geo ?? column.facets.unit}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">{confidenceLabel(column.confidence, lang)}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">{column.reasons.map((reason) => reason.text).join(" ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      ) : null}
    </div>
  )
}
