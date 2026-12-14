"use client"

import { DumbbellChart, type DumbbellChartProps } from "@/components/charts/dumbbell-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: lowest and highest daily temperature in one week, in °C
export const sample = [
  { day: "Mon", low: 4, high: 11 },
  { day: "Tue", low: 6, high: 14 },
  { day: "Wed", low: -1, high: 7 },
  { day: "Thu", low: -3, high: 5 },
  { day: "Fri", low: 2, high: 9 },
]

const config = {
  low: { label: "Low", color: "var(--chart-1)" },
  high: { label: "High", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function DumbbellChartRange({ data = sample, ...props }: Partial<DumbbellChartProps<Row>>) {
  return <DumbbellChart data={data} config={config} index="day" dotSize={5} valueFormatter={(value) => `${value}°`} preset="dashboard" {...props} />
}
