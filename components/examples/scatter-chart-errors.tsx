"use client"

import { ScatterChart, type ScatterChartProps } from "@/components/charts/scatter-chart"
import { type ChartConfig } from "@/components/ui/chart"

export const sample = [
  { dose: 1, response: 12, doseError: 0.2, responseError: 3 },
  { dose: 2, response: 19, doseError: 0.2, responseError: 4 },
  { dose: 4, response: 31, doseError: 0.3, responseError: [6, 3] },
  { dose: 6, response: 38, doseError: 0.3, responseError: 5 },
  { dose: 8, response: 52, doseError: 0.4, responseError: [4, 8] },
]

const config = {
  dose: { label: "Dose (mg)" },
  response: { label: "Response", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function ScatterChartErrors({ data = sample, ...props }: Partial<ScatterChartProps<Row>>) {
  return (
    <ScatterChart
      data={data}
      config={config}
      x="dose"
      y="response"
      xError="doseError"
      yError="responseError"
      {...props}
    />
  )
}
