"use client"

import { PictogramChart, type PictogramChartProps } from "@/components/charts/pictogram-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: how 100 commuters get to work
export const sample = [
  { mode: "car", commuters: 45 },
  { mode: "transit", commuters: 25 },
  { mode: "bike", commuters: 18 },
  { mode: "foot", commuters: 12 },
]

const config = {
  car: { label: "Car", color: "var(--chart-2)" },
  transit: { label: "Bus and train", color: "var(--chart-1)" },
  bike: { label: "Bike", color: "var(--chart-3)" },
  foot: { label: "On foot", color: "var(--chart-4)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function PictogramChartStack({ data = sample, ...props }: Partial<PictogramChartProps<Row>>) {
  return (
    <PictogramChart
      data={data}
      config={config}
      nameKey="mode"
      valueKey="commuters"
      layout="stack"
      unitLabel="1 commuter"
      className="mx-auto max-w-sm"
      {...props}
    />
  )
}
