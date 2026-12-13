"use client"

import { RadarChart, type RadarChartProps } from "@/components/charts/radar-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { skill: "Speed", anna: 82, ben: 64 },
  { skill: "Quality", anna: 70, ben: 88 },
  { skill: "Design", anna: 91, ben: 55 },
  { skill: "Testing", anna: 58, ben: 79 },
  { skill: "Docs", anna: 66, ben: 72 },
  { skill: "Support", anna: 77, ben: 61 },
]

const config = {
  anna: { label: "Anna", color: "var(--chart-1)" },
  ben: { label: "Ben", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function RadarChartLines({ data = sample, ...props }: Partial<RadarChartProps<Row>>) {
  return (
    <RadarChart
      data={data}
      config={config}
      index="skill"
      filled={false}
      showLegend
      className="mx-auto aspect-square max-h-72 w-full"
      {...props}
    />
  )
}
