"use client"

import * as React from "react"

import type { ChartZoomDomain } from "@/components/charts/chart-zoom"
import { LocalizedExample } from "@/components/example"
import { sample } from "@/components/examples/line-chart-zoom"
import { Button } from "@/components/ui/button"
import { useL } from "@/lib/i18n"

const ranges = [
  { weeks: 13, label: { en: "3 months", de: "3 Monate" } },
  { weeks: 26, label: { en: "6 months", de: "6 Monate" } },
  { weeks: 52, label: { en: "1 year", de: "1 Jahr" } },
  { weeks: 0, label: { en: "All", de: "Alles" } },
] as const

const lastWeeks = (weeks: number): ChartZoomDomain | null =>
  weeks ? [sample[sample.length - weeks].week, sample[sample.length - 1].week] : null

/**
 * A controlled zoom: the buttons set `domain`, the brush and the wheel report back through `onDomainChange`, and
 * the text below follows both. The same two props connect a zoom to a URL, a data request or a second chart.
 */
export function ChartZoomDemo() {
  const l = useL()
  const [domain, setDomain] = React.useState<ChartZoomDomain | null>(lastWeeks(26))

  return (
    <div className="not-prose my-6 grid gap-3 rounded-lg border p-4">
      <div role="group" aria-label={l({ en: "Time range", de: "Zeitraum" })} className="flex flex-wrap gap-2">
        {ranges.map(({ weeks, label }) => {
          const target = lastWeeks(weeks)
          const active = target === null ? domain === null : domain?.[0] === target[0] && domain?.[1] === target[1]
          return (
            <Button key={weeks} size="sm" variant={active ? "default" : "outline"} aria-pressed={active} onClick={() => setDomain(target)}>
              {l(label)}
            </Button>
          )
        })}
      </div>
      <LocalizedExample name="line-chart-zoom" domain={domain} onDomainChange={setDomain} />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {domain
          ? l({ en: `domain: ["${domain[0]}", "${domain[1]}"]`, de: `domain: ["${domain[0]}", "${domain[1]}"]` })
          : l({ en: "domain: null (every week)", de: "domain: null (alle Wochen)" })}
      </p>
    </div>
  )
}
