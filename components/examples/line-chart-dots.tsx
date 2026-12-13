"use client"

import { LineChart, type LineChartProps } from "@/components/charts/line-chart"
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
export function LineChartDots({ data = sample, ...props }: Partial<LineChartProps<Row>>) {
  return (
    <LineChart
      data={data}
      config={config}
      index="month"
      showDots
      showLegend
      {...props}
    />
  )
}
