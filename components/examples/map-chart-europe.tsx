"use client"

import { MapChart, type MapChartProps } from "@/components/charts/map-chart"
import { type ChartConfig } from "@/components/ui/chart"

// life expectancy at birth in years, 2023: World Bank, World Development Indicators (SP.DYN.LE00.IN), CC BY 4.0
export const sample = [
  { country: "Austria", years: 81.8 }, { country: "Belgium", years: 82.4 }, { country: "Bulgaria", years: 75.8 },
  { country: "Croatia", years: 78.5 }, { country: "Cyprus", years: 81.6 }, { country: "Czechia", years: 79.8 },
  { country: "Denmark", years: 81.8 }, { country: "Estonia", years: 78.8 }, { country: "Finland", years: 81.6 },
  { country: "France", years: 82.8 }, { country: "Germany", years: 81.0 }, { country: "Greece", years: 81.7 },
  { country: "Hungary", years: 76.6 }, { country: "Ireland", years: 82.8 }, { country: "Italy", years: 83.4 },
  { country: "Latvia", years: 75.4 }, { country: "Lithuania", years: 77.3 }, { country: "Luxembourg", years: 83.3 },
  { country: "Malta", years: 83.4 }, { country: "Netherlands", years: 81.9 }, { country: "Poland", years: 78.3 },
  { country: "Portugal", years: 82.3 }, { country: "Romania", years: 76.4 }, { country: "Slovakia", years: 78.1 },
  { country: "Slovenia", years: 81.9 }, { country: "Spain", years: 83.9 }, { country: "Sweden", years: 83.3 },
]

const config = {
  years: { label: "Life expectancy" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** Country names join to the shapes; with data only for Europe, the world map zooms to it (`fit="auto"`). */
export function MapChartEurope({ data = sample, ...props }: Partial<MapChartProps<Row>>) {
  return (
    <MapChart
      data={data}
      location="country"
      value="years"
      config={config}
      classes={4}
      limits={[75, 78, 80, 82, 84]}
      valueFormatter={(value) => `${value.toFixed(1)} years`}
      title="Eight and a half years between Spain and Latvia"
      subtitle="Life expectancy at birth in the EU, 2023"
      source="Source: World Bank, World Development Indicators (CC BY 4.0)"
      {...props}
    />
  )
}
