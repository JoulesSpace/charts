"use client"

import { SlopeChart, type SlopeChartProps } from "@/components/charts/slope-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: share of answers per channel, in %
export const sample = [
  { channel: "email", spring: 48, autumn: 31 },
  { channel: "chat", spring: 22, autumn: 37 },
  { channel: "phone", spring: 30, autumn: 32 },
]

const config = {
  spring: { label: "Spring survey" },
  autumn: { label: "Autumn survey" },
  email: { label: "E-mail", color: "var(--chart-1)" },
  chat: { label: "Chat", color: "var(--chart-3)" },
  phone: { label: "Phone", color: "var(--chart-4)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function SlopeChartItems({ data = sample, ...props }: Partial<SlopeChartProps<Row>>) {
  return (
    <SlopeChart
      data={data}
      config={config}
      index="channel"
      series={["spring", "autumn"]}
      colorBy="item"
      strokeWidth={3}
      valueFormatter={(value) => `${value}%`}
      {...props}
    />
  )
}
