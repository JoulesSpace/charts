"use client"

import { ComposedChart } from "@/components/charts/composed-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { month: "Jan", desktop: 186, mobile: 80, goal: 300 },
  { month: "Feb", desktop: 305, mobile: 200, goal: 320 },
  { month: "Mar", desktop: 237, mobile: 120, goal: 340 },
  { month: "Apr", desktop: 73, mobile: 190, goal: 360 },
  { month: "May", desktop: 209, mobile: 130, goal: 380 },
  { month: "Jun", desktop: 214, mobile: 140, goal: 400 },
]

const config = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", color: "var(--chart-2)" },
  goal: { label: "Goal", color: "var(--chart-4)" },
} satisfies ChartConfig

export function ComposedChartStacked({ data = sample }: { data?: typeof sample }) {
  return (
    <ComposedChart
      data={data}
      config={config}
      index="month"
      series={[
        { key: "desktop", type: "bar", stack: "visitors" },
        { key: "mobile", type: "bar", stack: "visitors" },
        { key: "goal", type: "line" },
      ]}
      curve="step"
      showLegend
    />
  )
}
