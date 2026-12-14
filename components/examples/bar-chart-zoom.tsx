"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// 120 days of made-up orders, fewer on Sundays
const firstDay = Date.UTC(2026, 0, 1)
export const sample = Array.from({ length: 120 }, (_, day) => {
  const date = new Date(firstDay + day * 86_400_000)
  return {
    day: date.toISOString().slice(0, 10),
    orders: Math.round((date.getUTCDay() === 0 ? 40 : 95) + day * 0.6 + 18 * Math.sin(day * 2.1)),
  }
})

const config = {
  orders: { label: "Orders", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A brush only (`zoom="brush"`): the wheel keeps scrolling the page. Days written as "03-14". */
export function BarChartZoom({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="day"
      title="Sundays stay quiet while orders grow"
      subtitle="Orders per day, January to April 2026, made-up numbers"
      indexFormatter={(day) => day.slice(5)}
      zoom="brush"
      {...props}
    />
  )
}
