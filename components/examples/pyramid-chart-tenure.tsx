"use client"

import { PyramidChart, type PyramidChartProps } from "@/components/charts/pyramid-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: staff by years in the company
export const sample = [
  { tenure: "Under 1 year", office: 14, remote: 22 },
  { tenure: "1-2 years", office: 18, remote: 25 },
  { tenure: "3-5 years", office: 21, remote: 17 },
  { tenure: "6-10 years", office: 16, remote: 8 },
  { tenure: "Over 10 years", office: 12, remote: 3 },
]

const config = {
  office: { label: "Office", color: "var(--chart-1)" },
  remote: { label: "Remote", color: "var(--chart-3)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function PyramidChartTenure({ data = sample, ...props }: Partial<PyramidChartProps<Row>>) {
  return <PyramidChart data={data} config={config} index="tenure" order="top-down" preset="business" {...props} />
}
