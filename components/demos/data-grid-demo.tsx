"use client"

import * as React from "react"
import { createColumnHelper } from "@tanstack/react-table"
import { Copy, Trash2 } from "lucide-react"

import { DataGrid } from "@/components/data-grid/data-grid"
import { getDataGridActionsColumn } from "@/components/data-grid/data-grid-actions-column"
import { DataGridFilterMenu } from "@/components/data-grid/data-grid-filter-menu"
import { DataGridKeyboardShortcuts } from "@/components/data-grid/data-grid-keyboard-shortcuts"
import { DataGridRowHeightMenu } from "@/components/data-grid/data-grid-row-height-menu"
import { getDataGridSelectColumn } from "@/components/data-grid/data-grid-select-column"
import { DataGridSortMenu } from "@/components/data-grid/data-grid-sort-menu"
import { DataGridViewMenu } from "@/components/data-grid/data-grid-view-menu"
import {
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { useDataGrid } from "@/hooks/use-data-grid"
import type { DataGridFeatures } from "@/lib/data-grid-features"
import { getFilterFn } from "@/lib/data-grid-filters"

import {
  categories,
  type Product,
  products,
  statuses,
  tags,
  toOptions,
} from "./products"

const columnHelper = createColumnHelper<DataGridFeatures, Product>()
export function DataGridDemo({
  toolbar = false,
  select = false,
  actions = false,
  readOnly = false,
  height = 420,
}: {
  /** Cells cannot be edited, rows cannot be added or deleted. */
  readOnly?: boolean
  /** Show the filter, sort, row height and view menus above the grid. */
  toolbar?: boolean
  /** Add the column with the row checkboxes. */
  select?: boolean
  /** Add the column with the row menu. */
  actions?: boolean
  height?: number
}) {
  const [data, setData] = React.useState(products)
  const nextId = React.useRef(products.length)
  const filterFn = React.useMemo(() => getFilterFn<Product>(), [])

  const columns = React.useMemo(
    () =>
      columnHelper.columns([
        ...(select
          ? [getDataGridSelectColumn<Product>({ enableRowMarkers: true })]
          : []),
        columnHelper.accessor("name", {
          id: "name",
          header: "Product",
          minSize: 220,
          filterFn,
          meta: { label: "Product", variant: "text" },
        }),
        columnHelper.accessor("category", {
          id: "category",
          header: "Category",
          minSize: 150,
          filterFn,
          meta: {
            label: "Category",
            variant: "select",
            options: toOptions(categories),
          },
        }),
        columnHelper.accessor("status", {
          id: "status",
          header: "Status",
          minSize: 140,
          filterFn,
          meta: {
            label: "Status",
            variant: "select",
            options: toOptions(statuses),
          },
        }),
        columnHelper.accessor("price", {
          id: "price",
          header: "Price",
          minSize: 120,
          filterFn,
          meta: {
            label: "Price",
            variant: "number",
            min: 0,
            format: {
              style: "currency",
              currency: "USD",
              maximumFractionDigits: 0,
            },
          },
        }),
        columnHelper.accessor("stock", {
          id: "stock",
          header: "Stock",
          minSize: 110,
          filterFn,
          meta: { label: "Stock", variant: "number", min: 0, step: 1 },
        }),
        columnHelper.accessor("tags", {
          id: "tags",
          header: "Tags",
          minSize: 200,
          filterFn,
          meta: {
            label: "Tags",
            variant: "multi-select",
            options: toOptions(tags),
          },
        }),
        columnHelper.accessor("launched", {
          id: "launched",
          header: "Launched",
          minSize: 150,
          filterFn,
          meta: { label: "Launched", variant: "date" },
        }),
        columnHelper.accessor("active", {
          id: "active",
          header: "Active",
          minSize: 100,
          filterFn,
          meta: { label: "Active", variant: "boolean" },
        }),
        ...(actions
          ? [
              getDataGridActionsColumn<Product>({
                actions: ({ row, table }) => (
                  <>
                    <DropdownMenuItem
                      onSelect={() =>
                        navigator.clipboard.writeText(row.original.name ?? "")
                      }
                    >
                      <Copy />
                      Copy name
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => table.deleteRows([row.id])}
                    >
                      <Trash2 />
                      Delete
                    </DropdownMenuItem>
                  </>
                ),
              }),
            ]
          : []),
      ]),
    [filterFn, select, actions]
  )

  const { table, ...dataGridProps } = useDataGrid({
    data,
    columns,
    getRowId: (row) => row.id,
    onDataChange: setData,
    createRow: () => ({ id: `product-${++nextId.current}` }),
    readOnly,
    initialState: {
      columnPinning: {
        start: select ? ["select"] : [],
        end: actions ? ["actions"] : [],
      },
    },
    enableRowDeletion: !readOnly,
    enableSearch: true,
    enablePaste: true,
  })

  return (
    <div className="data-grid-demo not-prose flex flex-col gap-3">
      {toolbar ? (
        <div
          role="toolbar"
          aria-orientation="horizontal"
          className="flex flex-wrap items-center justify-end gap-2"
        >
          <DataGridFilterMenu table={table} align="end" />
          <DataGridSortMenu table={table} align="end" />
          <DataGridRowHeightMenu table={table} align="end" />
          <DataGridViewMenu table={table} align="end" />
        </div>
      ) : null}
      <DataGridKeyboardShortcuts table={table} />
      <DataGrid
        {...dataGridProps}
        table={table}
        height={height}
        aria-label="Products"
      />
    </div>
  )
}
