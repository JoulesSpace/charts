"use client"

import { PyramidChart, type PyramidChartProps } from "@/components/charts/pyramid-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Eurostat, demo_pjangroup (CC BY 4.0), EU 27 on 1 January 2024, people in millions
export const sample = [
  { age: "0-4", women: 9.68, men: 10.18 },
  { age: "5-9", women: 10.9, men: 11.48 },
  { age: "10-14", women: 11.44, men: 12.07 },
  { age: "15-19", women: 11.58, men: 12.37 },
  { age: "20-24", women: 11.66, men: 12.43 },
  { age: "25-29", women: 12.29, men: 13.03 },
  { age: "30-34", women: 13.69, men: 14.22 },
  { age: "35-39", women: 14.58, men: 14.87 },
  { age: "40-44", women: 15.26, men: 15.38 },
  { age: "45-49", women: 15.68, men: 15.74 },
  { age: "50-54", women: 16.03, men: 15.9 },
  { age: "55-59", women: 16.32, men: 15.92 },
  { age: "60-64", women: 15.53, men: 14.59 },
  { age: "65-69", women: 14.44, men: 12.82 },
  { age: "70-74", women: 12.97, men: 10.84 },
  { age: "75-79", women: 10.5, men: 8.21 },
  { age: "80-84", women: 8.1, men: 5.59 },
  { age: "85+", women: 9.12, men: 4.63 },
]

const config = {
  women: { label: "Women", color: "var(--chart-1)" },
  men: { label: "Men", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function PyramidChartEuPopulation({ data = sample, ...props }: Partial<PyramidChartProps<Row>>) {
  return (
    <PyramidChart
      data={data}
      config={config}
      index="age"
      valueFormatter={(value) => `${value.toFixed(0)} M`}
      className="aspect-[4/5] sm:aspect-[4/3]"
      title="The EU is no pyramid any more: the widest band is 55 to 59"
      subtitle="Population of the EU by age and sex, 1 January 2024, in millions"
      source="Source: Eurostat, demo_pjangroup (CC BY 4.0)"
      description="EU population by five-year age band in 2024. Each band under 20 has about 10 to 12 million women and men each; the bands grow to a peak of 16.3 million women and 15.9 million men at 55 to 59, then shrink. Over 85 there are 9.1 million women and 4.6 million men."
      {...props}
    />
  )
}
