"use client"

import { SlopeChart, type SlopeChartProps } from "@/components/charts/slope-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: UN WPP, HMD and others via Our World in Data (CC BY 4.0); life expectancy at birth in years
export const sample = [
  { region: "Africa", y1950: 37.2, y2023: 63.8 },
  { region: "Asia", y1950: 42, y2023: 74.6 },
  { region: "Latin America", y1950: 48.7, y2023: 75.7 },
  { region: "Oceania", y1950: 61.6, y2023: 79.1 },
  { region: "Europe", y1950: 62, y2023: 79.1 },
  { region: "Northern America", y1950: 68.1, y2023: 79.6 },
]

const config = {
  y1950: { label: "1950" },
  y2023: { label: "2023" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A benchmark line, the item that moved most labelled by itself, and one item leading the explanation. */
export function SlopeChartAnnotations({ data = sample, ...props }: Partial<SlopeChartProps<Row>>) {
  return (
    <SlopeChart
      data={data}
      config={config}
      index="region"
      title="Asia gained more years than any other region"
      highlight="Asia"
      insights
      annotations={[{ type: "line", value: 70, label: "70 years" }]}
      valueFormatter={(value) => value.toFixed(0)}
      source="Source: UN WPP, HMD and others via Our World in Data (CC BY 4.0)"
      showExplanation
      {...props}
    />
  )
}
