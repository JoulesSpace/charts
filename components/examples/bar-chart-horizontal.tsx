"use client"

import { BarChart } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { browser: "chrome", visitors: 275 },
  { browser: "safari", visitors: 200 },
  { browser: "firefox", visitors: 187 },
  { browser: "edge", visitors: 173 },
  { browser: "other", visitors: 90 },
]

const config = {
  visitors: { label: "Visitors", color: "var(--chart-1)" },
} satisfies ChartConfig

export function BarChartHorizontal({ data = sample }: { data?: typeof sample }) {
  return (
    <BarChart
      data={data}
      config={config}
      index="browser"
      orientation="horizontal"
      showLabels
      showGrid={false}
    />
  )
}
