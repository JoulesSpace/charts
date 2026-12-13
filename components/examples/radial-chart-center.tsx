"use client"

import { RadialChart, type RadialChartProps } from "@/components/charts/radial-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [{ goal: "move", progress: 78 }]

const config = {
  move: { label: "Move", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function RadialChartCenter({ data = sample, ...props }: Partial<RadialChartProps<Row>>) {
  return (
    <RadialChart
      data={data}
      config={config}
      nameKey="goal"
      valueKey="progress"
      max={100}
      centerValue="78%"
      centerLabel="of the goal"
      className="mx-auto aspect-square max-h-72 w-full"
      {...props}
    />
  )
}
