import type { ComponentType } from "react"

import { AreaChartDemo, sample as areaChartDemo } from "@/components/examples/area-chart-demo"
import { AreaChartStacked, sample as areaChartStacked } from "@/components/examples/area-chart-stacked"
import { AreaChartPercent, sample as areaChartPercent } from "@/components/examples/area-chart-percent"
import { AreaChartGradient, sample as areaChartGradient } from "@/components/examples/area-chart-gradient"
import { AreaChartStep, sample as areaChartStep } from "@/components/examples/area-chart-step"
import { BarChartDemo, sample as barChartDemo } from "@/components/examples/bar-chart-demo"
import { BarChartStacked, sample as barChartStacked } from "@/components/examples/bar-chart-stacked"
import { BarChartHorizontal, sample as barChartHorizontal } from "@/components/examples/bar-chart-horizontal"
import { BarChartErrors, sample as barChartErrors } from "@/components/examples/bar-chart-errors"
import { BarChartTitled, sample as barChartTitled } from "@/components/examples/bar-chart-titled"
import { BarChartLoading, sample as barChartLoading } from "@/components/examples/bar-chart-loading"
import { LineChartDemo, sample as lineChartDemo } from "@/components/examples/line-chart-demo"
import { LineChartDots, sample as lineChartDots } from "@/components/examples/line-chart-dots"
import { LineChartLabels, sample as lineChartLabels } from "@/components/examples/line-chart-labels"
import { LineChartErrorBars, sample as lineChartErrorBars } from "@/components/examples/line-chart-error-bars"
import { LineChartErrorBand, sample as lineChartErrorBand } from "@/components/examples/line-chart-error-band"
import { PieChartDemo, sample as pieChartDemo } from "@/components/examples/pie-chart-demo"
import { PieChartDonut, sample as pieChartDonut } from "@/components/examples/pie-chart-donut"
import { PieChartLabels, sample as pieChartLabels } from "@/components/examples/pie-chart-labels"
import { PieChartLegend, sample as pieChartLegend } from "@/components/examples/pie-chart-legend"
import { RadarChartDemo, sample as radarChartDemo } from "@/components/examples/radar-chart-demo"
import { RadarChartCircle, sample as radarChartCircle } from "@/components/examples/radar-chart-circle"
import { RadarChartLines, sample as radarChartLines } from "@/components/examples/radar-chart-lines"
import { RadialChartDemo, sample as radialChartDemo } from "@/components/examples/radial-chart-demo"
import { RadialChartCenter, sample as radialChartCenter } from "@/components/examples/radial-chart-center"
import { RadialChartLabels, sample as radialChartLabels } from "@/components/examples/radial-chart-labels"
import { RadialChartLegend, sample as radialChartLegend } from "@/components/examples/radial-chart-legend"
import { ComposedChartDemo, sample as composedChartDemo } from "@/components/examples/composed-chart-demo"
import { ComposedChartDualAxis, sample as composedChartDualAxis } from "@/components/examples/composed-chart-dual-axis"
import { ComposedChartStacked, sample as composedChartStacked } from "@/components/examples/composed-chart-stacked"
import { ComposedChartArea, sample as composedChartArea } from "@/components/examples/composed-chart-area"
import { ScatterChartDemo, sample as scatterChartDemo } from "@/components/examples/scatter-chart-demo"
import { ScatterChartGroups, sample as scatterChartGroups } from "@/components/examples/scatter-chart-groups"
import { ScatterChartBubble, sample as scatterChartBubble } from "@/components/examples/scatter-chart-bubble"
import { ScatterChartErrors, sample as scatterChartErrors } from "@/components/examples/scatter-chart-errors"

export type ExampleRow = Record<string, unknown>

export type ExampleEntry = {
  /** Renders the example; `data` replaces its sample rows, any other prop overrides the example's. */
  component: ComponentType<Record<string, unknown>>
  /** The chart the example shows, for example "bar". */
  chart: string
  /** The sample rows the example ships with. */
  sample: ExampleRow[]
}

const entry = <TProps extends object, TRow extends object>(
  chart: string,
  component: ComponentType<TProps>,
  sample: TRow[]
) => ({ chart, component, sample }) as unknown as ExampleEntry

/** Every example of the docs by name. Keep in sync with components/examples/. */
export const examples: Record<string, ExampleEntry> = {
  "area-chart-demo": entry("area", AreaChartDemo, areaChartDemo),
  "area-chart-stacked": entry("area", AreaChartStacked, areaChartStacked),
  "area-chart-percent": entry("area", AreaChartPercent, areaChartPercent),
  "area-chart-gradient": entry("area", AreaChartGradient, areaChartGradient),
  "area-chart-step": entry("area", AreaChartStep, areaChartStep),
  "bar-chart-demo": entry("bar", BarChartDemo, barChartDemo),
  "bar-chart-stacked": entry("bar", BarChartStacked, barChartStacked),
  "bar-chart-horizontal": entry("bar", BarChartHorizontal, barChartHorizontal),
  "bar-chart-errors": entry("bar", BarChartErrors, barChartErrors),
  "bar-chart-titled": entry("bar", BarChartTitled, barChartTitled),
  "bar-chart-loading": entry("bar", BarChartLoading, barChartLoading),
  "line-chart-demo": entry("line", LineChartDemo, lineChartDemo),
  "line-chart-dots": entry("line", LineChartDots, lineChartDots),
  "line-chart-labels": entry("line", LineChartLabels, lineChartLabels),
  "line-chart-error-bars": entry("line", LineChartErrorBars, lineChartErrorBars),
  "line-chart-error-band": entry("line", LineChartErrorBand, lineChartErrorBand),
  "pie-chart-demo": entry("pie", PieChartDemo, pieChartDemo),
  "pie-chart-donut": entry("pie", PieChartDonut, pieChartDonut),
  "pie-chart-labels": entry("pie", PieChartLabels, pieChartLabels),
  "pie-chart-legend": entry("pie", PieChartLegend, pieChartLegend),
  "radar-chart-demo": entry("radar", RadarChartDemo, radarChartDemo),
  "radar-chart-circle": entry("radar", RadarChartCircle, radarChartCircle),
  "radar-chart-lines": entry("radar", RadarChartLines, radarChartLines),
  "radial-chart-demo": entry("radial", RadialChartDemo, radialChartDemo),
  "radial-chart-center": entry("radial", RadialChartCenter, radialChartCenter),
  "radial-chart-labels": entry("radial", RadialChartLabels, radialChartLabels),
  "radial-chart-legend": entry("radial", RadialChartLegend, radialChartLegend),
  "composed-chart-demo": entry("composed", ComposedChartDemo, composedChartDemo),
  "composed-chart-dual-axis": entry("composed", ComposedChartDualAxis, composedChartDualAxis),
  "composed-chart-stacked": entry("composed", ComposedChartStacked, composedChartStacked),
  "composed-chart-area": entry("composed", ComposedChartArea, composedChartArea),
  "scatter-chart-demo": entry("scatter", ScatterChartDemo, scatterChartDemo),
  "scatter-chart-groups": entry("scatter", ScatterChartGroups, scatterChartGroups),
  "scatter-chart-bubble": entry("scatter", ScatterChartBubble, scatterChartBubble),
  "scatter-chart-errors": entry("scatter", ScatterChartErrors, scatterChartErrors),
}
