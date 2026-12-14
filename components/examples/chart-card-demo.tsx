"use client"

import { BarChart } from "@/components/charts/bar-chart"
import { ChartCard, type ChartCardProps } from "@/components/charts/chart-card"
import { type ChartConfig } from "@/components/ui/chart"
import { DropdownMenuItem } from "@/components/ui/dropdown-menu"

// made-up numbers for the example
export const sample = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 205, mobile: 120 },
  { month: "Mar", desktop: 197, mobile: 160 },
  { month: "Apr", desktop: 173, mobile: 190 },
  { month: "May", desktop: 209, mobile: 230 },
  { month: "Jun", desktop: 214, mobile: 262 },
]

const config = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", color: "var(--chart-2)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A chart in a card: title, source, toolbar (download, copy, data, full screen) and an actions menu. */
export function ChartCardDemo({ data = sample, ...props }: Partial<Omit<ChartCardProps, "data">> & { data?: Row[] }) {
  return (
    <ChartCard
      title="Mobile overtook desktop in April"
      subtitle="Visitors per month, in thousands"
      source="Source: sample data, made up for this example"
      menu={
        <>
          <DropdownMenuItem>Open report</DropdownMenuItem>
          <DropdownMenuItem>Add to dashboard</DropdownMenuItem>
        </>
      }
      {...props}
    >
      <BarChart data={data} config={config} index="month" showLegend showValueAxis />
    </ChartCard>
  )
}
