"use client"

import { LineRaceChart, type LineRaceChartProps } from "@/components/charts/line-race-chart"
import { type ChartConfig } from "@/components/ui/chart"
import { sample as season } from "@/components/examples/line-race-demo"

// the made-up season of the first example
export const sample = season

const config = {
  harbour: { label: "Harbour" },
  falcons: { label: "Falcons" },
  rovers: { label: "Rovers" },
  united: { label: "United" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Stepped and straight: the lines stop at every matchday, run straight to the next, and the axis grows. */
export function LineRaceStepped({ data = sample, ...props }: Partial<LineRaceChartProps<Row>>) {
  return (
    <LineRaceChart
      data={data}
      index="matchday"
      config={config}
      hold={0.4}
      easing="ease"
      curve="linear"
      yDomain="grow"
      title="Rovers took the lead on the last matchday"
      subtitle="Points after each matchday, one matchday at a time"
      source="Source: made-up teams and results for this example"
      {...props}
    />
  )
}
