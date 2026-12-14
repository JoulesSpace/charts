"use client"

import { ScatterChart, type ScatterChartProps } from "@/components/charts/scatter-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: NOAA GML (CO₂), NASA GISS GISTEMP v4 (temperature); public domain
export const sample = [
  { year: "1960", co2: 316.91, temperature: -0.02 },
  { year: "1965", co2: 320.04, temperature: -0.11 },
  { year: "1970", co2: 325.68, temperature: 0.03 },
  { year: "1975", co2: 331.13, temperature: -0.01 },
  { year: "1980", co2: 338.76, temperature: 0.26 },
  { year: "1985", co2: 346.35, temperature: 0.12 },
  { year: "1990", co2: 354.45, temperature: 0.45 },
  { year: "1995", co2: 360.97, temperature: 0.45 },
  { year: "2000", co2: 369.71, temperature: 0.39 },
  { year: "2005", co2: 379.98, temperature: 0.68 },
  { year: "2010", co2: 390.1, temperature: 0.73 },
  { year: "2015", co2: 401.01, temperature: 0.9 },
  { year: "2020", co2: 414.21, temperature: 1.01 },
  { year: "2025", co2: 427.35, temperature: 1.19 },
]

const config = {
  co2: { label: "CO₂ at Mauna Loa (ppm)" },
  temperature: { label: "Difference to 1951-1980 (°C)", color: "var(--chart-5)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function ScatterChartCo2AndTemperature({ data = sample, ...props }: Partial<ScatterChartProps<Row>>) {
  return (
    <ScatterChart
      data={data}
      config={config}
      x="co2"
      y="temperature"
      preset="research"
      yFormatter={(value) => `${value > 0 ? "+" : ""}${value} °C`}
      title="Years with more CO₂ in the air were warmer"
      subtitle="CO₂ in ppm against the global temperature difference to 1951-1980, every 5 years from 1960 to 2025"
      source="Source: NOAA GML (CO₂), NASA GISS GISTEMP v4 (temperature); public domain"
      description="Fourteen points from 1960 (317 ppm, -0.02 °C) to 2025 (427 ppm, +1.19 °C) rise together from lower left to upper right."
      {...props}
    />
  )
}
