"use client"

import * as React from "react"
import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock"

import { AreaChart } from "@/components/charts/area-chart"
import { BarChart } from "@/components/charts/bar-chart"
import {
  chartPresets,
  chartStyleCode,
  chartTones,
  presetStyles,
  type ChartPreset,
  type ChartTone,
} from "@/components/charts/chart-style"
import { ComposedChart } from "@/components/charts/composed-chart"
import { LineChart } from "@/components/charts/line-chart"
import { PieChart } from "@/components/charts/pie-chart"
import { RadarChart } from "@/components/charts/radar-chart"
import { RadialChart } from "@/components/charts/radial-chart"
import { ScatterChart } from "@/components/charts/scatter-chart"
import { CopyButton } from "@/components/copy-button"
import { type ChartConfig } from "@/components/ui/chart"
import { type Translated, useL } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// sample data, made up for this page: bike rentals of a small city scheme
const months = [
  { month: "Jan", ebike: 1240, classic: 2010 },
  { month: "Feb", ebike: 1580, classic: 2150 },
  { month: "Mar", ebike: 2460, classic: 2620 },
  { month: "Apr", ebike: 3310, classic: 2890 },
  { month: "May", ebike: 4120, classic: 3050 },
  { month: "Jun", ebike: 4870, classic: 3180 },
]
const bikes = {
  ebike: { label: "E-bikes", color: "var(--chart-1)" },
  classic: { label: "Classic bikes", color: "var(--chart-2)" },
} satisfies ChartConfig

const stations = [
  { station: "Harbour", share: 34 },
  { station: "Old town", share: 26 },
  { station: "Campus", share: 21 },
  { station: "Station", share: 12 },
  { station: "Park", share: 7 },
]
const stationConfig = {
  Harbour: { label: "Harbour", color: "var(--chart-1)" },
  "Old town": { label: "Old town", color: "var(--chart-2)" },
  Campus: { label: "Campus", color: "var(--chart-3)" },
  Station: { label: "Station", color: "var(--chart-4)" },
  Park: { label: "Park", color: "var(--chart-5)" },
} satisfies ChartConfig

const traits = [
  { trait: "Range", ebike: 82, classic: 45 },
  { trait: "Speed", ebike: 76, classic: 58 },
  { trait: "Price", ebike: 40, classic: 88 },
  { trait: "Weight", ebike: 35, classic: 80 },
  { trait: "Fun", ebike: 90, classic: 70 },
]

const trips = [
  { km: 1.2, minutes: 7, kind: "ebike" },
  { km: 2.8, minutes: 11, kind: "ebike" },
  { km: 4.1, minutes: 15, kind: "ebike" },
  { km: 6.5, minutes: 21, kind: "ebike" },
  { km: 8.2, minutes: 27, kind: "ebike" },
  { km: 1.0, minutes: 8, kind: "classic" },
  { km: 2.2, minutes: 13, kind: "classic" },
  { km: 3.4, minutes: 19, kind: "classic" },
  { km: 4.8, minutes: 26, kind: "classic" },
  { km: 5.9, minutes: 33, kind: "classic" },
]
const tripConfig = {
  km: { label: "Distance (km)" },
  minutes: { label: "Minutes" },
  ...bikes,
} satisfies ChartConfig

type Kind = "bar" | "line" | "area" | "composed" | "scatter" | "pie" | "radar" | "radial"
const kinds: Kind[] = ["bar", "line", "area", "composed", "scatter", "pie", "radar", "radial"]

const names: Record<ChartPreset, Translated> = {
  research: { en: "Research", de: "Forschung" },
  business: { en: "Business", de: "Business" },
  marketing: { en: "Marketing", de: "Marketing" },
  editorial: { en: "Editorial", de: "Redaktion" },
  dashboard: { en: "Dashboard", de: "Dashboard" },
}

const uses: Record<ChartPreset, Translated> = {
  research: { en: "Papers and theses", de: "Paper und Abschlussarbeiten" },
  business: { en: "Reports and slides", de: "Berichte und Folien" },
  marketing: { en: "Landing pages and posts", de: "Landingpages und Posts" },
  editorial: { en: "Articles and stories", de: "Artikel und Geschichten" },
  dashboard: { en: "Apps and live screens", de: "Apps und Live-Ansichten" },
}

const toneNames: Record<ChartTone, Translated> = {
  serious: { en: "Serious", de: "Seriös" },
  neutral: { en: "Neutral", de: "Neutral" },
  playful: { en: "Playful", de: "Verspielt" },
}

const title: Translated = { en: "E-bikes overtook classic bikes in April", de: "E-Bikes haben im April die klassischen Räder überholt" }

