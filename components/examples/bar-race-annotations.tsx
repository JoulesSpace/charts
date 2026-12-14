"use client"

import { BarRaceChart, type BarRaceChartProps } from "@/components/charts/bar-race-chart"
import { type ChartConfig } from "@/components/ui/chart"
import { sample as cities } from "@/components/examples/bar-race-demo"
import type { MotionAnnotation } from "@/lib/core/motion/annotations"

// the made-up cities of the first example, with made-up events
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

const notes: MotionAnnotation[] = [
  { label: "The new rail line opens", from: 2006, to: 2010, target: "riverton" },
  { label: "Riverton becomes the regional capital", from: 2014, to: 2018 },
  { label: "Largest city", from: 2021, to: 2024, target: "riverton" },
]

type Row = (typeof sample)[number]

/** Timed notes: a label next to Riverton's bar from 2006 to 2010, a note in the corner from 2014 to 2018. */
export function BarRaceAnnotations({ data = sample, ...props }: Partial<BarRaceChartProps<Row>>) {
  return (
    <BarRaceChart
      data={data}
      index="year"
      config={config}
      annotations={notes}
      title="Riverton grew after its rail line opened"
      subtitle="Population in thousands"
      source="Source: made-up cities, numbers and events for this example"
      {...props}
    />
  )
}
