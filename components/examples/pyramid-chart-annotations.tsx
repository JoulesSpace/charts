"use client"

import { PyramidChart, type PyramidChartProps } from "@/components/charts/pyramid-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: residents of a town by age, in hundreds
export const sample = [
  { age: "0-9", women: 41, men: 43 },
  { age: "10-19", women: 44, men: 47 },
  { age: "20-29", women: 52, men: 55 },
  { age: "30-39", women: 58, men: 60 },
  { age: "40-49", women: 55, men: 56 },
  { age: "50-59", women: 63, men: 62 },
  { age: "60-69", women: 57, men: 52 },
  { age: "70-79", women: 39, men: 31 },
  { age: "80+", women: 24, men: 13 },
]

const config = {
  women: { label: "Women", color: "var(--chart-1)" },
  men: { label: "Men", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A band over the working ages and a callout on the oldest women; the men in grey. */
export function PyramidChartAnnotations({ data = sample, ...props }: Partial<PyramidChartProps<Row>>) {
  return (
    <PyramidChart
      data={data}
      config={config}
      index="age"
      title="Among the over-80s, women outnumber men almost two to one"
      highlight="women"
      annotations={[
        { type: "range", from: "20-29", to: "60-69", label: "Working age" },
        { type: "point", x: "80+", series: "women", label: "2,400 women" },
      ]}
      {...props}
    />
  )
}
