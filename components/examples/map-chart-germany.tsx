"use client"

import { MapChart, type MapChartProps } from "@/components/charts/map-chart"
import { type ChartConfig } from "@/components/ui/chart"

// made-up shares for the example; the names are the German states as tables write them
export const sample = [
  { state: "Baden-Württemberg", share: 31 }, { state: "Bayern", share: 34 }, { state: "Berlin", share: 12 },
  { state: "Brandenburg", share: 22 }, { state: "Bremen", share: 9 }, { state: "Hamburg", share: 10 },
  { state: "Hessen", share: 21 }, { state: "Mecklenburg-Vorpommern", share: 19 }, { state: "Niedersachsen", share: 25 },
  { state: "Nordrhein-Westfalen", share: 18 }, { state: "Rheinland-Pfalz", share: 24 }, { state: "Saarland", share: 17 },
  { state: "Sachsen", share: 16 }, { state: "Sachsen-Anhalt", share: 15 }, { state: "Schleswig-Holstein", share: 23 },
  { state: "Thüringen", share: 14 },
]

const config = {
  share: { label: "Homes with solar panels" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** The states of Germany, found by their German names: the map is detected from the place column. */
export function MapChartGermany({ data = sample, ...props }: Partial<MapChartProps<Row>>) {
  return (
    <MapChart
      data={data}
      location="state"
      value="share"
      config={config}
      valueFormatter={(value) => `${value} %`}
      title="Solar panels are most common in the south"
      subtitle="Share of homes with solar panels, by state"
      source="Source: made-up numbers for this example"
      {...props}
    />
  )
}
