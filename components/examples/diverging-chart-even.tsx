"use client"

import { DivergingChart, type DivergingChartProps } from "@/components/charts/diverging-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: a four-level scale without a middle, as shares in %
export const sample = [
  { topic: "Workload", poor: 18, fair: 32, good: 38, excellent: 12 },
  { topic: "Team spirit", poor: 6, fair: 19, good: 47, excellent: 28 },
  { topic: "Pay", poor: 22, fair: 41, good: 30, excellent: 7 },
]

const config = {
  poor: { label: "Poor", color: "var(--chart-2)" },
  fair: { label: "Fair", color: "color-mix(in oklab, var(--chart-2) 45%, var(--background))" },
  good: { label: "Good", color: "color-mix(in oklab, var(--chart-1) 55%, var(--background))" },
  excellent: { label: "Excellent", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function DivergingChartEven({ data = sample, ...props }: Partial<DivergingChartProps<Row>>) {
  return <DivergingChart data={data} config={config} index="topic" showLabels preset="editorial" {...props} />
}
