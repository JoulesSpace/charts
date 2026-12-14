"use client"

import * as React from "react"
import { Link } from "lucide-react"

import { ChartToolbar, type ChartToolbarProps } from "@/components/charts/chart-toolbar"
import { LineChart } from "@/components/charts/line-chart"
import { type ChartConfig } from "@/components/ui/chart"

// made-up numbers for the example
export const sample = [
  { week: "W1", orders: 420 },
  { week: "W2", orders: 465 },
  { week: "W3", orders: 440 },
  { week: "W4", orders: 512 },
  { week: "W5", orders: 590 },
  { week: "W6", orders: 574 },
  { week: "W7", orders: 648 },
]

const config = {
  orders: { label: "Orders", color: "var(--chart-1)" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

function OrdersChart({ data, ...props }: Partial<ChartToolbarProps> & { data: Row[] }) {
  const chart = React.useRef<HTMLDivElement>(null)

  return (
    <div ref={chart} className="flex flex-col gap-2 bg-background">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p data-slot="chart-title" className="font-semibold">Orders grow every second week</p>
          <p data-slot="chart-source" className="text-xs text-muted-foreground">Source: sample data</p>
        </div>
        <ChartToolbar
          target={chart}
          data={data}
          // no full screen here, and one action of our own
          actions={(actions) => [
            ...actions.filter((action) => action.id !== "fullscreen"),
            {
              id: "link",
              label: "Copy link to this chart",
              icon: <Link />,
              onSelect: () => navigator.clipboard.writeText(window.location.href),
            },
          ]}
          {...props}
        />
      </div>
      <LineChart data={data} config={config} index="week" showValueAxis />
    </div>
  )
}

/** The toolbar on its own, next to any chart: one built-in action removed, one added. */
export function ChartToolbarDemo({ data = sample, ...props }: Partial<ChartToolbarProps> & { data?: Row[] }) {
  return <OrdersChart data={data} {...props} />
}
