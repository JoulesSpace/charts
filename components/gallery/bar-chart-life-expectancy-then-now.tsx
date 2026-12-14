"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: UN WPP, HMD and others via Our World in Data (CC BY 4.0)
export const sample = [
  { region: "Africa", y1950: 37.2, y2023: 63.8 },
  { region: "Asia", y1950: 42, y2023: 74.6 },
  { region: "Latin America", y1950: 48.7, y2023: 75.7 },
  { region: "World", y1950: 46.4, y2023: 73.2 },
  { region: "Oceania", y1950: 61.6, y2023: 79.1 },
  { region: "Europe", y1950: 62, y2023: 79.1 },
  { region: "Northern America", y1950: 68.1, y2023: 79.6 },
]

const config = {
  y1950: { label: "1950", color: "var(--chart-2)" },
  y2023: { label: "2023", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartLifeExpectancyThenNow({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="region"
      preset="business"
      showLegend
      title="People live 27 years longer than in 1950"
      subtitle="Life expectancy at birth in years, 1950 and 2023"
      source="Source: UN WPP, HMD and others via Our World in Data (CC BY 4.0)"
      description="World life expectancy rose from 46.4 years in 1950 to 73.2 in 2023; Africa from 37.2 to 63.8, Asia from 42.0 to 74.6, Europe from 62.0 to 79.1."
      {...props}
    />
  )
}
