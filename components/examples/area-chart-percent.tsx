"use client"

import { AreaChart } from "@/components/charts/area-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
  { month: "Mar", desktop: 237, mobile: 120 },
  { month: "Apr", desktop: 73, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "Jun", desktop: 214, mobile: 140 },
]

const config = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", color: "var(--chart-2)" },
} satisfies ChartConfig

export function AreaChartPercent({ data = sample }: { data?: typeof sample }) {
  return (
    <AreaChart
      data={data}
      config={config}
      index="month"
      stack="percent"
      showValueAxis
      showLegend
    />
  )
}
