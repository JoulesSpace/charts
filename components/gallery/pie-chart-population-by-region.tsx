"use client"

import { PieChart, type PieChartProps } from "@/components/charts/pie-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: UN WPP 2024 via Our World in Data (CC BY 4.0)
export const sample = [
  { region: "asia", people: 4778 },
  { region: "africa", people: 1481 },
  { region: "europe", people: 746 },
  { region: "latinAmerica", people: 659 },
  { region: "northernAmerica", people: 383 },
  { region: "oceania", people: 46 },
]

const config = {
  asia: { label: "Asia", color: "var(--chart-1)" },
  africa: { label: "Africa", color: "var(--chart-2)" },
  europe: { label: "Europe", color: "var(--chart-3)" },
  latinAmerica: { label: "Latin America", color: "var(--chart-4)" },
  northernAmerica: { label: "N. America", color: "var(--chart-5)" },
  oceania: { label: "Oceania", color: "var(--muted-foreground)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function PieChartPopulationByRegion({ data = sample, ...props }: Partial<PieChartProps<Row>>) {
  return (
    <PieChart
      data={data}
      config={config}
      nameKey="region"
      valueKey="people"
      preset="editorial"
      showLegend
      valueFormatter={(value) => `${value.toLocaleString("en")} million`}
      className="mx-auto aspect-square max-h-80 w-full"
      title="Almost 6 in 10 people live in Asia"
      subtitle="World population by region, 2023, in millions"
      source="Source: UN WPP 2024 via Our World in Data (CC BY 4.0)"
      description="Of 8.1 billion people, 4,778 million live in Asia, 1,481 million in Africa, 746 million in Europe, 659 million in Latin America, 383 million in Northern America and 46 million in Oceania."
      {...props}
    />
  )
}
