"use client"

import { DumbbellChart, type DumbbellChartProps } from "@/components/charts/dumbbell-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: weekly hours of unpaid care work per person
export const sample = [
  { country: "Country A", women: 31, men: 17 },
  { country: "Country B", women: 28, men: 19 },
  { country: "Country C", women: 26, men: 12 },
  { country: "Country D", women: 24, men: 16 },
  { country: "Country E", women: 22, men: 18 },
  { country: "Country F", women: 20, men: 11 },
]

const config = {
  men: { label: "Men", color: "var(--chart-2)" },
  women: { label: "Women", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function DumbbellChartGroups({ data = sample, ...props }: Partial<DumbbellChartProps<Row>>) {
  return (
    <DumbbellChart
      data={data}
      config={config}
      index="country"
      series={["men", "women"]}
      showLabels
      showGrid={false}
      valueFormatter={(value) => `${value} h`}
      {...props}
    />
  )
}
