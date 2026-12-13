"use client"

import { RadialChart, type RadialChartProps } from "@/components/charts/radial-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { browser: "chrome", visitors: 275 },
  { browser: "safari", visitors: 200 },
  { browser: "firefox", visitors: 187 },
  { browser: "edge", visitors: 173 },
  { browser: "other", visitors: 90 },
]

const config = {
  chrome: { label: "Chrome", color: "var(--chart-1)" },
  safari: { label: "Safari", color: "var(--chart-2)" },
  firefox: { label: "Firefox", color: "var(--chart-3)" },
  edge: { label: "Edge", color: "var(--chart-4)" },
  other: { label: "Other", color: "var(--chart-5)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function RadialChartLabels({ data = sample, ...props }: Partial<RadialChartProps<Row>>) {
  return (
    <RadialChart
      data={data}
      config={config}
      nameKey="browser"
      valueKey="visitors"
      showLabels
      className="mx-auto aspect-square max-h-72 w-full"
      {...props}
    />
  )
}
