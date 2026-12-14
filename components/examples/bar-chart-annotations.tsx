"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { team: "North", orders: 182 },
  { team: "East", orders: 146 },
  { team: "South", orders: 231 },
  { team: "West", orders: 97 },
  { team: "Central", orders: 164 },
]

const config = {
  orders: { label: "Orders", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A benchmark line, the highest and lowest bar labelled by themselves, and the explanation under the chart. */
export function BarChartAnnotations({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="team"
      title="South is the only team above the goal"
      subtitle="Orders per team in March, made-up numbers"
      annotations={[{ type: "line", value: 200, label: "Goal 200" }]}
      insights={["max", "min"]}
      showExplanation
      {...props}
    />
  )
}
