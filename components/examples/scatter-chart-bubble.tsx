"use client"

import { ScatterChart, type ScatterChartProps } from "@/components/charts/scatter-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { height: 161, weight: 54, age: 24, team: "red" },
  { height: 168, weight: 61, age: 31, team: "red" },
  { height: 172, weight: 66, age: 45, team: "red" },
  { height: 177, weight: 72, age: 28, team: "red" },
  { height: 183, weight: 80, age: 52, team: "red" },
  { height: 158, weight: 60, age: 36, team: "blue" },
  { height: 165, weight: 70, age: 22, team: "blue" },
  { height: 171, weight: 77, age: 41, team: "blue" },
  { height: 179, weight: 85, age: 33, team: "blue" },
  { height: 186, weight: 93, age: 58, team: "blue" },
]

const config = {
  height: { label: "Height (cm)" },
  weight: { label: "Weight (kg)" },
  age: { label: "Age" },
  red: { label: "Team Red", color: "var(--chart-1)" },
  blue: { label: "Team Blue", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function ScatterChartBubble({ data = sample, ...props }: Partial<ScatterChartProps<Row>>) {
  return (
    <ScatterChart
      data={data}
      config={config}
      x="height"
      y="weight"
      size="age"
      group="team"
      showLegend
      {...props}
    />
  )
}
