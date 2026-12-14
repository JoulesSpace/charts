"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: NASA, Planetary Fact Sheet (public domain)
export const sample = [
  { planet: "Mercury", temperature: 167 },
  { planet: "Venus", temperature: 464 },
  { planet: "Earth", temperature: 15 },
  { planet: "Mars", temperature: -65 },
  { planet: "Jupiter", temperature: -110 },
  { planet: "Saturn", temperature: -140 },
  { planet: "Uranus", temperature: -195 },
  { planet: "Neptune", temperature: -200 },
]

const config = {
  temperature: { label: "Mean temperature (°C)", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartPlanetTemperatures({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="planet"
      preset="editorial"
      showValueAxis
      valueFormatter={(value) => `${value}°`}
      title="Venus is hotter than Mercury, though almost twice as far from the Sun"
      subtitle="Mean temperature in °C, planets in order from the Sun"
      note="Venus' thick carbon dioxide atmosphere traps the heat."
      source="Source: NASA, Planetary Fact Sheet (public domain)"
      description="Mean temperatures: Mercury 167 °C, Venus 464 °C, Earth 15 °C, Mars -65 °C, Jupiter -110 °C, Saturn -140 °C, Uranus -195 °C, Neptune -200 °C."
      {...props}
    />
  )
}
