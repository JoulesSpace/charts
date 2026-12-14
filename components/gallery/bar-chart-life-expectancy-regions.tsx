"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: UN WPP, HMD and others via Our World in Data (CC BY 4.0)
export const sample = [
  { region: "Northern America", years: 79.6 },
  { region: "Oceania", years: 79.1 },
  { region: "Europe", years: 79.1 },
  { region: "Latin America", years: 75.7 },
  { region: "Asia", years: 74.6 },
  { region: "Africa", years: 63.8 },
]

const config = {
  years: { label: "Life expectancy (years)", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartLifeExpectancyRegions({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="region"
      orientation="horizontal"
      className="aspect-[4/3] w-full"
      preset="editorial"
      showLabels
      title="A child born in Africa can expect 16 fewer years than one in Northern America"
      subtitle="Life expectancy at birth by region, 2023, in years"
      source="Source: UN WPP, HMD and others via Our World in Data (CC BY 4.0)"
      description="Northern America 79.6 years, Oceania and Europe 79.1, Latin America 75.7, Asia 74.6, Africa 63.8."
      {...props}
    />
  )
}
