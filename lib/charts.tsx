import type { ComponentType } from "react"

import type { Translated } from "@/lib/i18n"
import { examples } from "@/lib/examples.generated"

export type ChartEntry = {
  /** Name of the registry item. */
  name: string
  /** Name of the exported component. */
  component: string
  title: Translated
  description: Translated
  href: string
  /** The first example, shown on the start page. */
  demo: ComponentType
}

/** Every chart of the registry, in display order. Keep in sync with registry.json. */
export const charts: ChartEntry[] = [
  {
    name: "area-chart",
    component: "AreaChart",
    title: { en: "Area Chart", de: "Flächendiagramm" },
    description: { en: "A trend over time, with the volume filled.", de: "Ein Verlauf über die Zeit, mit gefüllter Fläche." },
    href: "/docs/charts/area",
    demo: examples["area-chart-demo"].component,
  },
  {
    name: "bar-chart",
    component: "BarChart",
    title: { en: "Bar Chart", de: "Balkendiagramm" },
    description: { en: "Compare values across categories.", de: "Werte über Kategorien vergleichen." },
    href: "/docs/charts/bar",
    demo: examples["bar-chart-demo"].component,
  },
  {
    name: "line-chart",
    component: "LineChart",
    title: { en: "Line Chart", de: "Liniendiagramm" },
    description: { en: "A trend over time.", de: "Ein Verlauf über die Zeit." },
    href: "/docs/charts/line",
    demo: examples["line-chart-demo"].component,
  },
  {
    name: "pie-chart",
    component: "PieChart",
    title: { en: "Pie Chart", de: "Kreisdiagramm" },
    description: { en: "Parts of a whole.", de: "Anteile an einem Ganzen." },
    href: "/docs/charts/pie",
    demo: examples["pie-chart-demo"].component,
  },
  {
    name: "radar-chart",
    component: "RadarChart",
    title: { en: "Radar Chart", de: "Netzdiagramm" },
    description: { en: "Compare items across several dimensions.", de: "Elemente über mehrere Dimensionen vergleichen." },
    href: "/docs/charts/radar",
    demo: examples["radar-chart-demo"].component,
  },
  {
    name: "radial-chart",
    component: "RadialChart",
    title: { en: "Radial Chart", de: "Radialdiagramm" },
    description: { en: "Values as rings, for progress and parts of a whole.", de: "Werte als Ringe, für Fortschritt und Anteile an einem Ganzen." },
    href: "/docs/charts/radial",
    demo: examples["radial-chart-demo"].component,
  },
  {
    name: "composed-chart",
    component: "ComposedChart",
    title: { en: "Composed Chart", de: "Kombiniertes Diagramm" },
    description: { en: "Bars, lines and areas in one chart.", de: "Balken, Linien und Flächen in einem Diagramm." },
    href: "/docs/charts/composed",
    demo: examples["composed-chart-demo"].component,
  },
  {
    name: "scatter-chart",
    component: "ScatterChart",
    title: { en: "Scatter Chart", de: "Streudiagramm" },
    description: { en: "The relation between two numbers.", de: "Der Zusammenhang zwischen zwei Zahlen." },
    href: "/docs/charts/scatter",
    demo: examples["scatter-chart-demo"].component,
  },
]

export function getChart(name: string) {
  return charts.find((chart) => chart.name === name)
}
