"use client"

import { ScatterChart, type ScatterChartProps } from "@/components/charts/scatter-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Maddison Project Database 2023, UN WPP and others via Our World in Data (CC BY 4.0)
export const sample = [
  { country: "India", region: "Asia", income: 7766, lifeExpectancy: 71.7, population: 1425.4 },
  { country: "China", region: "Asia", income: 19238, lifeExpectancy: 78.2, population: 1425.2 },
  { country: "United States", region: "North America", income: 58487, lifeExpectancy: 78, population: 341.5 },
  { country: "Indonesia", region: "Asia", income: 12802, lifeExpectancy: 70.9, population: 278.8 },
  { country: "Pakistan", region: "Asia", income: 5532, lifeExpectancy: 67.4, population: 243.7 },
  { country: "Nigeria", region: "Africa", income: 5070, lifeExpectancy: 54.1, population: 223.2 },
  { country: "Brazil", region: "South America", income: 14640, lifeExpectancy: 74.9, population: 210.3 },
  { country: "Bangladesh", region: "Asia", income: 4926, lifeExpectancy: 74.3, population: 169.4 },
  { country: "Russia", region: "Europe", income: 25437, lifeExpectancy: 72.5, population: 145.6 },
  { country: "Mexico", region: "North America", income: 16235, lifeExpectancy: 74, population: 128.6 },
  { country: "Ethiopia", region: "Africa", income: 2289, lifeExpectancy: 66.9, population: 125.4 },
  { country: "Japan", region: "Asia", income: 38269, lifeExpectancy: 84.1, population: 125 },
  { country: "Philippines", region: "Asia", income: 8371, lifeExpectancy: 69.5, population: 114 },
  { country: "Egypt", region: "Africa", income: 13205, lifeExpectancy: 71, population: 112.6 },
  { country: "DR Congo", region: "Africa", income: 844, lifeExpectancy: 61, population: 102.4 },
  { country: "Vietnam", region: "Asia", income: 8050, lifeExpectancy: 74.5, population: 99.7 },
  { country: "Iran", region: "Asia", income: 18473, lifeExpectancy: 76.8, population: 89.5 },
  { country: "Turkey", region: "Asia", income: 27362, lifeExpectancy: 77.6, population: 87.1 },
  { country: "Germany", region: "Europe", income: 46648, lifeExpectancy: 80.6, population: 84.1 },
  { country: "Thailand", region: "Asia", income: 16421, lifeExpectancy: 75.3, population: 71.7 },
  { country: "United Kingdom", region: "Europe", income: 38407, lifeExpectancy: 81.1, population: 68.2 },
  { country: "France", region: "Europe", income: 39066, lifeExpectancy: 82.5, population: 66.3 },
  { country: "Tanzania", region: "Africa", income: 3057, lifeExpectancy: 66.9, population: 64.7 },
  { country: "South Africa", region: "Africa", income: 11416, lifeExpectancy: 65.5, population: 62.4 },
  { country: "Italy", region: "Europe", income: 36224, lifeExpectancy: 82.1, population: 59.6 },
  { country: "Kenya", region: "Africa", income: 3404, lifeExpectancy: 63.5, population: 54.3 },
  { country: "Myanmar", region: "Asia", income: 5177, lifeExpectancy: 66.5, population: 53.8 },
  { country: "South Korea", region: "Asia", income: 41321, lifeExpectancy: 82.7, population: 51.8 },
  { country: "Colombia", region: "South America", income: 14469, lifeExpectancy: 76.5, population: 51.7 },
  { country: "Spain", region: "Europe", income: 34123, lifeExpectancy: 82.4, population: 47.8 },
]

const config = {
  income: { label: "GDP per person (int. $, 2011 prices)" },
  lifeExpectancy: { label: "Life expectancy (years)" },
  population: { label: "Population (millions)" },
  Asia: { label: "Asia", color: "var(--chart-1)" },
  Africa: { label: "Africa", color: "var(--chart-2)" },
  Europe: { label: "Europe", color: "var(--chart-3)" },
  "North America": { label: "North America", color: "var(--chart-4)" },
  "South America": { label: "South America", color: "var(--chart-5)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function ScatterChartWealthAndHealth({ data = sample, ...props }: Partial<ScatterChartProps<Row>>) {
  return (
    <ScatterChart
      data={data}
      config={config}
      x="income"
      y="lifeExpectancy"
      size="population"
      group="region"
      preset="research"
      showLegend
      xFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
      title="Richer countries live longer, up to about $30k a person"
      subtitle="The 30 most populous countries in 2022: GDP per person against life expectancy; bubble size is population"
      source="Source: Maddison Project Database 2023, UN WPP and others via Our World in Data (CC BY 4.0)"
      description="Life expectancy climbs steeply from DR Congo ($844, 61 years) to around $20,000 a person and flattens above: Japan ($38,269) reaches 84 years, the United States ($58,487) 78."
      {...props}
    />
  )
}
