"use client"

import { MapChart, type MapChartProps } from "@/components/charts/map-chart"
import { type ChartConfig } from "@/components/ui/chart"

// real places, made-up numbers for the example
export const sample = [
  { city: "Berlin", lat: 52.52, lon: 13.405, orders: 4200 },
  { city: "Hamburg", lat: 53.551, lon: 9.994, orders: 2600 },
  { city: "München", lat: 48.137, lon: 11.575, orders: 3100 },
  { city: "Köln", lat: 50.938, lon: 6.96, orders: 1900 },
  { city: "Frankfurt am Main", lat: 50.11, lon: 8.682, orders: 2100 },
  { city: "Stuttgart", lat: 48.776, lon: 9.183, orders: 1500 },
  { city: "Düsseldorf", lat: 51.227, lon: 6.774, orders: 1200 },
  { city: "Leipzig", lat: 51.34, lon: 12.375, orders: 900 },
  { city: "Dresden", lat: 51.05, lon: 13.738, orders: 800 },
  { city: "Hannover", lat: 52.375, lon: 9.732, orders: 700 },
  { city: "Nürnberg", lat: 49.452, lon: 11.077, orders: 1000 },
  { city: "Bremen", lat: 53.079, lon: 8.802, orders: 600 },
  { city: "Rostock", lat: 54.092, lon: 12.099, orders: 250 },
  { city: "Freiburg", lat: 47.999, lon: 7.842, orders: 450 },
]

const config = {
  orders: { label: "Orders" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A point map: one dot per place at its latitude and longitude, its area by the value, on the states of Germany. */
export function MapChartPoints({ data = sample, ...props }: Partial<MapChartProps<Row>>) {
  return (
    <MapChart
      data={data}
      map="germany"
      latitude="lat"
      longitude="lon"
      label="city"
      value="orders"
      config={config}
      title="Most orders come from the big cities"
      subtitle="Orders per city, last month"
      source="Source: made-up numbers for this example"
      {...props}
    />
  )
}
