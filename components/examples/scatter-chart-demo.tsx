"use client"

import { ScatterChart, type ScatterChartProps } from "@/components/charts/scatter-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { height: 161, weight: 54, age: 24 },
  { height: 168, weight: 61, age: 31 },
  { height: 172, weight: 66, age: 45 },
  { height: 177, weight: 72, age: 28 },
  { height: 183, weight: 80, age: 52 },
  { height: 158, weight: 60, age: 36 },
  { height: 165, weight: 70, age: 22 },
  { height: 171, weight: 77, age: 41 },
  { height: 179, weight: 85, age: 33 },
  { height: 186, weight: 93, age: 58 },
]

const config = {
  height: { label: "Height (cm)" },
  weight: { label: "Weight (kg)", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function ScatterChartDemo({ data = sample, ...props }: Partial<ScatterChartProps<Row>>) {
  return (
    <ScatterChart data={data} config={config} x="height" y="weight" {...props} />
  )
}
