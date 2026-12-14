"use client"

import { PieChart, type PieChartProps } from "@/components/charts/pie-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: USGS Water Science School, after Gleick (1996) (public domain)
export const sample = [
  { store: "ice", share: 68.7 },
  { store: "groundwater", share: 30.1 },
  { store: "surface", share: 1.2 },
]

const config = {
  ice: { label: "Glaciers and ice caps", color: "var(--chart-1)" },
  groundwater: { label: "Groundwater", color: "var(--chart-2)" },
  surface: { label: "Lakes, rivers and other", color: "var(--chart-3)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function PieChartFreshWater({ data = sample, ...props }: Partial<PieChartProps<Row>>) {
  return (
    <PieChart
      data={data}
      config={config}
      nameKey="store"
      valueKey="share"
      donut
      centerLabel="Fresh water"
      preset="marketing"
      valueFormatter={(value) => `${value}%`}
      className="mx-auto aspect-square max-h-80 w-full"
      title="Over two thirds of Earth's fresh water is frozen"
      subtitle="Where Earth's fresh water is, in %"
      source="Source: USGS Water Science School, after Gleick (1996) (public domain)"
      description="Glaciers and ice caps hold 68.7% of the fresh water, groundwater 30.1%, lakes, rivers, soil and air 1.2%."
      {...props}
    />
  )
}
