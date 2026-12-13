"use client"

import { ComposedChart, type ComposedChartProps } from "@/components/charts/composed-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { quarter: "Q1", revenue: 42000, costs: 31000, margin: 26 },
  { quarter: "Q2", revenue: 51000, costs: 34000, margin: 33 },
  { quarter: "Q3", revenue: 47000, costs: 33000, margin: 30 },
  { quarter: "Q4", revenue: 63000, costs: 38000, margin: 40 },
]

const config = {
  revenue: { label: "Revenue", color: "var(--chart-1)" },
  costs: { label: "Costs", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function ComposedChartDemo({ data = sample, ...props }: Partial<ComposedChartProps<Row>>) {
  return (
    <ComposedChart
      data={data}
      config={config}
      index="quarter"
      series={[
        { key: "revenue", type: "bar" },
        { key: "costs", type: "line" },
      ]}
      valueFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
      showLegend
      {...props}
    />
  )
}
