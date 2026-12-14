"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: NASA, Planetary Fact Sheet (public domain)
export const sample = [
  { planet: "Saturn", moons: 274 },
  { planet: "Jupiter", moons: 95 },
  { planet: "Uranus", moons: 28 },
  { planet: "Neptune", moons: 16 },
  { planet: "Mars", moons: 2 },
  { planet: "Earth", moons: 1 },
  { planet: "Venus", moons: 0 },
  { planet: "Mercury", moons: 0 },
]

const config = {
  moons: { label: "Known moons", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartPlanetMoons({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="planet"
      orientation="horizontal"
      className="aspect-[4/3] w-full"
      preset="editorial"
      showLabels
      title="Saturn has more moons than all the other planets together"
      subtitle="Known moons per planet, as of November 2026"
      note="Counts grow as telescopes find more small moons."
      source="Source: NASA, Planetary Fact Sheet (public domain)"
      description="Saturn 274, Jupiter 95, Uranus 28, Neptune 16, Mars 2, Earth 1, Venus and Mercury none."
      {...props}
    />
  )
}
