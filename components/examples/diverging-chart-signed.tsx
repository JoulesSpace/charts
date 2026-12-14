"use client"

import { DivergingChart, type DivergingChartProps } from "@/components/charts/diverging-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: change in sign-ups against last month, in %
export const sample = [
  { channel: "Search", change: 14 },
  { channel: "Newsletter", change: 6 },
  { channel: "Partners", change: 2 },
  { channel: "Social", change: -5 },
  { channel: "Ads", change: -11 },
]

const config = {
  change: { label: "Change", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function DivergingChartSigned({ data = sample, ...props }: Partial<DivergingChartProps<Row>>) {
  return (
    <DivergingChart
      data={data}
      config={config}
      index="channel"
      showLabels
      valueFormatter={(value) => `${value > 0 ? "+" : ""}${value}%`}
      {...props}
    />
  )
}
