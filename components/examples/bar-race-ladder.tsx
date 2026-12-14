"use client"

import { BarRaceChart, type BarRaceChartProps } from "@/components/charts/bar-race-chart"
import { type ChartConfig } from "@/components/ui/chart"

// equatorial diameters in km, NASA Planetary Fact Sheet (public domain)
export const sample = [
  { body: "Jupiter", diameter: 142984 },
  { body: "Earth", diameter: 12756 },
  { body: "Mercury", diameter: 4879 },
  { body: "Saturn", diameter: 120536 },
  { body: "Pluto", diameter: 2376 },
  { body: "Venus", diameter: 12104 },
  { body: "Neptune", diameter: 49528 },
  { body: "Mars", diameter: 6792 },
  { body: "Moon", diameter: 3475 },
  { body: "Uranus", diameter: 51118 },
]

const config = {
  diameter: { label: "Diameter in km" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A size ladder: smallest first, the biggest last, all on one scale from zero. */
export function BarRaceLadder({ data = sample, ...props }: Partial<BarRaceChartProps<Row>>) {
  return (
    <BarRaceChart
      data={data}
      index="body"
      config={config}
      mode="ladder"
      title="Pluto to Jupiter, smallest first"
      subtitle="Diameter at the equator, in km"
      source="Source: NASA Planetary Fact Sheet"
      {...props}
    />
  )
}
