"use client"

import { ComposedChart, type ComposedChartProps } from "@/components/charts/composed-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: HYDE, Gapminder, UN WPP via Our World in Data (CC BY 4.0)
export const sample = [
  { year: "1950", population: 2.49, growthRate: 1.74 },
  { year: "1960", population: 3.02, growthRate: 1.58 },
  { year: "1970", population: 3.69, growthRate: 2.06 },
  { year: "1980", population: 4.45, growthRate: 1.8 },
  { year: "1990", population: 5.33, growthRate: 1.76 },
  { year: "2000", population: 6.17, growthRate: 1.35 },
  { year: "2010", population: 7.02, growthRate: 1.27 },
  { year: "2020", population: 7.89, growthRate: 0.9 },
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
      subtitle="World population in billions (bars) and its growth per year in % (line)"
      note="Growth peaked at 2.3% a year in 1963."
      source="Source: HYDE, Gapminder, UN WPP via Our World in Data (CC BY 4.0)"
      description="The population grew from 2.5 billion in 1950 to 8.1 billion in 2023, while yearly growth fell from about 2% in 1970 to 0.87% in 2023."
      {...props}
    />
  )
}
