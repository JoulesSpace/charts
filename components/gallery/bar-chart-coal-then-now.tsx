"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Ember and Energy Institute via Our World in Data (CC BY 4.0)
export const sample = [
  { country: "Poland", y2000: 94.9, y2025: 50.4 },
  { country: "Germany", y2000: 52.1, y2025: 20.6 },
  { country: "World", y2000: 38, y2025: 33 },
  { country: "France", y2000: 5.1, y2025: 0.3 },
  { country: "Norway", y2000: 0, y2025: 0 },
]

const config = {
  y2000: { label: "2000", color: "var(--chart-5)" },
  y2025: { label: "2025", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartCoalThenNow({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="country"
      preset="business"
      showLegend
      valueFormatter={(value) => `${value}%`}
      title="Poland and Germany cut their coal power; the world barely moved"
      subtitle="Share of electricity from coal, in %, 2000 and 2025"
      source="Source: Ember and Energy Institute via Our World in Data (CC BY 4.0)"
      description="Coal share of electricity: Poland 94.9% in 2000 and 50.4% in 2025, Germany 52.1% and 20.6%, world 38.0% and 33.0%, France 5.1% and 0.3%, Norway none."
      {...props}
    />
  )
}
