"use client"

import type { ComponentType } from "react"

import { ComposedChart } from "@/components/charts/composed-chart"
import { LineChart } from "@/components/charts/line-chart"
import { PieChart } from "@/components/charts/pie-chart"
import { type ChartConfig } from "@/components/ui/chart"
import { sample as planetMass } from "@/components/gallery/bar-chart-planet-mass"
import { sample as lifeExpectancyRegions } from "@/components/gallery/bar-chart-life-expectancy-regions"
import { sample as lifeExpectancy } from "@/components/gallery/line-chart-life-expectancy"
import { sample as co2AndTemperature } from "@/components/gallery/scatter-chart-co2-and-temperature"

/*
 * The "before" side of the makeovers in the gallery: the same data drawn the way it often is, so the fixed
 * version can be shown next to it. These are not meant to be copied; the charts still warn where they can.
 */

const lifeConfig = {
  asia: { label: "Asia", color: "var(--chart-1)" },
  latinAmerica: { label: "Latin America", color: "var(--chart-2)" },
  africa: { label: "Africa", color: "var(--chart-3)" },
  europe: { label: "Europe", color: "var(--chart-4)" },
  northernAmerica: { label: "Northern America", color: "var(--chart-5)" },
  oceania: { label: "Oceania", color: "var(--muted-foreground)" },
} satisfies ChartConfig

function LifeExpectancySpaghetti() {
  return <LineChart data={lifeExpectancy} config={lifeConfig} index="year" showLegend showDots title="Life expectancy by region" />
}

const massConfig = Object.fromEntries(
  planetMass.map((row, index) => [row.planet, { label: row.planet, color: `var(--chart-${(index % 5) + 1})` }])
) satisfies ChartConfig

function PlanetMassPie() {
  return (
    <PieChart
      data={planetMass}
      config={massConfig}
      nameKey="planet"
      valueKey="share"
      className="mx-auto aspect-square max-h-80 w-full"
      title="Mass of the planets"
    />
  )
}

const dualConfig = {
  co2: { label: "CO₂ (ppm)", color: "var(--chart-1)" },
  temperature: { label: "Temperature (°C)", color: "var(--chart-5)" },
} satisfies ChartConfig

function Co2TemperatureDualAxis() {
  return (
    <ComposedChart
      data={co2AndTemperature}
      config={dualConfig}
      index="year"
      series={[
        { key: "co2", type: "bar" },
        { key: "temperature", type: "line", axis: "right" },
      ]}
      showLegend
      title="CO₂ and temperature"
    />
  )
}

const regions = [...lifeExpectancyRegions].sort((a, b) => a.region.localeCompare(b.region))

function LifeExpectancyLine() {
  return (
    <LineChart
      data={regions}
      config={{ years: { label: "Life expectancy (years)", color: "var(--chart-1)" } }}
      index="region"
      showDots
      title="Life expectancy by region, 2023"
    />
  )
}

/** The "before" chart of each makeover, by gallery slug. */
export const beforeCharts: Record<string, ComponentType> = {
  "life-expectancy": LifeExpectancySpaghetti,
  "planet-mass": PlanetMassPie,
  "co2-and-temperature": Co2TemperatureDualAxis,
  "life-expectancy-regions": LifeExpectancyLine,
}
