"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: NASA, Planetary Fact Sheet (public domain)
export const sample = [
  { planet: "Jupiter", share: 71.18 },
  { planet: "Saturn", share: 21.3 },
  { planet: "Neptune", share: 3.83 },
  { planet: "Uranus", share: 3.26 },
  { planet: "Earth", share: 0.22 },
  { planet: "Venus", share: 0.18 },
  { planet: "Mars", share: 0.02 },
  { planet: "Mercury", share: 0.01 },
]

const config = {
  share: { label: "Share of all planet mass (%)", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartPlanetMass({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="planet"
      orientation="horizontal"
      className="aspect-[4/3] w-full"
      preset="editorial"
      showLabels
      valueFormatter={(value) => `${value}%`}
      title="Jupiter holds 71% of all the mass of the planets"
      subtitle="Share of the total mass of the eight planets, in %"
      source="Source: NASA, Planetary Fact Sheet (public domain)"
      description="Jupiter 71.18%, Saturn 21.30%, Neptune 3.83%, Uranus 3.26%; Earth, Venus, Mars and Mercury together hold less than half a percent."
      {...props}
    />
  )
}
