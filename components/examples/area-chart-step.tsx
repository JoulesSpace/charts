"use client"

import { AreaChart, type AreaChartProps } from "@/components/charts/area-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { month: "Jan", desktop: 186 },
  { month: "Feb", desktop: 305 },
  { month: "Mar", desktop: 237 },
  { month: "Apr", desktop: 73 },
  { month: "May", desktop: 209 },
  { month: "Jun", desktop: 214 },
]

const config = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function AreaChartStep({ data = sample, ...props }: Partial<AreaChartProps<Row>>) {
  return (
    <AreaChart
      data={data}
      config={config}
      index="month"
      curve="step"
      showDots
      {...props}
    />
  )
}
