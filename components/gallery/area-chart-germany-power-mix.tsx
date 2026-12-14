"use client"

import { AreaChart, type AreaChartProps } from "@/components/charts/area-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Ember and Energy Institute via Our World in Data (CC BY 4.0)
export const sample = [
  { year: "2000", coal: 52.1, gas: 8.6, nuclear: 29.8, wind: 1.6, solar: 0, other: 7.8 },
  { year: "2001", coal: 50.7, gas: 9.6, nuclear: 29.6, wind: 1.8, solar: 0, other: 8.3 },
  { year: "2002", coal: 51.3, gas: 9.6, nuclear: 28.2, wind: 2.7, solar: 0, other: 8 },
  { year: "2003", coal: 50.6, gas: 10.4, nuclear: 27.4, wind: 3.2, solar: 0.1, other: 8.4 },
  { year: "2004", coal: 49, gas: 10.3, nuclear: 27.4, wind: 4.3, solar: 0.1, other: 8.9 },
  { year: "2005", coal: 47, gas: 11.8, nuclear: 26.6, wind: 4.5, solar: 0.2, other: 9.9 },
  { year: "2006", coal: 45.8, gas: 11.9, nuclear: 26.5, wind: 5, solar: 0.4, other: 10.4 },
  { year: "2007", coal: 47.1, gas: 12.3, nuclear: 22.3, wind: 6.4, solar: 0.5, other: 11.5 },
  { year: "2008", coal: 43.5, gas: 14, nuclear: 23.5, wind: 6.5, solar: 0.7, other: 11.7 },
  { year: "2009", coal: 43.1, gas: 13.7, nuclear: 22.9, wind: 6.7, solar: 1.1, other: 12.4 },
  { year: "2010", coal: 42.1, gas: 14.2, nuclear: 22.5, wind: 6.2, solar: 1.9, other: 13.1 },
  { year: "2011", coal: 43.4, gas: 14.2, nuclear: 17.8, wind: 8.2, solar: 3.3, other: 13.1 },
  { year: "2012", coal: 44.6, gas: 12.3, nuclear: 16, wind: 8.3, solar: 4.3, other: 14.5 },
  { year: "2013", coal: 45.8, gas: 10.6, nuclear: 15.5, wind: 8.4, solar: 4.9, other: 14.9 },
  { year: "2014", coal: 44.3, gas: 9.8, nuclear: 15.7, wind: 9.5, solar: 5.7, other: 15 },
  { year: "2015", coal: 42.6, gas: 9.6, nuclear: 14.4, wind: 12.6, solar: 6, other: 14.9 },
  { year: "2016", coal: 40.8, gas: 12.6, nuclear: 13.2, wind: 12.5, solar: 5.9, other: 15.1 },
  { year: "2017", coal: 37.4, gas: 13.4, nuclear: 11.8, wind: 16.4, solar: 6, other: 15 },
  { year: "2018", coal: 36.1, gas: 12.9, nuclear: 12, wind: 17.4, solar: 7, other: 14.6 },
  { year: "2019", coal: 28.6, gas: 15, nuclear: 12.5, wind: 21, solar: 7.5, other: 15.4 },
  { year: "2020", coal: 23.7, gas: 16.8, nuclear: 11.4, wind: 23.3, solar: 8.7, other: 16.1 },
  { year: "2021", coal: 28.4, gas: 15.6, nuclear: 11.9, wind: 19.7, solar: 8.5, other: 15.8 },
  { year: "2022", coal: 31.7, gas: 13.9, nuclear: 6.1, wind: 22, solar: 10.6, other: 15.5 },
  { year: "2023", coal: 24.6, gas: 15.1, nuclear: 1.4, wind: 27.7, solar: 12.6, other: 18.5 },
  { year: "2024", coal: 21.4, gas: 15.8, nuclear: 0, wind: 28.5, solar: 14.9, other: 19.3 },
  { year: "2025", coal: 20.6, gas: 16.5, nuclear: 0, wind: 27.2, solar: 17.9, other: 17.8 },
]

const config = {
  coal: { label: "Coal", color: "var(--chart-5)" },
  gas: { label: "Gas", color: "var(--chart-4)" },
  nuclear: { label: "Nuclear", color: "var(--chart-3)" },
  wind: { label: "Wind", color: "var(--chart-1)" },
  solar: { label: "Solar", color: "var(--chart-2)" },
  other: { label: "Bioenergy, hydro, oil, other", color: "var(--muted-foreground)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function AreaChartGermanyPowerMix({ data = sample, ...props }: Partial<AreaChartProps<Row>>) {
  return (
    <AreaChart
      data={data}
      config={config}
      index="year"
      stack="percent"
      preset="business"
      showLegend
      title="In Germany, wind and solar took over from coal and nuclear"
      subtitle="Share of electricity generation by source, 2000 to 2025, in %"
      source="Source: Ember and Energy Institute via Our World in Data (CC BY 4.0)"
      description="Coal fell from 52% of German electricity in 2000 to 21% in 2025 and nuclear from 30% to none, while wind rose from 2% to 27% and solar from 0 to 18%."
      {...props}
    />
  )
}
