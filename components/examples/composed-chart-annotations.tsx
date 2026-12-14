"use client"

import { ComposedChart, type ComposedChartProps } from "@/components/charts/composed-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { month: "Jan", rain: 48, temperature: 1.2 },
  { month: "Feb", rain: 41, temperature: 2.4 },
  { month: "Mar", rain: 52, temperature: 6.1 },
  { month: "Apr", rain: 44, temperature: 10.3 },
  { month: "May", rain: 68, temperature: 14.8 },
  { month: "Jun", rain: 81, temperature: 18.2 },
  { month: "Jul", rain: 95, temperature: 20.1 },
  { month: "Aug", rain: 79, temperature: 19.6 },
  { month: "Sep", rain: 57, temperature: 15.4 },
  { month: "Oct", rain: 49, temperature: 10.2 },
  { month: "Nov", rain: 53, temperature: 5.3 },
  { month: "Dec", rain: 51, temperature: 2.1 },
]

const config = {
  rain: { label: "Rain (mm)", color: "var(--chart-2)" },
  temperature: { label: "Temperature (°C)", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Bars and a line on two axes; the callout finds the line on its own (right) axis. */
export function ComposedChartAnnotations({ data = sample, ...props }: Partial<ComposedChartProps<Row>>) {
  return (
    <ComposedChart
      data={data}
      config={config}
      index="month"
      series={[
        { key: "rain", type: "bar" },
        { key: "temperature", type: "line", axis: "right" },
      ]}
      title="The warmest months are also the wettest"
      subtitle="Monthly averages of a made-up town"
      annotations={[
        { type: "range", from: "Jun", to: "Aug", label: "Summer" },
        { type: "point", x: "Jul", series: "temperature", label: "Warmest: 20.1 °C" },
      ]}
      showLegend
      showExplanation
      {...props}
    />
  )
}
