"use client"

import { DivergingChart, type DivergingChartProps } from "@/components/charts/diverging-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Eurostat, nrg_ind_ren (CC BY 4.0); share of renewables in 2025 minus the EU share of 26.7 %, in points
export const sample = [
  { country: "Sweden", gap: 40.7 },
  { country: "Finland", gap: 27.5 },
  { country: "Latvia", gap: 21.5 },
  { country: "Denmark", gap: 20.8 },
  { country: "Austria", gap: 17.3 },
  { country: "Estonia", gap: 13.9 },
  { country: "Lithuania", gap: 13.6 },
  { country: "Portugal", gap: 10.1 },
  { country: "Croatia", gap: 1.2 },
  { country: "Spain", gap: 0.3 },
  { country: "Cyprus", gap: -4.7 },
  { country: "Italy", gap: -5.6 },
  { country: "Luxembourg", gap: -6.1 },
  { country: "Hungary", gap: -7.5 },
  { country: "Malta", gap: -7.9 },
  { country: "Czechia", gap: -7.9 },
  { country: "Poland", gap: -8 },
  { country: "Ireland", gap: -9.4 },
  { country: "Slovakia", gap: -9.8 },
  { country: "Belgium", gap: -11.8 },
]

const config = {
  gap: { label: "Points above or below the EU", color: "var(--chart-3)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function DivergingChartEuRenewablesGap({ data = sample, ...props }: Partial<DivergingChartProps<Row>>) {
  return (
    <DivergingChart
      data={data}
      config={config}
      index="country"
      negativeColor="var(--chart-2)"
      valueFormatter={(value) => `${value > 0 ? "+" : ""}${value}`}
      className="aspect-[4/5] sm:aspect-video"
      title="The Nordics and Baltics run far ahead of the EU on renewables"
      subtitle="Share of renewables in final energy use, 2025: points above or below the EU's 26.7 %, ten highest and ten lowest"
      source="Source: Eurostat, nrg_ind_ren (CC BY 4.0)"
      note="Calculated as each country's share minus the EU share."
      description="Renewables share minus the EU's 26.7% in 2025: Sweden plus 40.7 points, Finland plus 27.5, Latvia plus 21.5, Denmark plus 20.8, down to Spain plus 0.3; below the EU are Cyprus minus 4.7 down to Belgium minus 11.8."
      {...props}
    />
  )
}
