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

/**
 * A race for a tall 9:16 frame: `fit="fill"` makes the rows take the whole height and the names and values grow
 * with them; `insets` keeps room below the bars free for a text over the video.
 */
export function BarRacePortrait({ data = sample, ...props }: Partial<BarRaceChartProps<Row>>) {
  return (
    <div className="mx-auto w-full max-w-xs">
      <BarRaceChart
        data={data}
        index="year"
        config={config}
        top={5}
        fit="fill"
        insets={{ top: 8, bottom: 56 }}
        className="aspect-[9/16]"
        title="Riverton is now the largest city"
        source="Source: made-up cities and numbers for this example"
        {...props}
      />
    </div>
  )
}
