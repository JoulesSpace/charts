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

/** Stepped: every year holds for 0.6 s, then the bars ease to the next year and swap places on the way. */
export function BarRaceStepped({ data = sample, ...props }: Partial<BarRaceChartProps<Row>>) {
  return (
    <BarRaceChart
      data={data}
      index="year"
      config={config}
      hold={0.6}
      easing="ease"
      rankTransition={1}
      title="Riverton grew from smallest to largest in 25 years"
      subtitle="Population in thousands, one year at a time"
      source="Source: made-up cities and numbers for this example"
      {...props}
    />
  )
}
