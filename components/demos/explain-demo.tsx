"use client"

import * as React from "react"

import { LocalizedExample } from "@/components/example"
import { Switch } from "@/components/ui/switch"
import { useL } from "@/lib/i18n"

const demos = [
  "line-chart-demo",
  "bar-chart-demo",
  "area-chart-demo",
  "pie-chart-demo",
  "composed-chart-demo",
  "scatter-chart-demo",
  "radar-chart-demo",
  "radial-chart-demo",
] as const

/**
 * The example of every chart with its generated explanation, in the language of the page (German pages show the
 * German labels too, so a German sentence never names an English series). The switch shows the text a
 * screen reader announces with the chart: the same sentences, read from the figure's description.
 */
export function ExplainDemo() {
  const l = useL()
  const [shown, setShown] = React.useState(true)
  const id = React.useId()

  return (
    <div className="not-prose my-6 grid gap-4">
      <label htmlFor={id} className="flex items-center gap-2 text-sm">
        <Switch id={id} checked={shown} onCheckedChange={setShown} />
        {l({ en: "Show “How to read this” under the charts", de: "„So liest man das“ unter den Diagrammen zeigen" })}
      </label>
      <div className="grid gap-6 sm:grid-cols-2">
        {demos.map((name) => (
          <div key={name} className="min-w-0 rounded-lg border p-3">
            <LocalizedExample name={name} showExplanation={shown} />
          </div>
        ))}
      </div>
    </div>
  )
}
