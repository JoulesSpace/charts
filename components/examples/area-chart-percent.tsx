"use client"

import { AreaChart, type AreaChartProps } from "@/components/charts/area-chart"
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

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function AreaChartPercent({ data = sample, ...props }: Partial<AreaChartProps<Row>>) {
  return (
    <AreaChart
      data={data}
      config={config}
      index="month"
      stack="percent"
      showValueAxis
      showLegend
      {...props}
    />
  )
}
