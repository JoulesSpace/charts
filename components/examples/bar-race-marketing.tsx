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

/** The marketing preset: bars overshoot a little and settle, marks start one after another. */
export function BarRaceMarketing({ data = sample, ...props }: Partial<BarRaceChartProps<Row>>) {
  return (
    <BarRaceChart
      data={data}
      index="year"
      config={config}
      preset="marketing"
      top={5}
      title="Riverton is now the biggest city"
      source="Source: made-up cities and numbers for this example"
      {...props}
    />
  )
}
