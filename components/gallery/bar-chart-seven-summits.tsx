"use client"

import { BarChart, type BarChartProps } from "@/components/charts/bar-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Data: Wikipedia (facts; text CC BY-SA 4.0)
export const sample = [
  { mountain: "Everest (Asia)", height: 8849 },
  { mountain: "Aconcagua (South America)", height: 6961 },
  { mountain: "Denali (North America)", height: 6190 },
  { mountain: "Kilimanjaro (Africa)", height: 5895 },
  { mountain: "Elbrus (Europe)", height: 5642 },
  { mountain: "Vinson (Antarctica)", height: 4892 },
  { mountain: "Puncak Jaya (Oceania)", height: 4884 },
]

const config = {
  height: { label: "Height (m)", color: "var(--chart-4)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

export function BarChartSevenSummits({ data = sample, ...props }: Partial<BarChartProps<Row>>) {
  return (
    <BarChart
      data={data}
      config={config}
      index="mountain"
      orientation="horizontal"
      className="aspect-[4/3] w-full"
      preset="editorial"
      showLabels
      valueFormatter={(value) => value.toLocaleString("en")}
      title="Everest towers 1,888 m above the next continent's highest peak"
      subtitle="Highest mountain of each continent, in m above sea level"
      source="Source: Wikipedia (facts; text CC BY-SA 4.0)"
      description="Everest 8,849 m, Aconcagua 6,961, Denali 6,190, Kilimanjaro 5,895, Elbrus 5,642, Vinson 4,892, Puncak Jaya 4,884."
      {...props}
    />
  )
}
