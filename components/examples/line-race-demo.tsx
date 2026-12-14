"use client"

import { LineRaceChart, type LineRaceChartProps } from "@/components/charts/line-race-chart"
import { type ChartConfig } from "@/components/ui/chart"

// made-up teams and results for the example: W win (3 points), D draw (1), L loss (0)
const results = {
  harbour: "WWDWLWWDLWWWDLWWLWDW",
  falcons: "LWWWWDWLWWDWWWLWWWLL",
  rovers: "WDWLWWWWDLWLWDWWLWWW",
  united: "DWLWDWLWWDWWLWDWWLWD",
} as const

const points = { W: 3, D: 1, L: 0 } as const

export const sample = Array.from({ length: 21 }, (_, day) => ({
  matchday: day,
  ...Object.fromEntries(
    Object.entries(results).map(([team, games]) => [
      team,
      [...games.slice(0, day)].reduce((sum, game) => sum + points[game as keyof typeof points], 0),
    ])
  ),
})) as ({ matchday: number } & Record<keyof typeof results, number>)[]

const config = {
  harbour: { label: "Harbour" },
  falcons: { label: "Falcons" },
  rovers: { label: "Rovers" },
  united: { label: "United" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A line race: every line draws along the season, name and points at the head, only the leader in colour. */
export function LineRaceDemo({ data = sample, ...props }: Partial<LineRaceChartProps<Row>>) {
  return (
    <LineRaceChart
      data={data}
      index="matchday"
      config={config}
      title="Rovers took the lead on the last matchday"
      subtitle="Points after each matchday"
      source="Source: made-up teams and results for this example"
      {...props}
    />
  )
}
