"use client"

import * as React from "react"
import { createColumnHelper } from "@tanstack/react-table"
import { cn } from "cn"
import { Pause, Play } from "lucide-react"

import { DataGrid } from "@/components/data-grid/data-grid"
import { Button } from "@/components/ui/button"
import { useDataGrid } from "@/hooks/use-data-grid"
import type { DataGridFeatures } from "@/lib/data-grid-features"
import type { RowUpdate } from "@/lib/data-grid-types"

type Quote = {
  symbol: string
  name: string
  price: number
  change: number
  history: number[]
  volume: number
}

const names = [
  "Aero Audio", "Nova Displays", "Pulse Keys", "Vertex Storage", "Orbit Cables",
  "Lumen Optics", "Helix Labs", "Quartz Energy", "Drift Mobility", "Cinder Foods",
  "Tidal Cloud", "Ember Games", "Fathom Bio", "Garnet Steel", "Ivory Paper",
  "Juno Travel", "Kestrel Air", "Mosaic Media", "Nimbus Data", "Onyx Mining",
  "Prism Health", "Raven Security", "Sable Finance", "Topaz Retail",
]

// The same start values on the server and in the browser; the random ticks only run in the browser.
const initialQuotes: Quote[] = names.map((name, index) => {
  const price = 20 + ((index * 73) % 280) + (index % 7) / 10
  const history = Array.from(
    { length: 24 },
    (_, step) => price * (1 + Math.sin((step + index * 3) / 3) * 0.02)
  )

  return {
    symbol: name.replace(/[^A-Z]/g, "") + name.slice(1, 3).toUpperCase(),
    name,
    price,
    change: 0,
    history,
    volume: 10_000 + ((index * 7919) % 90_000),
  }
})

const priceFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const changeFormat = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
})
const volumeFormat = new Intl.NumberFormat("en-US")

const up = "text-emerald-600 dark:text-emerald-400"
const down = "text-red-600 dark:text-red-400"

/** The price; it flashes green or red when it changes. */
function PriceCell({ value }: { value: number }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const previous = React.useRef(value)

  React.useEffect(() => {
    if (previous.current === value) return
    const rose = value > previous.current
    previous.current = value
    ref.current?.animate(
      [
        { backgroundColor: rose ? "rgb(16 185 129 / 0.35)" : "rgb(239 68 68 / 0.35)" },
        { backgroundColor: "transparent" },
      ],
      { duration: 700, easing: "ease-out" }
    )
  }, [value])

  return (
    <span className="absolute inset-0 flex items-center justify-end px-2 font-medium tabular-nums">
      <span ref={ref} className="rounded-sm px-1">
        {priceFormat.format(value)}
      </span>
    </span>
  )
}

function ChangeCell({ value }: { value: number }) {
  return (
    <span
      className={cn(
        "absolute inset-0 flex items-center justify-end px-2 tabular-nums",
        value > 0 && up,
        value < 0 && down
      )}
    >
      {changeFormat.format(value)}%
    </span>
  )
}

function TrendCell({ history, change }: { history: number[]; change: number }) {
  const min = Math.min(...history)
  const span = Math.max(...history) - min || 1
  const points = history
    .map((price, index) => `${index},${(100 - ((price - min) / span) * 100).toFixed(1)}`)
    .join(" ")

  return (
    <span className="absolute inset-x-2 inset-y-2.5 flex">
      <svg
        aria-hidden="true"
        viewBox={`0 -4 ${history.length - 1} 108`}
        preserveAspectRatio="none"
        className={cn("size-full", change < 0 ? down : up)}
      >
        <polyline
          points={points}
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  )
}

const columnHelper = createColumnHelper<DataGridFeatures, Quote>()

const columns = columnHelper.columns([
  columnHelper.accessor("symbol", {
    id: "symbol",
    header: "Symbol",
    size: 90,
    meta: { label: "Symbol", variant: "text" },
  }),
  columnHelper.accessor("name", {
    id: "name",
    header: "Company",
    size: 150,
    meta: { label: "Company", variant: "text" },
  }),
  columnHelper.accessor("price", {
    id: "price",
    header: "Price",
    size: 100,
    meta: { label: "Price" },
    cell: ({ getValue }) => <PriceCell value={getValue()} />,
  }),
  columnHelper.accessor("change", {
    id: "change",
    header: "Change",
    size: 100,
    meta: { label: "Change" },
    cell: ({ getValue }) => <ChangeCell value={getValue()} />,
  }),
  columnHelper.accessor("history", {
    id: "history",
    header: "Trend",
    size: 110,
    enableSorting: false,
    meta: { label: "Trend" },
    cell: ({ row }) => (
      <TrendCell history={row.original.history} change={row.original.change} />
    ),
  }),
  columnHelper.accessor("volume", {
    id: "volume",
    header: "Volume",
    size: 100,
    meta: { label: "Volume" },
    cell: ({ getValue }) => (
      <span className="absolute inset-0 flex items-center justify-end px-2 text-muted-foreground tabular-nums">
        {volumeFormat.format(getValue())}
      </span>
    ),
  }),
])

/** A read-only data grid whose cells change several times a second. */
export function LiveGridDemo({ height = 420 }: { height?: number }) {
  const [data, setData] = React.useState(initialQuotes)
  const [running, setRunning] = React.useState(true)

  const { table, ...dataGridProps } = useDataGrid({
    data,
    columns,
    getRowId: (row) => row.symbol,
    onDataChange: setData,
    readOnly: true,
  })

  const tableRef = React.useRef(table)
  React.useEffect(() => {
    tableRef.current = table
  }, [table])

  React.useEffect(() => {
    if (!running) return

    const interval = window.setInterval(() => {
      const updates: RowUpdate[] = []

      for (const row of tableRef.current.options.data) {
        // about a quarter of the rows move on every tick
        if (Math.random() > 0.25) continue
        const price = Math.max(1, row.price * (1 + (Math.random() - 0.5) * 0.012))
        const history = [...row.history.slice(1), price]

        updates.push({
          rowId: row.symbol,
          values: {
            price,
            change: (price / history[0] - 1) * 100,
            history,
            volume: row.volume + Math.round(Math.random() * 900),
          },
        })
      }

      // only the changed cells are patched, the rest of the grid is left alone
      tableRef.current.updateCells(updates, { batch: true })
    }, 250)

    return () => window.clearInterval(interval)
  }, [running])

  return (
    <div className="data-grid-demo not-prose flex flex-col gap-3">
      <div className="flex justify-end">
        <Button
          size="sm"
          variant="outline"
          onClick={() => setRunning((value) => !value)}
        >
          {running ? <Pause /> : <Play />}
          {running ? "Pause" : "Resume"}
        </Button>
      </div>
      <DataGrid
        {...dataGridProps}
        table={table}
        height={height}
        aria-label="Live quotes"
      />
    </div>
  )
}
