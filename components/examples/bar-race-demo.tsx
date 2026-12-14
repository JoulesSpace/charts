"use client"

import { BarRaceChart, type BarRaceChartProps } from "@/components/charts/bar-race-chart"
import { type ChartConfig } from "@/components/ui/chart"

// made-up cities and numbers for the example: population in thousands, 2000 to 2024
const growth = {
  northport: [820, 1.01],
  eastvale: [640, 1.028],
  lakeside: [900, 0.995],
  riverton: [300, 1.065],
  hillcrest: [520, 1.02],
  brookfield: [450, 1.035],
  stonebridge: [250, 1.05],
} as const

export const sample = Array.from({ length: 25 }, (_, year) => ({
  year: 2000 + year,
  ...Object.fromEntries(Object.entries(growth).map(([city, [start, rate]]) => [city, Math.round(start * rate ** year)])),
})) as ({ year: number } & Record<keyof typeof growth, number>)[]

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

/** A ranked bar race over 25 years: one scale from zero, only the leader in colour, values counting along. */
export function BarRaceDemo({ data = sample, ...props }: Partial<BarRaceChartProps<Row>>) {
  return (
    <BarRaceChart
      data={data}
      index="year"
      config={config}
      title="Riverton grew from smallest to largest in 25 years"
      subtitle="Population in thousands"
      source="Source: made-up cities and numbers for this example"
      {...props}
    />
  )
}
