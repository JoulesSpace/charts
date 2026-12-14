"use client"

import { PieChart, type PieChartProps } from "@/components/charts/pie-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Ember and Energy Institute via Our World in Data (CC BY 4.0)
export const sample = [
  { source: "wind", share: 27.2 },
  { source: "coal", share: 20.6 },
  { source: "solar", share: 17.9 },
  { source: "gas", share: 16.5 },
  { source: "bioenergy", share: 10.1 },
  { source: "other", share: 7.7 },
]

const config = {
  wind: { label: "Wind", color: "var(--chart-1)" },
  coal: { label: "Coal", color: "var(--chart-5)" },
  solar: { label: "Solar", color: "var(--chart-2)" },
  gas: { label: "Gas", color: "var(--chart-4)" },
  bioenergy: { label: "Bioenergy", color: "var(--chart-3)" },
  other: { label: "Hydro, oil, other", color: "var(--muted-foreground)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function PieChartGermanyPower2025({ data = sample, ...props }: Partial<PieChartProps<Row>>) {
  return (
    <PieChart
      data={data}
      config={config}
      nameKey="source"
      valueKey="share"
      donut
      centerLabel="2025"
      preset="marketing"
      valueFormatter={(value) => `${value}%`}
      className="mx-auto aspect-square max-h-80 w-full"
      title="Wind and solar made 45% of Germany's electricity in 2025"
      subtitle="Share of electricity generation by source, in %"
      source="Source: Ember and Energy Institute via Our World in Data (CC BY 4.0)"
      description="Wind 27.2%, coal 20.6%, solar 17.9%, gas 16.5%, bioenergy 10.1%, hydro, oil and other 7.7%."
      {...props}
    />
  )
}
