"use client"

import { LineChart, type LineChartProps } from "@/components/charts/line-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: UN WPP, HMD and others via Our World in Data (CC BY 4.0)
export const sample = [
  { year: "1953", asia: 44.9, latinAmerica: 50.6, africa: 38.7, europe: 64.1, northernAmerica: 68.7, oceania: 62.8 },
  { year: "1963", asia: 50.4, latinAmerica: 56.1, africa: 42.7, europe: 69.4, northernAmerica: 70, oceania: 65.6 },
  { year: "1973", asia: 55.9, latinAmerica: 60.3, africa: 46.1, europe: 70.8, northernAmerica: 71.5, oceania: 68 },
  { year: "1983", asia: 60.9, latinAmerica: 64.6, africa: 49.5, europe: 71.9, northernAmerica: 74.7, oceania: 71.4 },
  { year: "1993", asia: 65.1, latinAmerica: 68.3, africa: 51.8, europe: 72.1, northernAmerica: 75.8, oceania: 73.9 },
  { year: "2003", asia: 68.8, latinAmerica: 71.8, africa: 54.8, europe: 73.7, northernAmerica: 77.4, oceania: 75.7 },
  { year: "2013", asia: 72.4, latinAmerica: 74.4, africa: 60.3, europe: 77.4, northernAmerica: 79.1, oceania: 77.8 },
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
      title="Asia gained the most: 30 more years of life since 1953"
      subtitle="Life expectancy at birth by region, in years, every 10 years; Asia in colour, the other regions in grey"
      source="Source: UN WPP, HMD and others via Our World in Data (CC BY 4.0)"
      description="Life expectancy in Asia rose from 44.9 years in 1953 to 74.6 in 2023, more than in Latin America and Africa (+25), Oceania (+16), Europe (+15) or Northern America (+11)."
      {...props}
    />
  )
}
