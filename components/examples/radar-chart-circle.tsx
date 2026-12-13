"use client"

import { RadarChart, type RadarChartProps } from "@/components/charts/radar-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { skill: "Speed", anna: 82 },
  { skill: "Quality", anna: 70 },
  { skill: "Design", anna: 91 },
  { skill: "Testing", anna: 58 },
  { skill: "Docs", anna: 66 },
  { skill: "Support", anna: 77 },
]

const config = {
  anna: { label: "Anna", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function RadarChartCircle({ data = sample, ...props }: Partial<RadarChartProps<Row>>) {
  return (
    <RadarChart
      data={data}
      config={config}
      index="skill"
      grid="circle"
      showDots
      className="mx-auto aspect-square max-h-72 w-full"
      {...props}
    />
  )
}
