"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: NASA GISS, GISTEMP v4 (public domain)
export const sample = [
  { decade: "1880-89", anomaly: -0.21 },
  { decade: "1890-99", anomaly: -0.24 },
  { decade: "1900-09", anomaly: -0.31 },
  { decade: "1910-19", anomaly: -0.33 },
  { decade: "1920-29", anomaly: -0.24 },
  { decade: "1930-39", anomaly: -0.12 },
  { decade: "1940-49", anomaly: 0.04 },
  { decade: "1950-59", anomaly: -0.05 },
  { decade: "1960-69", anomaly: -0.03 },
  { decade: "1970-79", anomaly: 0.03 },
  { decade: "1980-89", anomaly: 0.25 },
  { decade: "1990-99", anomaly: 0.39 },
  { decade: "2000-09", anomaly: 0.59 },
  { decade: "2010-19", anomaly: 0.81 },
  { decade: "2020-25", anomaly: 1.07 },
]

const config = {
  anomaly: { label: "Difference to 1951-1980 (°C)", color: "var(--chart-5)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartWarmingByDecade({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="decade"
      preset="editorial"
      showValueAxis
      valueFormatter={(value) => `${value > 0 ? "+" : ""}${value}°`}
      indexFormatter={(value) => value.slice(0, 4)}
      title="Each decade since the 1970s was warmer than the one before"
      subtitle="Global surface temperature by decade, against the 1951-1980 average, in °C"
      note="The last decade so far: 2020 to 2025."
      source="Source: NASA GISS, GISTEMP v4 (public domain)"
      description="Decades stay between -0.33 and +0.04 °C until the 1970s, then rise to +0.25, +0.39, +0.59, +0.81 and +1.07 °C in the 2020s."
      {...props}
    />
  )
}
