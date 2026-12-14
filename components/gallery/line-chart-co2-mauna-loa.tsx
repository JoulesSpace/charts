"use client"

import { LineChart, type LineChartProps } from "@/components/charts/line-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: NOAA Global Monitoring Laboratory (US government data, free to use with credit)
export const sample = [
  { year: "1960", co2: 316.91 },
  { year: "1965", co2: 320.04 },
  { year: "1970", co2: 325.68 },
  { year: "1975", co2: 331.13 },
  { year: "1980", co2: 338.76 },
  { year: "1985", co2: 346.35 },
  { year: "1990", co2: 354.45 },
  { year: "1995", co2: 360.97 },
  { year: "2000", co2: 369.71 },
  { year: "2005", co2: 379.98 },
  { year: "2010", co2: 390.1 },
  { year: "2015", co2: 401.01 },
  { year: "2020", co2: 414.21 },
  { year: "2025", co2: 427.35 },
]

const config = {
  co2: { label: "CO₂ (ppm)", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function LineChartCo2MaunaLoa({ data = sample, ...props }: Partial<LineChartProps<Row>>) {
  return (
    <LineChart
      data={data}
      config={config}
      index="year"
      preset="research"
      showValueAxis
      title="CO₂ in the air rose by more than a third since 1960"
      subtitle="Annual mean CO₂ at Mauna Loa, Hawaii, in parts per million, every 5 years"
      source="Source: NOAA Global Monitoring Laboratory (US government data, free to use with credit)"
      description="Carbon dioxide rose steadily from 316.9 ppm in 1960 to 427.4 ppm in 2025."
      {...props}
    />
  )
}
