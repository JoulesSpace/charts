"use client"

import { PictogramChart, type PictogramChartProps } from "@/components/charts/pictogram-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data
export const sample = [
  { role: "Engineers", answers: 120 },
  { role: "Designers", answers: 70 },
  { role: "Managers", answers: 45 },
  { role: "Support", answers: 25 },
]

const config = {
  Engineers: { label: "Engineers", color: "var(--chart-1)" },
  Designers: { label: "Designers", color: "var(--chart-2)" },
  Managers: { label: "Managers", color: "var(--chart-3)" },
  Support: { label: "Support", color: "var(--chart-4)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function PictogramChartDemo({ data = sample, ...props }: Partial<PictogramChartProps<Row>>) {
  return <PictogramChart data={data} config={config} nameKey="role" valueKey="answers" unit={10} unitLabel="10 answers" {...props} />
}
