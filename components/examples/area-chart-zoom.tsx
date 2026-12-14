"use client"

import { AreaChart, type AreaChartProps } from "@/components/charts/area-chart"
import { type ChartConfig } from "@/components/ui/chart"

// ten years of made-up monthly output of a rooftop solar plant, in kWh
export const sample = Array.from({ length: 120 }, (_, position) => {
  const year = 2016 + Math.floor(position / 12)
  const month = (position % 12) + 1
  const sun = Math.max(0.15, Math.sin(((month - 0.5) / 12) * Math.PI))
  return {
    month: `${year}-${String(month).padStart(2, "0")}`,
    output: Math.round(sun * (620 - (year - 2016) * 4) + 25 * Math.sin(position * 2.3)),
  }
})

const config = {
  output: { label: "Output (kWh)", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Starts on the last two years (`defaultDomain`); the brush below holds all ten. */
export function AreaChartZoom({ data = sample, ...props }: Partial<AreaChartProps<Row>>) {
  return (
    <AreaChart
      data={data}
      config={config}
      index="month"
      title="The panels lose a little every year"
      subtitle="Output of a rooftop plant per month, 2016 to 2025, made-up numbers"
      zoom
      defaultDomain={["2024-01", "2025-12"]}
      {...props}
    />
  )
}
