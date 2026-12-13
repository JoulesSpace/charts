"use client"

import * as React from "react"
import { createColumnHelper } from "@tanstack/react-table"
import { CircleDashed, DollarSign, Shapes, Text } from "lucide-react"

import { DataTable } from "@/components/data-table/data-table"
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header"
import { DataTableSkeleton } from "@/components/data-table/data-table-skeleton"
import { DataTableToolbar } from "@/components/data-table/data-table-toolbar"
import { Badge } from "@/components/ui/badge"
import { useDataTable } from "@/hooks/use-data-table"
import { createDataTableConfig } from "@/lib/data-table-config"
import type { DataTableFeatures } from "@/lib/data-table-features"
import type { DataTableColumnConfigs } from "@/lib/data-table-types"

import {
  categories,
  type Product,
  products,
  statuses,
  toOptions,
} from "./products"

const config = createDataTableConfig({
  columns: {
    name: { variant: "text" },
    category: { variant: "select" },
    status: { variant: "select" },
    price: { variant: "number" },
  } satisfies DataTableColumnConfigs<Product>,
  defaultSorting: [{ id: "name", desc: false }],
  enableGlobalFilter: false,
})

const columnHelper = createColumnHelper<DataTableFeatures, Product>()
const priceFormat = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
})

const columns = columnHelper.columns([
  columnHelper.accessor("name", {
    size: 210,
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ cell }) => <span className="font-medium">{cell.getValue()}</span>,
    meta: { label: "Product", placeholder: "Search products...", icon: Text },
    enableHiding: false,
  }),
  columnHelper.accessor("category", {
    size: 130,
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    meta: { label: "Category", options: toOptions(categories), icon: Shapes },
  }),
  columnHelper.accessor("status", {
    size: 120,
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ cell }) => <Badge variant="outline">{cell.getValue()}</Badge>,
    meta: {
      label: "Status",
      options: toOptions(statuses),
      icon: CircleDashed,
    },
  }),
  columnHelper.accessor("price", {
    size: 100,
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ cell }) => (
      <div className="tabular-nums">
        {priceFormat.format(cell.getValue() ?? 0)}
      </div>
    ),
    meta: { label: "Price", min: 0, max: 620, unit: "$", icon: DollarSign },
  }),
  columnHelper.accessor("stock", {
    size: 90,
    header: ({ column }) => <DataTableColumnHeader column={column} />,
    cell: ({ cell }) => <div className="tabular-nums">{cell.getValue()}</div>,
    meta: { label: "Stock" },
  }),
])

function Table() {
  const { table } = useDataTable({
    config,
    data: products,
    columns,
    getRowId: (row) => row.id,
    mode: "client",
  })

  return (
    <DataTable aria-label="Products" table={table}>
      <DataTableToolbar table={table} />
    </DataTable>
  )
}

/** tablecn's data table over rows that live in the browser: sort, filter and page, no editing. */
export function DataTableDemo() {
  return (
    <div className="not-prose">
      {/* the table keeps its state in the URL, which is only known in the browser */}
      <React.Suspense
        fallback={<DataTableSkeleton columnCount={5} filterCount={3} />}
      >
        <Table />
      </React.Suspense>
    </div>
  )
}
