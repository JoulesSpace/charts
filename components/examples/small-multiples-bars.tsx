"use client"

import { BarChart } from "@/components/charts/bar-chart"
import { SmallMultiples, type SmallMultiplesProps } from "@/components/charts/small-multiples"
import { type ChartConfig } from "@/components/ui/chart"

// a long table: made-up tickets per weekday for four support teams of very different size
const days = [{ day: "Mon" }, { day: "Tue" }, { day: "Wed" }, { day: "Thu" }, { day: "Fri" }]
const teams = [
  { team: "Payments", size: 420 },
  { team: "Accounts", size: 160 },
  { team: "Mobile", size: 60 },
  { team: "Partners", size: 18 },
]
export const sample = teams.flatMap(({ team, size }, t) =>
  days.map(({ day }, d) => ({ team, day, tickets: Math.round(size * (1.25 - d * 0.12 + 0.08 * Math.sin(d * 2 + t))) }))
)

const config = {
  tickets: { label: "Tickets", color: "var(--chart-4)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Independent scales: each team's week has the same shape, whatever its size. Drawn with `children`. */
export function SmallMultiplesBars({ data = sample, ...props }: Partial<SmallMultiplesProps<Row>>) {
  return (
    <SmallMultiples
      data={data}
      facet="team"
      index="day"
      config={config}
      scales="independent"
      title="Every team gets most tickets on Monday"
      subtitle="Tickets per weekday, each panel on its own scale"
      maxColumns={4}
      minPanelWidth={160}
      panelHeight={140}
      {...props}
    >
      {(panel) => <BarChart {...panel} />}
    </SmallMultiples>
  )
}
