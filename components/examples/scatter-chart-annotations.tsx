"use client"

import { ScatterChart, type ScatterChartProps } from "@/components/charts/scatter-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { hours: 1, score: 52 },
  { hours: 2, score: 58 },
  { hours: 2.5, score: 55 },
  { hours: 3, score: 64 },
  { hours: 3.5, score: 61 },
  { hours: 4, score: 70 },
  { hours: 4.5, score: 68 },
  { hours: 5, score: 75 },
  { hours: 6, score: 79 },
  { hours: 6.5, score: 74 },
  { hours: 7, score: 86 },
  { hours: 8, score: 91 },
]

const config = {
  hours: { label: "Hours studied" },
  score: { label: "Score", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A pass mark as a value line, an event on the x axis and the best result labelled by itself. */
export function ScatterChartAnnotations({ data = sample, ...props }: Partial<ScatterChartProps<Row>>) {
  return (
    <ScatterChart
      data={data}
      config={config}
      x="hours"
      y="score"
      title="More practice, better scores"
      subtitle="Exam score against hours of practice, 12 made-up students"
      annotations={[
        { type: "line", value: 60, label: "Pass mark" },
        { type: "point", x: 2.5, y: 55, label: "Ill on exam day" },
      ]}
      insights={["max"]}
      showExplanation
      {...props}
    />
  )
}
