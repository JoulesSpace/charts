"use client"

import { DumbbellChart, type DumbbellChartProps } from "@/components/charts/dumbbell-chart"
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
  y1950: { label: "1950", color: "var(--chart-5)" },
  y2023: { label: "2023", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function DumbbellChartLifeExpectancyGains({ data = sample, ...props }: Partial<DumbbellChartProps<Row>>) {
  return (
    <DumbbellChart
      data={data}
      config={config}
      index="region"
      sort="gap"
      arrow
      showLabels
      valueFormatter={(value) => value.toFixed(0)}
      title="Asia gained 33 years of life since 1950, Northern America about 12"
      subtitle="Life expectancy at birth in years, 1950 and 2023, sorted by the gain"
      source="Source: UN WPP, HMD and others via Our World in Data (CC BY 4.0)"
      description="Life expectancy from 1950 to 2023: Asia from 42 to 74.6 years, Latin America from 48.7 to 75.7, Africa from 37.2 to 63.8, world from 46.4 to 73.2, Oceania from 61.6 to 79.1, Europe from 62 to 79.1, Northern America from 68.1 to 79.6."
      {...props}
    />
  )
}
