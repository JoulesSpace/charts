"use client"

import { RadialChart } from "@/components/charts/radial-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [{ goal: "move", progress: 78 }]

const config = {
  move: { label: "Move", color: "var(--chart-1)" },
} satisfies ChartConfig

export function RadialChartCenter({ data = sample }: { data?: typeof sample }) {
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
    />
  )
}
