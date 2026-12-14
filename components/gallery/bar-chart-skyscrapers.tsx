"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Wikipedia (facts; text CC BY-SA 4.0)
export const sample = [
  { building: "Willis Tower", height: 442 },
  { building: "Empire State Building", height: 443 },
  { building: "Petronas Towers", height: 452 },
  { building: "Taipei 101", height: 508 },
  { building: "One World Trade Center", height: 541 },
  { building: "Shanghai Tower", height: 632 },
  { building: "Merdeka 118", height: 679 },
  { building: "Burj Khalifa", height: 828 },
]

const config = {
  height: { label: "Height (m)", color: "var(--chart-3)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartSkyscrapers({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="building"
      preset="marketing"
      title="The Burj Khalifa is almost twice as tall as the Empire State Building"
      subtitle="Height to the architectural top in m, smallest first"
      source="Source: Wikipedia (facts; text CC BY-SA 4.0)"
      description="Eight towers from the Willis Tower (442 m) and the Empire State Building (443 m) up to Merdeka 118 (679 m) and the Burj Khalifa (828 m)."
      {...props}
    />
  )
}
