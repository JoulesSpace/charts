"use client"

import { AreaChart, type AreaChartProps } from "@/components/charts/area-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Ember and Energy Institute via Our World in Data (CC BY 4.0)
export const sample = [
  { year: "2000", wind: 0.2, solar: 0 },
  { year: "2001", wind: 0.2, solar: 0 },
  { year: "2002", wind: 0.3, solar: 0 },
  { year: "2003", wind: 0.4, solar: 0 },
  { year: "2004", wind: 0.5, solar: 0 },
  { year: "2005", wind: 0.6, solar: 0 },
  { year: "2006", wind: 0.7, solar: 0 },
  { year: "2007", wind: 0.9, solar: 0 },
  { year: "2008", wind: 1.1, solar: 0.1 },
  { year: "2009", wind: 1.4, solar: 0.1 },
  { year: "2010", wind: 1.6, solar: 0.2 },
  { year: "2011", wind: 2, solar: 0.3 },
  { year: "2012", wind: 2.4, solar: 0.4 },
  { year: "2013", wind: 2.7, solar: 0.6 },
  { year: "2014", wind: 3, solar: 0.8 },
  { year: "2015", wind: 3.5, solar: 1.1 },
  { year: "2016", wind: 3.9, solar: 1.3 },
  { year: "2017", wind: 4.5, solar: 1.7 },
  { year: "2018", wind: 4.8, solar: 2.2 },
  { year: "2019", wind: 5.3, solar: 2.6 },
  { year: "2020", wind: 6, solar: 3.2 },
  { year: "2021", wind: 6.6, solar: 3.7 },
  { year: "2022", wind: 7.3, solar: 4.6 },
  { year: "2023", wind: 7.8, solar: 5.6 },
  { year: "2024", wind: 8.1, solar: 6.9 },
  { year: "2025", wind: 8.5, solar: 8.7 },
]

const config = {
  wind: { label: "Wind", color: "var(--chart-1)" },
  solar: { label: "Solar", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function AreaChartWorldSolarWind({ data = sample, ...props }: Partial<AreaChartProps<Row>>) {
  return (
    <AreaChart
      data={data}
      config={config}
      index="year"
      stack="stacked"
      gradient
      preset="marketing"
      tone="playful"
      showValueAxis
      valueFormatter={(value) => `${value}%`}
      title="Solar and wind made 17% of the world's electricity in 2025"
      subtitle="Share of global electricity generation, 2000 to 2025, in %"
      source="Source: Ember and Energy Institute via Our World in Data (CC BY 4.0)"
      description="Wind grew from 0.2% of the world's electricity in 2000 to 8.5% in 2025, solar from almost nothing to 8.7%."
      {...props}
    />
  )
}
