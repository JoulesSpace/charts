"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// made-up numbers for the example
export const sample = [
  { month: "Jan", signups: 120 },
  { month: "Feb", signups: 135 },
  { month: "Mar", signups: 128 },
  { month: "Apr", signups: 262 },
  { month: "May", signups: 281 },
  { month: "Jun", signups: 296 },
]

const config = {
  signups: { label: "Sign-ups", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A bar chart that keeps its context on a screenshot: takeaway title, subtitle, note and source. */
export function BarChartTitled({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="month"
      showValueAxis
      title="Sign-ups doubled after the April launch"
      subtitle="New accounts per month, first half of the year"
      note="April: new pricing page and launch post."
      source="Source: sample data, made up for this example"
      description="Monthly sign-ups stay between 120 and 135 from January to March, jump to 262 in April and reach 296 in June."
      {...props}
    />
  )
}
