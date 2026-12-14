"use client"

import { AreaChart, type AreaChartProps } from "@/components/charts/area-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { year: "2019", solar: 12, wind: 30, hydro: 18 },
  { year: "2020", solar: 15, wind: 33, hydro: 19 },
  { year: "2021", solar: 19, wind: 31, hydro: 17 },
  { year: "2022", solar: 26, wind: 36, hydro: 15 },
  { year: "2023", solar: 34, wind: 41, hydro: 18 },
  { year: "2024", solar: 43, wind: 44, hydro: 17 },
  { year: "2025", solar: 51, wind: 47, hydro: 18 },
]

const config = {
  hydro: { label: "Hydro", color: "var(--chart-3)" },
  wind: { label: "Wind", color: "var(--chart-2)" },
  solar: { label: "Solar", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A stack with a labelled period; the callout sits on top of the stack, where the series is drawn. */
export function AreaChartAnnotations({ data = sample, ...props }: Partial<AreaChartProps<Row>>) {
  return (
    <AreaChart
      data={data}
      config={config}
      index="year"
      series={["hydro", "wind", "solar"]}
      stack="stacked"
      title="Solar grew fastest"
      subtitle="Electricity from renewables in TWh, made-up numbers"
      annotations={[
        { type: "range", from: "2022", to: "2023", label: "Subsidy" },
        { type: "point", x: "2025", series: "solar", label: "Solar passes wind" },
      ]}
      showLegend
      showExplanation
      {...props}
    />
  )
}
