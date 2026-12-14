"use client"

import { LineChart, type LineChartProps } from "@/components/charts/line-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: UN WPP, HMD and others via Our World in Data (CC BY 4.0)
export const sample = [
  { year: "1950", asia: 42, latinAmerica: 48.7, africa: 37.2, europe: 62, northernAmerica: 68.1, oceania: 61.6 },
  { year: "1960", asia: 41.8, latinAmerica: 54.7, africa: 41.4, europe: 68.7, northernAmerica: 69.9, oceania: 65 },
  { year: "1970", asia: 54, latinAmerica: 58.5, africa: 45, europe: 70.3, northernAmerica: 70.9, oceania: 66.6 },
  { year: "1980", asia: 59.5, latinAmerica: 63.3, africa: 49.4, europe: 71.3, northernAmerica: 73.8, oceania: 70.4 },
  { year: "1990", asia: 64, latinAmerica: 67.4, africa: 51.7, europe: 73.1, northernAmerica: 75.6, oceania: 73.1 },
  { year: "2000", asia: 67.6, latinAmerica: 70.8, africa: 53.7, europe: 73.4, northernAmerica: 77, oceania: 75.2 },
  { year: "2010", asia: 71.4, latinAmerica: 73.2, africa: 58.8, europe: 76.2, northernAmerica: 78.9, oceania: 77.2 },
  { year: "2020", asia: 73.6, latinAmerica: 73.3, africa: 62.3, europe: 77.7, northernAmerica: 77.5, oceania: 78.8 },
  { year: "2023", asia: 74.6, latinAmerica: 75.7, africa: 63.8, europe: 79.1, northernAmerica: 79.6, oceania: 79.1 },
]

const config = {
  asia: { label: "Asia", color: "var(--chart-1)" },
  latinAmerica: { label: "Latin America", color: "var(--chart-2)" },
  africa: { label: "Africa", color: "var(--chart-3)" },
  europe: { label: "Europe", color: "var(--chart-4)" },
  northernAmerica: { label: "Northern America", color: "var(--chart-5)" },
  oceania: { label: "Oceania", color: "var(--muted-foreground)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function LineChartLifeExpectancy({ data = sample, ...props }: Partial<LineChartProps<Row>>) {
  return (
    <LineChart
      data={data}
      config={config}
      index="year"
      preset="editorial"
      showValueAxis
      showLegend={false}
      title="Asia gained the most: 33 more years of life since 1950"
      subtitle="Life expectancy at birth by region, in years; Asia in colour, the other regions in grey"
      source="Source: UN WPP, HMD and others via Our World in Data (CC BY 4.0)"
      description="Life expectancy in Asia rose from 42 years in 1950 to 74.6 in 2023, more than in Latin America (+27), Africa (+27), Europe and Oceania (+17) or Northern America (+12)."
      {...props}
    />
  )
}
