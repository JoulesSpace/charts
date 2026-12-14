"use client"

import { PieChart, type PieChartProps } from "@/components/charts/pie-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { channel: "search", visits: 4200 },
  { channel: "social", visits: 2600 },
  { channel: "direct", visits: 1900 },
  { channel: "email", visits: 800 },
  { channel: "other", visits: 500 },
]

const config = {
  search: { label: "Search", color: "var(--chart-1)" },
  social: { label: "Social", color: "var(--chart-2)" },
  direct: { label: "Direct", color: "var(--chart-3)" },
  email: { label: "Email", color: "var(--chart-4)" },
  other: { label: "Other", color: "var(--chart-5)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A callout on a slice and that slice highlighted: the rest of the pie turns grey. */
export function PieChartAnnotations({ data = sample, ...props }: Partial<PieChartProps<Row>>) {
  return (
    <PieChart
      data={data}
      config={config}
      nameKey="channel"
      valueKey="visits"
      donut
      title="Email brings 8% of the visits"
      subtitle="Visits by channel in May, made-up numbers"
      highlight="email"
      annotations={[{ type: "point", x: "email", label: "Newsletter since May" }]}
      showExplanation
      {...props}
    />
  )
}
