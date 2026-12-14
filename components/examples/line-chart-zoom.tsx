"use client"

import { LineChart, type LineChartProps } from "@/components/charts/line-chart"
import { type ChartConfig } from "@/components/ui/chart"

// two years of made-up weekly numbers: growth, a summer dip and some noise
const firstMonday = Date.UTC(2025, 0, 6)
export const sample = Array.from({ length: 104 }, (_, week) => ({
  week: new Date(firstMonday + week * 7 * 86_400_000).toISOString().slice(0, 10),
  visits: Math.round(1200 + week * 11 - 260 * Math.cos(((week - 4) / 52) * 2 * Math.PI) + 90 * Math.sin(week * 1.7)),
}))

const config = {
  visits: { label: "Visits", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Two years of weeks: drag the brush, or hold Ctrl (Cmd) and scroll or pinch on the plot. */
export function LineChartZoom({ data = sample, ...props }: Partial<LineChartProps<Row>>) {
  return (
    <LineChart
      data={data}
      config={config}
      index="week"
      title="Visits grew by two thirds in two years"
      subtitle="Visits per week, 2025 to 2026, made-up numbers"
      zoom
      {...props}
    />
  )
}
