"use client"

import * as React from "react"
import Link from "next/link"

import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { CATALOGUE, docsAnchor, ERROR_CODES, errorsFor, type ErrorCode } from "@/lib/core/catalogue"
import { DATA_TYPE_INFO, DATA_TYPES, type DataType, type Locale } from "@/lib/core/data-types"
import { CHART_NAMES, type ChannelContract, type ChartName } from "@/lib/core/define"
import { cn } from "@/lib/utils"
import { ScrollRegion } from "@/components/scroll-region"

/**
 * Docs blocks generated from the chart contracts and the error catalogue, so the docs, the validation and the
 * auto-select read the same rules. Every block takes `lang` because each docs page has one file per language.
 */

type Lang = { lang?: Locale }

/** Text with `code` spans, as the catalogue writes them. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("`").map((part, i) =>
        i % 2 ? (
          <code key={i} className="rounded bg-muted px-1 py-0.5 text-[0.85em]">
            {part}
          </code>
        ) : (
          part
        )
      )}
    </>
  )
}

const chartHref = (name: ChartName) => `/docs/charts/${name}`

function ChartLink({ name, lang = "en", children }: { name: ChartName; children?: React.ReactNode } & Lang) {
  return (
    <Link href={chartHref(name)} className="font-medium underline underline-offset-4">
      {children ?? CHART_CONTRACTS[name].title[lang]}
    </Link>
  )
}

/** "When to use": the `useFor` rules of a chart. */
export function UseFor({ chart, lang = "en" }: { chart: ChartName } & Lang) {
  return (
    <ul>
      {CHART_CONTRACTS[chart].useFor.map((rule) => (
        <li key={rule.en}>
          <Rich text={rule[lang]} />
        </li>
      ))}
    </ul>
  )
}

/** "When to avoid": the `avoidFor` rules of a chart, each with the alternative. */
export function AvoidFor({ chart, lang = "en" }: { chart: ChartName } & Lang) {
  const instead = lang === "de" ? "Besser:" : "Instead:"
  return (
    <ul>
      {CHART_CONTRACTS[chart].avoidFor.map((rule) => (
        <li key={rule.when.en}>
          {rule.when[lang]}{" "}
          <span className="text-muted-foreground">
            {instead}{" "}
            {rule.instead ? (
              <ChartLink name={rule.instead} lang={lang}>
                {rule.hint ? rule.hint[lang] : CHART_CONTRACTS[rule.instead].title[lang]}
              </ChartLink>
            ) : (
              rule.hint?.[lang]
            )}
            .
          </span>
        </li>
      ))}
    </ul>
  )
}

function TypeChip({ type, lang = "en" }: { type: DataType } & Lang) {
  return (
    <span
      title={DATA_TYPE_INFO[type].description[lang]}
      className="mr-1 mb-1 inline-flex items-center gap-1 rounded-md border bg-muted/50 px-1.5 py-0.5 text-xs whitespace-nowrap"
    >
      <code className="bg-transparent p-0 text-xs">{type}</code>
      <span className="text-muted-foreground">{DATA_TYPE_INFO[type].label[lang]}</span>
    </span>
  )
}

function channelNotes(channel: ChannelContract, lang: Locale): string[] {
  const de = lang === "de"
  const notes: string[] = []
  if (channel.required) notes.push(de ? "Pflicht" : "required")
  if (channel.defaultsToConfig) notes.push(de ? "ohne Angabe: alle Schlüssel von config" : "default: every key of config")
  if (channel.multiple) notes.push(de ? "mehrere Felder" : "several fields")
  if (channel.maxFields) notes.push(de ? `gut lesbar bis ${channel.maxFields} Felder` : `reads well up to ${channel.maxFields} fields`)
  if (channel.minCategories) notes.push(de ? `mindestens ${channel.minCategories} Werte` : `at least ${channel.minCategories} values`)
  if (channel.maxCategories) notes.push(de ? `höchstens ${channel.maxCategories} Werte` : `up to ${channel.maxCategories} values`)
  if (channel.nonNegative) notes.push(de ? "nicht unter null" : "not below zero")
  if (channel.sorted) notes.push(de ? "Zeitpunkte in Reihenfolge" : "points in time in order")
  if (channel.unique) notes.push(de ? "jeder Wert einmal" : "each value once")
  if (channel.atMostSetting) notes.push(de ? `höchstens \`${channel.atMostSetting}\`` : `at most \`${channel.atMostSetting}\``)
  if (channel.uncertainty) notes.push(de ? "Zahl oder Paar [unten, oben]" : "number or [below, above] pair")
  return notes
}

