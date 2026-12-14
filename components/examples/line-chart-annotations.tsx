"use client"

import { LineChart, type LineChartProps } from "@/components/charts/line-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { week: "W1", signups: 210 },
  { week: "W2", signups: 236 },
  { week: "W3", signups: 228 },
  { week: "W4", signups: 118 },
  { week: "W5", signups: 251 },
  { week: "W6", signups: 342 },
  { week: "W7", signups: 365 },
  { week: "W8", signups: 412 },
  { week: "W9", signups: 455 },
  { week: "W10", signups: 438 },
  { week: "W11", signups: 397 },
  { week: "W12", signups: 421 },
]

const config = {
  signups: { label: "Sign-ups", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A callout, an event line, a campaign band and a target line, all in data coordinates. */
export function LineChartAnnotations({ data = sample, ...props }: Partial<LineChartProps<Row>>) {
  return (
    <LineChart
      data={data}
      config={config}
      index="week"
      title="Sign-ups doubled after the launch"
      subtitle="New accounts per week, made-up numbers"
      annotations={[
        { type: "point", x: "W4", label: "Outage: sign-up form down for two days" },
        { type: "line", axis: "index", value: "W6", label: "Launch" },
        { type: "range", from: "W8", to: "W10", label: "Campaign" },
        { type: "line", value: 400, label: "Target 400" },
      ]}
      showExplanation
      {...props}
    />
  )
}
