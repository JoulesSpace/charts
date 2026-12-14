"use client"

import { SlopeChart, type SlopeChartProps } from "@/components/charts/slope-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Ember and Energy Institute via Our World in Data (CC BY 4.0)
export const sample = [
  { country: "Poland", y2000: 94.9, y2025: 50.4 },
  { country: "Germany", y2000: 52.1, y2025: 20.6 },
  { country: "World", y2000: 38, y2025: 33 },
  { country: "France", y2000: 5.1, y2025: 0.3 },
]

const config = {
  y2000: { label: "2000" },
  y2025: { label: "2025" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function SlopeChartCoalPower({ data = sample, ...props }: Partial<SlopeChartProps<Row>>) {
  return (
    <SlopeChart
      data={data}
      config={config}
      index="country"
      highlight={["Poland", "Germany"]}
      valueFormatter={(value) => `${value}%`}
      title="Poland and Germany cut their coal power by half or more; the world barely moved"
      subtitle="Share of electricity from coal, in %, 2000 and 2025"
      source="Source: Ember and Energy Institute via Our World in Data (CC BY 4.0)"
      description="Coal share of electricity from 2000 to 2025: Poland from 94.9% to 50.4%, Germany from 52.1% to 20.6%, world from 38% to 33%, France from 5.1% to 0.3%."
      {...props}
    />
  )
}