/** "Data it accepts": one row per channel prop with the accepted data types, generated from the contract. */
export function Accepts({ chart, lang = "en" }: { chart: ChartName } & Lang) {
  const de = lang === "de"
  return (
    <ScrollRegion label={de ? "Daten, die es nimmt" : "Data it accepts"} className="not-prose my-4 overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th className="px-3 py-2 font-medium">Prop</th>
            <th className="px-3 py-2 font-medium">{de ? "Wofür" : "For"}</th>
            <th className="px-3 py-2 font-medium">{de ? "Nimmt" : "Accepts"}</th>
          </tr>
        </thead>
        <tbody>
          {Object.values(CHART_CONTRACTS[chart].channels).map((channel) => (
            <tr key={channel.prop} className="border-t align-top">
              <td className="px-3 py-2">
                <code className="text-xs">{channel.prop}</code>
              </td>
              <td className="px-3 py-2">
                {channel.label[lang]}
                {channelNotes(channel, lang).length ? (
                  <div className="mt-1 text-xs text-muted-foreground">
                    <Rich text={channelNotes(channel, lang).join(" · ")} />
                  </div>
                ) : null}
              </td>
              <td className="px-3 py-2">
                {channel.accepts.map((type) => (
                  <TypeChip key={type} type={type} lang={lang} />
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  )
}

/** "Which chart when": every chart with its rules and links, generated from the contracts. */
export function WhichChart({ lang = "en" }: Lang) {
  const de = lang === "de"
  return (
    <div className="not-prose my-6 grid gap-4 md:grid-cols-2">
      {CHART_NAMES.map((name) => {
        const contract = CHART_CONTRACTS[name]
        return (
          <section key={name} id={name} className="rounded-xl border p-4">
            <h3 className="text-base font-semibold">
              <ChartLink name={name} lang={lang} />
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">{contract.description[lang]}</p>
            <div className="mt-3 text-sm font-medium">{de ? "Verwenden für" : "Use for"}</div>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {contract.useFor.map((rule) => (
                <li key={rule.en}>
                  <Rich text={rule[lang]} />
                </li>
              ))}
            </ul>
            <div className="mt-3 text-sm font-medium">{de ? "Vermeiden bei" : "Avoid for"}</div>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {contract.avoidFor.map((rule) => (
                <li key={rule.when.en}>
                  {rule.when[lang]}{" "}
                  {rule.instead ? (
                    <span className="text-muted-foreground">
                      → <ChartLink name={rule.instead} lang={lang} />
                    </span>
                  ) : rule.hint ? (
                    <span className="text-muted-foreground">→ {rule.hint[lang]}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

/** The data types with what they mean and examples of how they are written. */
export function DataTypesTable({ lang = "en" }: Lang) {
  const de = lang === "de"
  return (
    <ScrollRegion label={de ? "Datentypen" : "Data types"} className="not-prose my-4 overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th className="px-3 py-2 font-medium">{de ? "Typ" : "Type"}</th>
            <th className="px-3 py-2 font-medium">{de ? "Bedeutung" : "Meaning"}</th>
            <th className="px-3 py-2 font-medium">{de ? "Erkannt in" : "Detected in"}</th>
          </tr>
        </thead>
        <tbody>
          {DATA_TYPES.filter((type) => type !== "unknown").map((type) => (
            <tr key={type} className="border-t align-top">
              <td className="px-3 py-2 whitespace-nowrap">
                <code className="text-xs">{type}</code>
                <div className="text-xs text-muted-foreground">{DATA_TYPE_INFO[type].label[lang]}</div>
              </td>
              <td className="px-3 py-2">{DATA_TYPE_INFO[type].description[lang]}</td>
              <td className="px-3 py-2">
                {DATA_TYPE_INFO[type].examples.map((example) => (
                  <code key={example} className="mr-1 mb-1 inline-block rounded bg-muted px-1 py-0.5 text-xs">
                    {example}
                  </code>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  )
}

const SEVERITY_STYLE = {
  error: "bg-destructive/10 text-destructive",
  warning: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  info: "bg-muted text-muted-foreground",
} as const

/** Every error code with both messages and the fix, filterable by chart. Anchors match the console links. */
export function ErrorCatalogue({ lang = "en" }: Lang) {
  const de = lang === "de"
  const [chart, setChart] = React.useState<ChartName | "all" | "data">("all")
  const codes = ERROR_CODES.filter((code) =>
    chart === "all" ? true : chart === "data" ? code.startsWith("DATA_") : errorsFor(chart).includes(code)
  )
  const filters: { id: typeof chart; label: string }[] = [
    { id: "all", label: de ? "Alle" : "All" },
    ...CHART_NAMES.map((name) => ({ id: name, label: CHART_CONTRACTS[name].title[lang] })),
    { id: "data", label: de ? "CSV und Erkennung" : "CSV and detection" },
  ]
  return (
    <div className="not-prose my-6">
      <div role="group" aria-label={de ? "Nach Diagramm filtern" : "Filter by chart"} className="flex flex-wrap gap-1.5">
        {filters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            aria-pressed={chart === filter.id}
            onClick={() => setChart(filter.id)}
            className={cn(
              "h-8 rounded-md border px-2.5 text-xs transition-colors",
              chart === filter.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"
            )}
          >
            {filter.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {codes.length} {de ? "Codes" : "codes"}
      </p>
      <div className="mt-2 grid gap-3">
        {codes.map((code) => (
          <ErrorEntryCard key={code} code={code} lang={lang} />
        ))}
      </div>
    </div>
  )
}

function ErrorEntryCard({ code, lang = "en" }: { code: ErrorCode } & Lang) {
  const de = lang === "de"
  const entry = CATALOGUE[code]
  const charts: "all" | readonly ChartName[] = entry.charts
  return (
    <section id={docsAnchor(code)} className="scroll-mt-24 rounded-xl border p-4">
      <div className="flex flex-wrap items-center gap-2">
        <code className="text-sm font-semibold break-all">{code}</code>
        <span className={cn("rounded px-1.5 py-0.5 text-xs", SEVERITY_STYLE[entry.severity])}>
          {{ error: de ? "Fehler" : "error", warning: de ? "Warnung" : "warning", info: "info" }[entry.severity]}
        </span>
        <span className="text-xs text-muted-foreground">
          {charts === "all" ? (de ? "alle Diagramme" : "all charts") : charts.length ? charts.join(", ") : de ? "Daten" : "data"}
        </span>
      </div>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-[8rem_1fr]">
        <dt className="text-muted-foreground">{de ? "Für Nutzer" : "User sees"}</dt>
        <dd><Rich text={entry.user[lang]} /></dd>
        <dt className="text-muted-foreground">{de ? "Für Entwickler" : "Developer sees"}</dt>
        <dd><Rich text={entry.dev[lang]} /></dd>
        <dt className="text-muted-foreground">{de ? "Lösung" : "Fix"}</dt>
        <dd><Rich text={entry.fix[lang]} /></dd>
      </dl>
    </section>
  )
}
