"use client"

import * as React from "react"

import { ChartMessagesProvider } from "@/components/charts/chart-messages"
import { AreaChartDemo } from "@/components/examples/area-chart-demo"
import { BarChartDemo } from "@/components/examples/bar-chart-demo"
import { LineChartDemo } from "@/components/examples/line-chart-demo"
import { PieChartDemo } from "@/components/examples/pie-chart-demo"
import { RadarChartDemo } from "@/components/examples/radar-chart-demo"
import { RadialChartDemo } from "@/components/examples/radial-chart-demo"
import { ScatterChartDemo } from "@/components/examples/scatter-chart-demo"
import { ComposedChartDemo } from "@/components/examples/composed-chart-demo"
import { Switch } from "@/components/ui/switch"
import { useL, useLanguage } from "@/lib/i18n"

const demos = [
  ["line", LineChartDemo],
  ["bar", BarChartDemo],
  ["area", AreaChartDemo],
  ["pie", PieChartDemo],
  ["composed", ComposedChartDemo],
  ["scatter", ScatterChartDemo],
  ["radar", RadarChartDemo],
  ["radial", RadialChartDemo],
] as const

/**
 * The example of every chart with its generated explanation, in the language of the page. The switch shows the
 * text a screen reader announces with the chart: the same sentences, read from the figure's description.
 */
export function ExplainDemo() {
  const l = useL()
  const language = useLanguage()
  const [shown, setShown] = React.useState(true)
  const id = React.useId()

  return (
    <ChartMessagesProvider locale={language === "de" ? "de" : "en"}>
      <div className="not-prose my-6 grid gap-4">
        <label htmlFor={id} className="flex items-center gap-2 text-sm">
          <Switch id={id} checked={shown} onCheckedChange={setShown} />
          {l({ en: "Show “How to read this” under the charts", de: "„So liest man das“ unter den Diagrammen zeigen" })}
        </label>
        <div className="grid gap-6 sm:grid-cols-2">
          {demos.map(([name, Demo]) => (
            <div key={name} className="min-w-0 rounded-lg border p-3">
              <Demo showExplanation={shown} />
            </div>
          ))}
        </div>
      </div>
    </ChartMessagesProvider>
  )
}
