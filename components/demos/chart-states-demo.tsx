"use client"

import * as React from "react"

import { AreaChart } from "@/components/charts/area-chart"
import { BarChart } from "@/components/charts/bar-chart"
import { ComposedChart } from "@/components/charts/composed-chart"
import { LineChart } from "@/components/charts/line-chart"
import { PieChart } from "@/components/charts/pie-chart"
import { RadarChart } from "@/components/charts/radar-chart"
import { RadialChart } from "@/components/charts/radial-chart"
import { ScatterChart } from "@/components/charts/scatter-chart"
import { Switch } from "@/components/ui/switch"
import { type ChartConfig } from "@/components/ui/chart"
import {
  fixtureCases,
  pointFixtures,
  seriesFixtures,
  sliceFixtures,
  type FixtureCase,
  type FixtureSet,
} from "@/lib/chart-fixtures"
import { useL } from "@/lib/i18n"
import { cn } from "@/lib/utils"

const series = {
  a: { label: "Plan", color: "var(--chart-1)" },
  b: { label: "Actual", color: "var(--chart-2)" },
} satisfies ChartConfig

const points = {
  x: { label: "Spend" },
  y: { label: "Revenue", color: "var(--chart-1)" },
} satisfies ChartConfig

/** Every chart with the same props, to be shown with fixture data or as a placeholder. */
function charts(fixture: FixtureSet, loading: boolean) {
  const rows = seriesFixtures[fixture]
  const slices = sliceFixtures[fixture]
  const common = { loading, className: "aspect-auto h-44 w-full" }
  const round = { loading, className: "mx-auto aspect-square h-44" }

  return [
    ["Area", <AreaChart key="area" data={rows} config={series} index="label" {...common} />],
    ["Bar", <BarChart key="bar" data={rows} config={series} index="label" showValueAxis {...common} />],
    ["Line", <LineChart key="line" data={rows} config={series} index="label" showValueAxis {...common} />],
    [
      "Composed",
      <ComposedChart
        key="composed"
        data={rows}
        config={series}
        index="label"
        series={[{ key: "a", type: "bar" }, { key: "b", type: "line" }]}
        {...common}
      />,
    ],
    ["Scatter", <ScatterChart key="scatter" data={pointFixtures[fixture]} config={points} x="x" y="y" {...common} />],
    ["Radar", <RadarChart key="radar" data={rows} config={series} index="label" {...round} />],
    ["Pie", <PieChart key="pie" data={slices} config={{}} nameKey="name" valueKey="value" donut {...round} />],
    ["Radial", <RadialChart key="radial" data={slices} config={{}} nameKey="name" valueKey="value" {...round} />],
  ] as const
}

function ChartGrid({ fixture, loading }: { fixture: FixtureSet; loading: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {charts(fixture, loading).map(([name, chart]) => (
        <div key={name} className="grid min-w-0 gap-2 rounded-xl border p-4">
          <div className="text-sm font-medium">{name}</div>
          {chart}
        </div>
      ))}
    </div>
  )
}

/** Every chart with one of the awkward data sets; a button row switches the set. */
export function EdgeCasesDemo() {
  const l = useL()
  const [fixture, setFixture] = React.useState<FixtureCase>("empty")

  return (
    <div className="not-prose grid gap-4">
      <div role="radiogroup" aria-label={l({ en: "Data", de: "Daten" })} className="flex flex-wrap gap-2">
        {fixtureCases.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={fixture === item.id}
            onClick={() => setFixture(item.id)}
            className={cn(
              "h-8 rounded-md border px-3 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              fixture === item.id ? "bg-primary text-primary-foreground" : "hover:bg-accent"
            )}
          >
            {l(item)}
          </button>
        ))}
      </div>
      <ChartGrid fixture={fixture} loading={false} />
    </div>
  )
}

/** Every chart as its loading placeholder, with a switch to the real chart. */
export function LoadingDemo() {
  const l = useL()
  const [loading, setLoading] = React.useState(true)
  const id = React.useId()

  return (
    <div className="not-prose grid gap-4">
      <label htmlFor={id} className="flex w-fit items-center gap-2 text-sm">
        <Switch id={id} checked={loading} onCheckedChange={setLoading} />
        {l({ en: "Loading", de: "Lädt" })}
      </label>
      <ChartGrid fixture="regular" loading={loading} />
    </div>
  )
}
