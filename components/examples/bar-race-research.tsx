"use client"

import { BarRaceChart, type BarRaceChartProps } from "@/components/charts/bar-race-chart"
import { type ChartConfig } from "@/components/ui/chart"
import { sample as cities } from "@/components/examples/bar-race-demo"

// the made-up cities of the first example
export const sample = cities

const config = {
  northport: { label: "Northport" },
  eastvale: { label: "Eastvale" },
  lakeside: { label: "Lakeside" },
  riverton: { label: "Riverton" },
  hillcrest: { label: "Hillcrest" },
  brookfield: { label: "Brookfield" },
  stonebridge: { label: "Stonebridge" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** The research preset: no motion, the years cut from one to the next, every series in its own colour. */
export function BarRaceResearch({ data = sample, ...props }: Partial<BarRaceChartProps<Row>>) {
  return (
    <BarRaceChart
      data={data}
      index="year"
      config={config}
      preset="research"
      highlight="all"
      top={7}
      title="Population of seven cities, 2000 to 2024"
      source="Source: made-up cities and numbers for this example"
      {...props}
    />
  )
}
