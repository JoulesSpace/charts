"use client"

import { LineChart, type LineChartProps } from "@/components/charts/line-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { sample: "A", yield: 42, error: 4 },
  { sample: "B", yield: 58, error: 6 },
  { sample: "C", yield: 51, error: [8, 3] },
  { sample: "D", yield: 67, error: 5 },
  { sample: "E", yield: 73, error: [4, 9] },
]

const config = {
  yield: { label: "Yield", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function LineChartErrorBars({ data = sample, ...props }: Partial<LineChartProps<Row>>) {
  return (
    <LineChart
      data={data}
      config={config}
      index="sample"
      curve="linear"
      errors={{ yield: "error" }}
      showDots
      showValueAxis
      {...props}
    />
  )
}
