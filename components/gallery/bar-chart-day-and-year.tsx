"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: NASA, Planetary Fact Sheet (public domain)
export const sample = [
  { planet: "Mercury", day: 175.9, year: 88 },
  { planet: "Venus", day: 116.8, year: 224.7 },
  { planet: "Earth", day: 1, year: 365.2 },
  { planet: "Mars", day: 1, year: 687 },
]

const config = {
  day: { label: "One day (sunrise to sunrise)", color: "var(--chart-1)" },
  year: { label: "One year (one orbit)", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartDayAndYear({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="planet"
      preset="marketing"
      tone="playful"
      showLegend
      valueFormatter={(value) => `${value} d`}
      title="On Mercury, one day lasts two years"
      subtitle="Length of a solar day and of a year, in Earth days"
      note="Mars: one day is 24.7 hours, so it rounds to 1.0 Earth days."
      source="Source: NASA, Planetary Fact Sheet (public domain)"
      description="Mercury: a day of 175.9 Earth days and a year of 88.0. Venus: 116.8 and 224.7. Earth: 1 and 365.2. Mars: 1.0 and 687.0."
      {...props}
    />
  )
}
