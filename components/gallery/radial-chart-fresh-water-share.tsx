"use client"

import { RadialChart, type RadialChartProps } from "@/components/charts/radial-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: USGS Water Science School, after Gleick (1996) (public domain)
export const sample = [
  { water: "fresh", share: 2.5 },
]

const config = {
  fresh: { label: "Fresh water", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function RadialChartFreshWaterShare({ data = sample, ...props }: Partial<RadialChartProps<Row>>) {
  return (
    <RadialChart
      data={data}
      config={config}
      nameKey="water"
      valueKey="share"
      max={100}
      centerValue="2.5%"
      centerLabel="is fresh water"
      preset="marketing"
      className="mx-auto aspect-square max-h-72 w-full"
      title="Only 2.5% of Earth's water is fresh"
      subtitle="Fresh water as a share of all water on Earth"
      note="The other 97.5% is salt water, almost all of it in the oceans."
      source="Source: USGS Water Science School, after Gleick (1996) (public domain)"
      description="A ring filled to 2.5 percent: the share of fresh water in all of Earth's water."
      {...props}
    />
  )
}
