import type { ComponentType } from "react"

import type { Translated } from "@/lib/i18n"
import { ChartAreaDefault } from "@/registry/charts/chart-area-default"
import { ChartBarDefault } from "@/registry/charts/chart-bar-default"
import { ChartLineDefault } from "@/registry/charts/chart-line-default"
import { ChartPieSimple } from "@/registry/charts/chart-pie-simple"
import { ChartRadarDefault } from "@/registry/charts/chart-radar-default"
import { ChartRadialSimple } from "@/registry/charts/chart-radial-simple"

export type ChartEntry = {
  name: string
  /** Name of the chart type, as used in the agent prompt (English). */
  type: string
  title: Translated
  href: string
  component: ComponentType
}

/** Every chart of the registry, in display order. Keep in sync with registry.json. */
export const charts: ChartEntry[] = [
  { name: "chart-area-default", type: "Area", title: { en: "Area chart", de: "Flächendiagramm" }, href: "/docs/charts/area", component: ChartAreaDefault },
  { name: "chart-bar-default", type: "Bar", title: { en: "Bar chart", de: "Balkendiagramm" }, href: "/docs/charts/bar", component: ChartBarDefault },
  { name: "chart-line-default", type: "Line", title: { en: "Line chart", de: "Liniendiagramm" }, href: "/docs/charts/line", component: ChartLineDefault },
  { name: "chart-pie-simple", type: "Pie", title: { en: "Pie chart", de: "Kreisdiagramm" }, href: "/docs/charts/pie", component: ChartPieSimple },
  { name: "chart-radar-default", type: "Radar", title: { en: "Radar chart", de: "Netzdiagramm" }, href: "/docs/charts/radar", component: ChartRadarDefault },
  { name: "chart-radial-simple", type: "Radial", title: { en: "Radial chart", de: "Radialdiagramm" }, href: "/docs/charts/radial", component: ChartRadialSimple },
]

export function getChart(name: string) {
  return charts.find((chart) => chart.name === name)
}
