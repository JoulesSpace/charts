"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: NASA, Planetary Fact Sheet (public domain)
export const sample = [
  { planet: "Mercury", diameter: 4879 },
  { planet: "Mars", diameter: 6792 },
  { planet: "Venus", diameter: 12104 },
  { planet: "Earth", diameter: 12756 },
  { planet: "Neptune", diameter: 49528 },
  { planet: "Uranus", diameter: 51118 },
  { planet: "Saturn", diameter: 120536 },
  { planet: "Jupiter", diameter: 142984 },
]

const config = {
  diameter: { label: "Diameter (km)", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartPlanetSizes({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="planet"
      preset="marketing"
      valueFormatter={(value) => (value / 1000).toFixed(value < 10000 ? 1 : 0)}
      title="Jupiter is 29 times as wide as Mercury"
      subtitle="Diameter of the planets in thousand km, smallest first"
      source="Source: NASA, Planetary Fact Sheet (public domain)"
      description="Bars rise from Mercury (4,879 km) through Mars, Venus, Earth, Neptune, Uranus and Saturn to Jupiter (142,984 km)."
      {...props}
    />
  )
}
