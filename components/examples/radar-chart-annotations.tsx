"use client"

import { RadarChart, type RadarChartProps } from "@/components/charts/radar-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { skill: "Speed", ours: 8, theirs: 6 },
  { skill: "Price", ours: 5, theirs: 8 },
  { skill: "Support", ours: 9, theirs: 5 },
  { skill: "Design", ours: 7, theirs: 7 },
  { skill: "Features", ours: 6, theirs: 9 },
]

const config = {
  ours: { label: "Our app", color: "var(--chart-1)" },
  theirs: { label: "Competitor", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A callout on one point of a profile, the other series in grey. */
export function RadarChartAnnotations({ data = sample, ...props }: Partial<RadarChartProps<Row>>) {
  return (
    <RadarChart
      data={data}
      config={config}
      index="skill"
      title="Support is where we win"
      subtitle="Ratings from 1 to 10 in a user survey, made-up numbers"
      highlight="ours"
      annotations={[{ type: "point", x: "Support", series: "ours", label: "Best rated" }]}
      showLegend
      showExplanation
      {...props}
    />
  )
}
