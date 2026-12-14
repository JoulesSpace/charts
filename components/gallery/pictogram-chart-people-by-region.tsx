"use client"

import { PictogramChart, type PictogramChartProps } from "@/components/charts/pictogram-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: UN WPP 2024 via Our World in Data (CC BY 4.0), people in millions, 2023
export const sample = [
  { region: "Asia", people: 4778 },
  { region: "Africa", people: 1481 },
  { region: "Europe", people: 746 },
  { region: "Latin America", people: 659 },
  { region: "Northern America", people: 383 },
  { region: "Oceania", people: 46 },
]

const config = {
  Asia: { label: "Asia", color: "var(--chart-1)" },
  Africa: { label: "Africa", color: "var(--chart-2)" },
  Europe: { label: "Europe", color: "var(--chart-3)" },
  "Latin America": { label: "Latin America", color: "var(--chart-4)" },
  "Northern America": { label: "Northern America", color: "var(--chart-5)" },
  Oceania: { label: "Oceania", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function PictogramChartPeopleByRegion({ data = sample, ...props }: Partial<PictogramChartProps<Row>>) {
  return (
    <PictogramChart
      data={data}
      config={config}
      nameKey="region"
      valueKey="people"
      unit={100}
      unitLabel="100 million people"
      valueFormatter={(value) => (value >= 1000 ? `${(value / 1000).toFixed(1)} bn` : `${Math.round(value)} M`)}
      title="Almost six in ten people live in Asia"
      subtitle="Population by region, 2023; one figure is 100 million people"
      source="Source: UN WPP 2024 via Our World in Data (CC BY 4.0)"
      description="World population by region in 2023: Asia 4.78 billion, Africa 1.48 billion, Europe 746 million, Latin America 659 million, Northern America 383 million, Oceania 46 million."
      {...props}
    />
  )
}
