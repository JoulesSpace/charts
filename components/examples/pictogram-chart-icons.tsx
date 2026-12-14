"use client"

import { Bike, Bus, Car } from "lucide-react"

import { PictogramChart, type PictogramChartProps } from "@/components/charts/pictogram-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: vehicles counted at a crossing in one hour
export const sample = [
  { vehicle: "car", count: 540 },
  { vehicle: "bike", count: 310 },
  { vehicle: "bus", count: 45 },
]

const config = {
  car: { label: "Cars", color: "var(--chart-2)", icon: Car },
  bike: { label: "Bikes", color: "var(--chart-3)", icon: Bike },
  bus: { label: "Buses", color: "var(--chart-1)", icon: Bus },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Shows the sample; every prop of the chart can be overridden. */
export function PictogramChartIcons({ data = sample, ...props }: Partial<PictogramChartProps<Row>>) {
  return <PictogramChart data={data} config={config} nameKey="vehicle" valueKey="count" unit={50} icon="square" unitLabel="50 vehicles" {...props} />
}
