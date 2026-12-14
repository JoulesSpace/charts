"use client"

import { DivergingChart, type DivergingChartProps } from "@/components/charts/diverging-chart"
import { type ChartConfig } from "@/components/ui/chart"

// Made-up data: answers to a developer survey, as counts
export const sample = [
  { question: "Easy to get started", sd: 3, d: 5, n: 12, a: 45, sa: 35 },
  { question: "The docs answer my questions", sd: 5, d: 10, n: 25, a: 40, sa: 20 },
  { question: "Fast enough for my data", sd: 12, d: 18, n: 30, a: 28, sa: 12 },
  { question: "I would recommend it", sd: 4, d: 8, n: 18, a: 38, sa: 32 },
]

const config = {
  sd: { label: "Strongly disagree" },
  d: { label: "Disagree" },
  n: { label: "Neutral" },
  a: { label: "Agree" },
  sa: { label: "Strongly agree" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** The question to act on highlighted, the most positive and negative answers labelled, a line at half. */
export function DivergingChartAnnotations({ data = sample, ...props }: Partial<DivergingChartProps<Row>>) {
  return (
    <DivergingChart
      data={data}
      config={config}
      index="question"
      title="Speed is the one thing developers doubt"
      highlight="Fast enough for my data"
      insights
      annotations={[{ type: "line", value: 50, label: "Half agree" }]}
      showExplanation
      {...props}
    />
  )
}
