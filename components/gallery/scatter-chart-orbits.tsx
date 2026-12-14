"use client"

import { ScatterChart, type ScatterChartProps } from "@/components/charts/scatter-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: NASA, Planetary Fact Sheet (public domain)
export const sample = [
  { planet: "Mercury", distance: 57.9, period: 0.24 },
  { planet: "Venus", distance: 108.2, period: 0.62 },
  { planet: "Earth", distance: 149.6, period: 1 },
  { planet: "Mars", distance: 228, period: 1.88 },
  { planet: "Jupiter", distance: 778.5, period: 11.86 },
  { planet: "Saturn", distance: 1432, period: 29.42 },
  { planet: "Uranus", distance: 2867, period: 83.75 },
  { planet: "Neptune", distance: 4515, period: 163.72 },
]

const config = {
  distance: { label: "Distance from the Sun (million km)" },
  period: { label: "Orbital period (years)", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function ScatterChartOrbits({ data = sample, ...props }: Partial<ScatterChartProps<Row>>) {
  return (
    <ScatterChart
      data={data}
      config={config}
      x="distance"
      y="period"
      preset="research"
      xFormatter={(value) => value.toLocaleString("en")}
      title="The farther out, the slower: Neptune needs 164 years for one orbit"
      subtitle="Mean distance from the Sun (million km) against the time for one orbit (Earth years)"
      note="Kepler's third law: the square of the orbital period grows with the cube of the distance."
      source="Source: NASA, Planetary Fact Sheet (public domain)"
      description="Eight points curve upwards from Mercury (58 million km, 0.24 years) to Neptune (4,515 million km, 164 years)."
      {...props}
    />
  )
}
