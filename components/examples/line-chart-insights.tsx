"use client"

import { LineChart, type LineChartProps } from "@/components/charts/line-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { month: "Jan", desktop: 520, mobile: 310 },
  { month: "Feb", desktop: 498, mobile: 342 },
  { month: "Mar", desktop: 505, mobile: 388 },
  { month: "Apr", desktop: 470, mobile: 451 },
  { month: "May", desktop: 462, mobile: 507 },
  { month: "Jun", desktop: 455, mobile: 548 },
  { month: "Jul", desktop: 431, mobile: 612 },
  { month: "Aug", desktop: 440, mobile: 590 },
]

const config = {
  desktop: { label: "Desktop", color: "var(--chart-2)" },
  mobile: { label: "Mobile", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Automatic callouts (peak, biggest step, crossing) and one series highlighted, the other in grey. */
export function LineChartInsights({ data = sample, ...props }: Partial<LineChartProps<Row>>) {
  return (
    <LineChart
      data={data}
      config={config}
      index="month"
      title="Mobile overtook desktop in May"
      subtitle="Visits per month in thousands, made-up numbers"
      highlight="mobile"
      insights
      showLegend
      showExplanation
      {...props}
    />
  )
}
