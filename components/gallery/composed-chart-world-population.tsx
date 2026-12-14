"use client"

import { ComposedChart, type ComposedChartProps } from "@/components/charts/composed-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: HYDE, Gapminder, UN WPP via Our World in Data (CC BY 4.0)
export const sample = [
  { year: "1953", population: 2.63, growthRate: 1.9 },
  { year: "1963", population: 3.19, growthRate: 2.28 },
  { year: "1973", population: 3.92, growthRate: 1.94 },
  { year: "1983", population: 4.7, growthRate: 1.78 },
  { year: "1993", population: 5.59, growthRate: 1.52 },
  { year: "2003", population: 6.42, growthRate: 1.29 },
  { year: "2013", population: 7.29, growthRate: 1.23 },
  { year: "2023", population: 8.09, growthRate: 0.87 },
]

const config = {
  population: { label: "Population (billions)", color: "var(--chart-1)" },
  growthRate: { label: "Growth per year (%)", color: "var(--chart-4)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function ComposedChartWorldPopulation({ data = sample, ...props }: Partial<ComposedChartProps<Row>>) {
  return (
    <ComposedChart
      data={data}
      config={config}
      index="year"
      series={[
        { key: "population", type: "bar" },
        { key: "growthRate", type: "line", axis: "right" },
      ]}
      preset="editorial"
      showLegend
      valueFormatter={(value) => `${value} bn`}
      rightValueFormatter={(value) => `${value}%`}
      title="More people than ever, but growth has more than halved since its 1963 peak"
      subtitle="World population in billions (bars) and its growth per year in % (line), every 10 years"
      note="Growth peaked at 2.3% a year in 1963."
      source="Source: HYDE, Gapminder, UN WPP via Our World in Data (CC BY 4.0)"
      description="The population grew from 2.6 billion in 1953 to 8.1 billion in 2023, while yearly growth fell from 2.28% in 1963 to 0.87% in 2023."
      {...props}
    />
  )
}
