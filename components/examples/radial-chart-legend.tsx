"use client"

import { RadialChart, type RadialChartProps } from "@/components/charts/radial-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { goal: "stand", progress: 92 },
  { goal: "exercise", progress: 64 },
  { goal: "move", progress: 78 },
]

const config = {
  move: { label: "Move", color: "var(--chart-1)" },
  exercise: { label: "Exercise", color: "var(--chart-2)" },
  stand: { label: "Stand", color: "var(--chart-3)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function RadialChartLegend({ data = sample, ...props }: Partial<RadialChartProps<Row>>) {
  return (
    <RadialChart
      data={data}
      config={config}
      nameKey="goal"
      valueKey="progress"
      max={100}
      showTrack={false}
      showLegend
      className="mx-auto aspect-square max-h-72 w-full"
      {...props}
    />
  )
}
