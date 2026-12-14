"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: UN DESA, World Population Prospects (CC BY 3.0 IGO)
export const sample = [
  { milestone: "2 bn (1927)", years: 123 },
  { milestone: "3 bn (1960)", years: 33 },
  { milestone: "4 bn (1974)", years: 14 },
  { milestone: "5 bn (1987)", years: 13 },
  { milestone: "6 bn (1999)", years: 12 },
  { milestone: "7 bn (2011)", years: 12 },
  { milestone: "8 bn (2022)", years: 11 },
]

const config = {
  years: { label: "Years for one more billion", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartBillionMilestones({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="milestone"
      preset="editorial"
      showLabels
      title="The 2nd billion people took 123 years, the 8th only 11"
      subtitle="Years it took the world population to grow by one more billion"
      note="1 billion was reached around 1804."
      source="Source: UN DESA, World Population Prospects (CC BY 3.0 IGO)"
      description="From 1 to 2 billion took 123 years (1804 to 1927), then 33, 14, 13, 12, 12 and 11 years to reach 8 billion in 2022."
      {...props}
    />
  )
}
