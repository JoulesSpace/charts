"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { quarter: "Q1", plan: 120, actual: 112, last: 98 },
  { quarter: "Q2", plan: 130, actual: 141, last: 105 },
  { quarter: "Q3", plan: 140, actual: 152, last: 117 },
  { quarter: "Q4", plan: 150, actual: 149, last: 126 },
]

const config = {
  plan: { label: "Plan", color: "var(--chart-2)" },
  actual: { label: "Actual", color: "var(--chart-1)" },
  last: { label: "Last year", color: "var(--chart-3)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** One series in colour, the rest in grey: the eye goes to "Actual" first. */
export function BarChartHighlight({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="quarter"
      title="Actual beat the plan in two quarters"
      subtitle="Revenue in thousand euros, made-up numbers"
      highlight="actual"
      showLegend
      showExplanation
      {...props}
    />
  )
}
