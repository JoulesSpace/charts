"use client"

import { LineRaceChart, type LineRaceChartProps } from "@/components/charts/line-race-chart"
import { type ChartConfig } from "@/components/ui/chart"
import { sample as table } from "@/components/examples/line-race-demo"
import type { MotionAnnotation } from "@/lib/core/motion/annotations"

// the made-up teams of the first example, with made-up events
export const sample = table

const config = {
  harbour: { label: "Harbour" },
  falcons: { label: "Falcons" },
  rovers: { label: "Rovers" },
  united: { label: "United" },
} satisfies ChartConfig

const notes: MotionAnnotation[] = [
  { label: "Winter break", from: 10, at: 10, to: 20 },
  { label: "New striker", from: 12, to: 16, target: "rovers" },
]

type Row = (typeof sample)[number]

/** An event line on the time axis from matchday 10, and a label at the Rovers' line from matchday 12 to 16. */
export function LineRaceAnnotations({ data = sample, ...props }: Partial<LineRaceChartProps<Row>>) {
  return (
    <LineRaceChart
      data={data}
      index="matchday"
      config={config}
      annotations={notes}
      title="Rovers took the lead after the winter break"
      subtitle="Points after each matchday"
      source="Source: made-up teams, results and events for this example"
      {...props}
    />
  )
}
