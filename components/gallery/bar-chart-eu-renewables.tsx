"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Eurostat, nrg_ind_ren (CC BY 4.0)
export const sample = [
  { country: "Sweden", share: 67.4 },
  { country: "Finland", share: 54.2 },
  { country: "Latvia", share: 48.2 },
  { country: "Denmark", share: 47.5 },
  { country: "Austria", share: 44 },
  { country: "Estonia", share: 40.6 },
  { country: "Lithuania", share: 40.3 },
  { country: "Portugal", share: 36.8 },
  { country: "Croatia", share: 27.9 },
  { country: "Spain", share: 27 },
  { country: "EU", share: 26.7 },
  { country: "Romania", share: 26.6 },
  { country: "Slovenia", share: 25.5 },
  { country: "Germany", share: 24.4 },
  { country: "France", share: 23.9 },
  { country: "Greece", share: 23.7 },
  { country: "Bulgaria", share: 23.3 },
  { country: "Netherlands", share: 22.9 },
  { country: "Cyprus", share: 22 },
  { country: "Italy", share: 21.1 },
  { country: "Luxembourg", share: 20.6 },
  { country: "Hungary", share: 19.2 },
  { country: "Malta", share: 18.8 },
  { country: "Czechia", share: 18.8 },
  { country: "Poland", share: 18.7 },
  { country: "Ireland", share: 17.3 },
  { country: "Slovakia", share: 16.9 },
  { country: "Belgium", share: 14.9 },
]

const config = {
  share: { label: "Renewables (%)", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartEuRenewables({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="country"
      orientation="horizontal"
      preset="research"
      valueFormatter={(value) => `${value}%`}
      className="aspect-[3/4] w-full"
      title="Sweden gets two thirds of its energy from renewables, Belgium less than a sixth"
      subtitle="Share of renewables in gross final energy use, EU countries, 2025, in %"
      source="Source: Eurostat, nrg_ind_ren (CC BY 4.0)"
      description="Sweden 67.4%, Finland 54.2% and Latvia 48.2% lead; the EU average is 26.7%; Ireland 17.3%, Slovakia 16.9% and Belgium 14.9% come last."
      {...props}
    />
  )
}
