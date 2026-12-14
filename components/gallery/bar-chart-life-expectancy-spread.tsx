"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: UN WPP, HMD and others via Our World in Data (CC BY 4.0)
export const sample = [
  { years: "50-54", countries: 1 },
  { years: "55-59", countries: 5 },
  { years: "60-64", countries: 21 },
  { years: "65-69", countries: 29 },
  { years: "70-74", countries: 32 },
  { years: "75-79", countries: 37 },
  { years: "80-84", countries: 34 },
  { years: "85-89", countries: 1 },
]

const config = {
  countries: { label: "Countries and territories", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartLifeExpectancySpread({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="years"
      preset="research"
      radius={0}
      title="Two in three countries now have a life expectancy of 70 or more"
      subtitle="Countries and territories with over 1 million people, by life expectancy at birth in 2023 (years)"
      source="Source: UN WPP, HMD and others via Our World in Data (CC BY 4.0)"
      description="Of 160 countries and territories, 104 have a life expectancy of 70 years or more; the most common band is 75 to 79 years (37), the lowest 50 to 54 (1)."
      {...props}
    />
  )
}
