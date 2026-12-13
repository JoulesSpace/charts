import type { ComponentType } from "react"

import { AreaChartDemo, sample as areaChartDemo } from "@/components/examples/area-chart-demo"
import { AreaChartStacked, sample as areaChartStacked } from "@/components/examples/area-chart-stacked"
import { AreaChartPercent, sample as areaChartPercent } from "@/components/examples/area-chart-percent"
import { AreaChartGradient, sample as areaChartGradient } from "@/components/examples/area-chart-gradient"
import { AreaChartStep, sample as areaChartStep } from "@/components/examples/area-chart-step"
import { BarChartDemo, sample as barChartDemo } from "@/components/examples/bar-chart-demo"
import { BarChartMultiple, sample as barChartMultiple } from "@/components/examples/bar-chart-multiple"
import { BarChartStacked, sample as barChartStacked } from "@/components/examples/bar-chart-stacked"
import { BarChartHorizontal, sample as barChartHorizontal } from "@/components/examples/bar-chart-horizontal"
import { BarChartErrors, sample as barChartErrors } from "@/components/examples/bar-chart-errors"
import { LineChartDemo, sample as lineChartDemo } from "@/components/examples/line-chart-demo"
import { LineChartMultiple, sample as lineChartMultiple } from "@/components/examples/line-chart-multiple"
import { LineChartLabels, sample as lineChartLabels } from "@/components/examples/line-chart-labels"
import { LineChartErrorBars, sample as lineChartErrorBars } from "@/components/examples/line-chart-error-bars"
import { LineChartErrorBand, sample as lineChartErrorBand } from "@/components/examples/line-chart-error-band"
import { PieChartDemo, sample as pieChartDemo } from "@/components/examples/pie-chart-demo"
import { PieChartDonut, sample as pieChartDonut } from "@/components/examples/pie-chart-donut"
import { PieChartLabels, sample as pieChartLabels } from "@/components/examples/pie-chart-labels"
import { PieChartLegend, sample as pieChartLegend } from "@/components/examples/pie-chart-legend"
import { RadarChartDemo, sample as radarChartDemo } from "@/components/examples/radar-chart-demo"
import { RadarChartMultiple, sample as radarChartMultiple } from "@/components/examples/radar-chart-multiple"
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
  /** Renders the example; `data` replaces its sample rows. */
  component: ComponentType<{ data?: ExampleRow[] }>
  /** The sample rows the example ships with. */
  sample: ExampleRow[]
}

const entry = <TRow extends object>(
  component: ComponentType<{ data?: TRow[] }>,
  sample: TRow[]
) => ({ component, sample }) as unknown as ExampleEntry

/** Every example of the docs by name. Keep in sync with components/examples/. */
export const examples: Record<string, ExampleEntry> = {
  "area-chart-demo": entry(AreaChartDemo, areaChartDemo),
  "area-chart-stacked": entry(AreaChartStacked, areaChartStacked),
  "area-chart-percent": entry(AreaChartPercent, areaChartPercent),
  "area-chart-gradient": entry(AreaChartGradient, areaChartGradient),
  "area-chart-step": entry(AreaChartStep, areaChartStep),
  "bar-chart-demo": entry(BarChartDemo, barChartDemo),
  "bar-chart-multiple": entry(BarChartMultiple, barChartMultiple),
  "bar-chart-stacked": entry(BarChartStacked, barChartStacked),
  "bar-chart-horizontal": entry(BarChartHorizontal, barChartHorizontal),
  "bar-chart-errors": entry(BarChartErrors, barChartErrors),
  "line-chart-demo": entry(LineChartDemo, lineChartDemo),
  "line-chart-multiple": entry(LineChartMultiple, lineChartMultiple),
  "line-chart-labels": entry(LineChartLabels, lineChartLabels),
  "line-chart-error-bars": entry(LineChartErrorBars, lineChartErrorBars),
  "line-chart-error-band": entry(LineChartErrorBand, lineChartErrorBand),
  "pie-chart-demo": entry(PieChartDemo, pieChartDemo),
  "pie-chart-donut": entry(PieChartDonut, pieChartDonut),
  "pie-chart-labels": entry(PieChartLabels, pieChartLabels),
  "pie-chart-legend": entry(PieChartLegend, pieChartLegend),
  "radar-chart-demo": entry(RadarChartDemo, radarChartDemo),
  "radar-chart-multiple": entry(RadarChartMultiple, radarChartMultiple),
  "radar-chart-circle": entry(RadarChartCircle, radarChartCircle),
  "radar-chart-lines": entry(RadarChartLines, radarChartLines),
  "radial-chart-demo": entry(RadialChartDemo, radialChartDemo),
  "radial-chart-center": entry(RadialChartCenter, radialChartCenter),
  "radial-chart-labels": entry(RadialChartLabels, radialChartLabels),
  "radial-chart-legend": entry(RadialChartLegend, radialChartLegend),
  "composed-chart-demo": entry(ComposedChartDemo, composedChartDemo),
  "composed-chart-dual-axis": entry(ComposedChartDualAxis, composedChartDualAxis),
  "composed-chart-stacked": entry(ComposedChartStacked, composedChartStacked),
  "composed-chart-area": entry(ComposedChartArea, composedChartArea),
  "scatter-chart-demo": entry(ScatterChartDemo, scatterChartDemo),
  "scatter-chart-groups": entry(ScatterChartGroups, scatterChartGroups),
  "scatter-chart-bubble": entry(ScatterChartBubble, scatterChartBubble),
  "scatter-chart-errors": entry(ScatterChartErrors, scatterChartErrors),
}