/** One chart of the chosen kind with a preset and a tone. */
function Chart({ kind, preset, tone, l }: { kind: Kind; preset: ChartPreset; tone?: ChartTone; l: ReturnType<typeof useL> }) {
  const style = { preset, tone, className: "aspect-[4/3] w-full" }
  const round = { preset, tone, className: "mx-auto aspect-square max-h-56 w-full" }
  const text = { title: l(title), source: l({ en: "Sample data", de: "Beispieldaten" }) }

  switch (kind) {
    case "bar":
      return <BarChart data={months} config={bikes} index="month" {...style} {...text} />
    case "line":
      return <LineChart data={months} config={bikes} index="month" {...style} {...text} />
    case "area":
      return <AreaChart data={months} config={bikes} index="month" {...style} {...text} />
    case "composed":
      return (
        <ComposedChart
          data={months}
          config={bikes}
          index="month"
          series={[
            { key: "classic", type: "bar" },
            { key: "ebike", type: "line" },
          ]}
          {...style}
          {...text}
        />
      )
    case "scatter":
      return (
        <ScatterChart
          data={trips}
          config={tripConfig}
          x="km"
          y="minutes"
          group="kind"
          {...style}
          title={l({ en: "E-bikes are faster on longer trips", de: "E-Bikes sind auf längeren Strecken schneller" })}
          source={text.source}
        />
      )
    case "pie":
      return (
        <PieChart
          data={stations}
          config={stationConfig}
          nameKey="station"
          valueKey="share"
          donut
          {...round}
          title={l({ en: "A third of rentals start at the harbour", de: "Ein Drittel der Fahrten beginnt am Hafen" })}
          source={text.source}
        />
      )
    case "radar":
      return (
        <RadarChart
          data={traits}
          config={bikes}
          index="trait"
          {...round}
          title={l({ en: "E-bikes win on range, classic bikes on price", de: "E-Bikes punkten bei Reichweite, klassische Räder beim Preis" })}
          source={text.source}
        />
      )
    case "radial":
      return (
        <RadialChart
          data={stations}
          config={stationConfig}
          nameKey="station"
          valueKey="share"
          {...round}
          title={l({ en: "Where rentals start", de: "Wo die Fahrten beginnen" })}
          source={text.source}
        />
      )
  }
}

const component: Record<Kind, string> = {
  bar: 'BarChart data={data} config={config} index="month"',
  line: 'LineChart data={data} config={config} index="month"',
  area: 'AreaChart data={data} config={config} index="month"',
  composed: 'ComposedChart data={data} config={config} index="month" series={series}',
  scatter: 'ScatterChart data={data} config={config} x="km" y="minutes" group="kind"',
  pie: 'PieChart data={data} config={config} nameKey="station" valueKey="share" donut',
  radar: 'RadarChart data={data} config={config} index="trait"',
  radial: 'RadialChart data={data} config={config} nameKey="station" valueKey="share"',
}

const codeOf = (kind: Kind, preset: ChartPreset, tone?: ChartTone) =>
  `<${component[kind]} preset="${preset}"${tone ? ` tone="${tone}"` : ""} />`

function Segments<TValue extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: TValue
  options: { value: TValue; label: string }[]
  onChange: (value: TValue) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1 rounded-md border p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-sm px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
            value === option.value && "bg-accent text-foreground"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/**
 * One chart in all five presets side by side, a tone switch and a chart switch; each card copies its code,
 * and the provider code below sets the picked preset and tone for a whole app.
 */
export function StylePresetsDemo() {
  const l = useL()
  const [kind, setKind] = React.useState<Kind>("bar")
  const [tone, setTone] = React.useState<ChartTone | "own">("own")
  const [picked, setPicked] = React.useState<ChartPreset>("business")
  const chosenTone = tone === "own" ? undefined : tone

  return (
    <div className="not-prose my-6 flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <Segments
          label={l({ en: "Tone", de: "Ton" })}
          value={tone}
          options={[
            { value: "own", label: l({ en: "Own tone", de: "Eigener Ton" }) },
            ...chartTones.map((value) => ({ value, label: l(toneNames[value]) })),
          ]}
          onChange={setTone}
        />
        <Segments
          label={l({ en: "Chart", de: "Diagramm" })}
          value={kind}
          options={kinds.map((value) => ({ value, label: value }))}
          onChange={setKind}
        />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {chartPresets.map((preset) => (
          <section
            key={preset}
            aria-label={l(names[preset])}
            onClick={() => setPicked(preset)}
            className={cn(
              "flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground transition-colors",
              picked === preset && "border-foreground/40"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold">
                  {l(names[preset])}{" "}
                  <span className="font-normal text-muted-foreground">
                    · {l(toneNames[chosenTone ?? presetStyles[preset].tone])}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">{l(uses[preset])}</p>
              </div>
              <CopyButton value={codeOf(kind, preset, chosenTone)} label={{ en: "Copy code", de: "Code kopieren" }} />
            </div>
            <Chart kind={kind} preset={preset} tone={chosenTone} l={l} />
            <code className="truncate font-mono text-[11px] text-muted-foreground">
              preset=&quot;{preset}&quot;{chosenTone ? ` tone="${chosenTone}"` : ""}
            </code>
          </section>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {l({
          en: "Click a card to pick its preset for the whole app; copy the provider below into your layout.",
          de: "Klicke auf eine Karte, um ihre Vorlage für die ganze App zu wählen; kopiere den Provider unten in dein Layout.",
        })}
      </p>
      <DynamicCodeBlock lang="tsx" code={chartStyleCode({ preset: picked, tone: chosenTone })} />
    </div>
  )
}
