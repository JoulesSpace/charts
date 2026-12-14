"use client"

import { RadarChart, type RadarChartProps } from "@/components/charts/radar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: NASA, Planetary Fact Sheet (public domain)
export const sample = [
  { measure: "Diameter", venus: 94.9, mars: 53.2, earth: 100 },
  { measure: "Mass", venus: 81.6, mars: 10.8, earth: 100 },
  { measure: "Gravity", venus: 90.8, mars: 37.8, earth: 100 },
  { measure: "Density", venus: 95.1, mars: 71.3, earth: 100 },
  { measure: "Escape velocity", venus: 92.9, mars: 44.6, earth: 100 },
]

const config = {
  venus: { label: "Venus", color: "var(--chart-1)" },
  mars: { label: "Mars", color: "var(--chart-2)" },
  earth: { label: "Earth", color: "var(--chart-3)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function RadarChartEarthTwins({ data = sample, ...props }: Partial<RadarChartProps<Row>>) {
  return (
    <RadarChart
      data={data}
      config={config}
      index="measure"
      preset="research"
      showLegend
      valueFormatter={(value) => `${value}%`}
      title="Venus is almost Earth's twin in size; Mars is half as wide"
      subtitle="Venus and Mars as % of Earth (Earth = 100)"
      source="Source: NASA, Planetary Fact Sheet (public domain)"
      description="Venus reaches 82 to 95 percent of Earth on diameter, mass, gravity, density and escape velocity; Mars 11 to 71 percent."
      {...props}
    />
  )
}
