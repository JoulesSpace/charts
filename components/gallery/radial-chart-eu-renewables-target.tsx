"use client"

import { RadialChart, type RadialChartProps } from "@/components/charts/radial-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Eurostat, nrg_ind_ren (CC BY 4.0)
export const sample = [
  { country: "spain", share: 27 },
  { country: "eu", share: 26.7 },
  { country: "germany", share: 24.4 },
  { country: "france", share: 23.9 },
  { country: "italy", share: 21.1 },
]

const config = {
  spain: { label: "Spain", color: "var(--chart-2)" },
  eu: { label: "EU", color: "var(--chart-1)" },
  germany: { label: "Germany", color: "var(--chart-3)" },
  france: { label: "France", color: "var(--chart-4)" },
  italy: { label: "Italy", color: "var(--chart-5)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function RadialChartEuRenewablesTarget({ data = sample, ...props }: Partial<RadialChartProps<Row>>) {
  return (
    <RadialChart
      data={data}
      config={config}
      nameKey="country"
      valueKey="share"
      max={42.5}
      centerValue="63%"
      centerLabel="of the EU goal"
      preset="business"
      showLegend
      valueFormatter={(value) => `${value}%`}
      className="mx-auto aspect-square max-h-80 w-full"
      title="The EU is 63% of the way to its 2030 renewables goal"
      subtitle="Renewables in gross final energy use, 2025, against the EU-wide target of 42.5% for 2030"
      note="A full ring is the EU target of 42.5%; national targets differ."
      source="Source: Eurostat, nrg_ind_ren (CC BY 4.0)"
      description="Renewables reached 26.7% of energy use in the EU in 2025, 63% of the 42.5% target; Spain 27.0%, Germany 24.4%, France 23.9%, Italy 21.1%."
      {...props}
    />
  )
}
