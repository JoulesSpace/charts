"use client"

import { LineChart, type LineChartProps } from "@/components/charts/line-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: IRENA, Nemet (2009), Farmer and Lafond (2016) via Our World in Data (CC BY 4.0)
export const sample = [
  { year: "1976", price: 99.6 },
  { year: "1980", price: 36.6 },
  { year: "1985", price: 17.22 },
  { year: "1990", price: 12.09 },
  { year: "1995", price: 8.54 },
  { year: "2000", price: 6.5 },
  { year: "2005", price: 4.75 },
  { year: "2010", price: 2.51 },
  { year: "2015", price: 0.74 },
  { year: "2020", price: 0.32 },
  { year: "2025", price: 0.12 },
]

const config = {
  price: { label: "Module price (US$ per watt)", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function LineChartSolarPrices({ data = sample, ...props }: Partial<LineChartProps<Row>>) {
  return (
    <LineChart
      data={data}
      config={config}
      index="year"
      preset="business"
      showDots
      valueFormatter={(value) => `$${value}`}
      title="Solar modules cost 99.9% less than in 1976"
      subtitle="Price of solar PV modules in US$ per watt, in 2025 dollars"
      source="Source: IRENA, Nemet (2009), Farmer and Lafond (2016) via Our World in Data (CC BY 4.0)"
      description="The price per watt fell from $99.60 in 1976 to $6.50 in 2000, $2.51 in 2010 and $0.12 in 2025."
      {...props}
    />
  )
}
