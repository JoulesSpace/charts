"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: NASA, Planetary Fact Sheet (public domain)
export const sample = [
  { planet: "Jupiter", scale: 165 },
  { planet: "Neptune", scale: 78.6 },
  { planet: "Earth", scale: 70 },
  { planet: "Saturn", scale: 64.3 },
  { planet: "Venus", scale: 63.6 },
  { planet: "Uranus", scale: 62.1 },
  { planet: "Mercury", scale: 26.4 },
  { planet: "Mars", scale: 26.4 },
]

const config = {
  scale: { label: "On the scale (kg)", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartWeightOnPlanets({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="planet"
      orientation="horizontal"
      className="aspect-[4/3] w-full"
      preset="marketing"
      tone="playful"
      valueFormatter={(value) => `${value} kg`}
      title="On Jupiter, 70 kg would show as 165 kg"
      subtitle="What a bathroom scale shows for a 70 kg person on each planet"
      note="70 kg times the planet's gravity divided by Earth's. Gas giants have no surface: their gravity is taken at the cloud tops."
      source="Source: NASA, Planetary Fact Sheet (public domain)"
      description="A 70 kg person would read 165 kg on Jupiter, 78.6 on Neptune, 70 on Earth, about 62 to 64 on Saturn, Venus and Uranus, and 26.4 on Mercury and Mars."
      {...props}
    />
  )
}
