"use client"

import { PyramidChart, type PyramidChartProps } from "@/components/charts/pyramid-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: a young town, in hundreds; the left side is given as negative numbers, which is fine
export const sample = [
  { age: "0-14", girls: -120, boys: 126 },
  { age: "15-29", girls: -104, boys: 108 },
  { age: "30-44", girls: -81, boys: 82 },
  { age: "45-59", girls: -55, boys: 52 },
  { age: "60-74", girls: -30, boys: 25 },
  { age: "75+", girls: -11, boys: 7 },
]

const config = {
  girls: { label: "Women and girls", color: "var(--chart-3)" },
  boys: { label: "Men and boys", color: "var(--chart-4)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function PyramidChartPercent({ data = sample, ...props }: Partial<PyramidChartProps<Row>>) {
  return <PyramidChart data={data} config={config} index="age" percent showLabels {...props} />
}
