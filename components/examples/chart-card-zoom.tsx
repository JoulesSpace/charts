"use client"

import { ChartCard, type ChartCardProps } from "@/components/charts/chart-card"
import { ComposedChart } from "@/components/charts/composed-chart"
import { type ChartConfig } from "@/components/ui/chart"

// five years of made-up monthly sales and the share sold online
export const sample = Array.from({ length: 60 }, (_, position) => ({
  month: `${2021 + Math.floor(position / 12)}-${String((position % 12) + 1).padStart(2, "0")}`,
  sales: Math.round(420 + position * 6 + 80 * Math.sin(((position % 12) / 12) * 2 * Math.PI - 1.2) + 20 * Math.sin(position * 1.9)),
  online: Math.round((18 + position * 0.45 + 2 * Math.sin(position * 0.8)) * 10) / 10,
}))

const config = {
  sales: { label: "Sales (thousand EUR)", color: "var(--chart-1)" },
  online: { label: "Sold online (%)", color: "var(--chart-3)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

type DemoProps = Partial<Omit<ChartCardProps, "data" | "children">> & {
  data?: Row[]
  /** The config of the chart inside the card. */
  chartConfig?: ChartConfig
}

/** In a card the reset moves into the toolbar: zoom in and "Reset" appears next to the other actions. */
export function ChartCardZoom({ data = sample, chartConfig = config, ...props }: DemoProps) {
  return (
    <ChartCard
      title="Online sales doubled their share"
      subtitle="Sales per month and the share sold online, 2021 to 2025"
      source="Source: sample data, made up for this example"
      {...props}
    >
      <ComposedChart
        data={data}
        config={chartConfig}
        index="month"
        series={[
          { key: "sales", type: "bar" },
          { key: "online", type: "line", axis: "right" },
        ]}
        rightValueFormatter={(value) => `${value}%`}
        showLegend
        zoom
        defaultDomain={["2025-01", "2025-12"]}
      />
    </ChartCard>
  )
}
