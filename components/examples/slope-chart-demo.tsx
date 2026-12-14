"use client"

import { SlopeChart, type SlopeChartProps } from "@/components/charts/slope-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: revenue per store, in thousand euros
export const sample = [
  { store: "Berlin", y2025: 42, y2026: 51 },
  { store: "Hamburg", y2025: 38, y2026: 35 },
  { store: "Munich", y2025: 30, y2026: 44 },
  { store: "Cologne", y2025: 25, y2026: 27 },
  { store: "Leipzig", y2025: 19, y2026: 14 },
]

const config = {
  y2025: { label: "2025" },
  y2026: { label: "2026" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function SlopeChartDemo({ data = sample, ...props }: Partial<SlopeChartProps<Row>>) {
  return <SlopeChart data={data} config={config} index="store" {...props} />
}
