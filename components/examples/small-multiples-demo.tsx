"use client"

import { LineChart } from "@/components/charts/line-chart"
import { SmallMultiples, type SmallMultiplesProps } from "@/components/charts/small-multiples"
import { type ChartConfig } from "@/components/ui/chart"

const months = [
  { month: "Jan" }, { month: "Feb" }, { month: "Mar" }, { month: "Apr" }, { month: "May" }, { month: "Jun" },
  { month: "Jul" }, { month: "Aug" }, { month: "Sep" }, { month: "Oct" }, { month: "Nov" }, { month: "Dec" },
]
const regions = [
  { region: "North", web: 120, app: 60, trend: 4 },
  { region: "South", web: 210, app: 140, trend: 9 },
  { region: "East", web: 90, app: 40, trend: 1 },
  { region: "West", web: 160, app: 70, trend: 14 },
  { region: "Central", web: 140, app: 120, trend: -3 },
  { region: "Islands", web: 50, app: 30, trend: 2 },
]

// a long table: one row per region and month, made-up sign-ups on the web and in the app
export const sample = regions.flatMap(({ region, web, app, trend }, r) =>
  months.map(({ month }, m) => ({
    region,
    month,
    web: Math.round(web + trend * m + 12 * Math.sin(m * 1.3 + r)),
    app: Math.round(app + trend * 1.6 * m + 8 * Math.cos(m * 0.9 + r)),
  }))
)

const config = {
  web: { label: "Web", color: "var(--chart-1)" },
  app: { label: "App", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** One line chart per region, one shared scale and one legend: West grows fastest, Central shrinks. */
export function SmallMultiplesDemo({ data = sample, ...props }: Partial<SmallMultiplesProps<Row>>) {
  return (
    <SmallMultiples
      data={data}
      facet="region"
      index="month"
      config={config}
      chart={LineChart}
      title="The app catches up in the West"
      subtitle="Sign-ups per month and region, 2026, made-up numbers"
      source="Source: sample data, made up for this example"
      {...props}
    />
  )
}
