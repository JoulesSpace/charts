"use client"

import { DumbbellChart, type DumbbellChartProps } from "@/components/charts/dumbbell-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: app store rating per screen, before and after a redesign
export const sample = [
  { screen: "Checkout", before: 3.1, after: 4.4 },
  { screen: "Search", before: 3.6, after: 4.1 },
  { screen: "Onboarding", before: 2.9, after: 3.9 },
  { screen: "Profile", before: 3.9, after: 3.8 },
  { screen: "Home", before: 4.2, after: 4.5 },
  { screen: "Settings", before: 3.4, after: 3.5 },
]

const config = {
  before: { label: "Before", color: "var(--chart-5)" },
  after: { label: "After", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A target zone on the value axis, one screen highlighted with a note, the widest gap labelled by itself. */
export function DumbbellChartAnnotations({ data = sample, ...props }: Partial<DumbbellChartProps<Row>>) {
  return (
    <DumbbellChart
      data={data}
      config={config}
      index="screen"
      sort="gap"
      arrow
      title="The redesign lifted checkout most; profile slipped"
      highlight={["Checkout", "Profile"]}
      insights
      annotations={[
        { type: "range", axis: "value", from: 4, to: 5, label: "Target" },
        { type: "point", x: "Profile", label: "New menu" },
      ]}
      {...props}
    />
  )
}
