"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight, GripVertical, LayoutGrid, MoveDiagonal2, Presentation, RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import {
  layoutFor,
  moveItem,
  moveStep,
  readingOrder,
  resizeItem,
  resizeStep,
  cellAt,
  sizeAt,
  toPixels,
  type DashboardLayout,
  type DashboardLayoutItem,
  type DashboardLimits,
  type DashboardRect,
  type Direction,
  type GridMetrics,
} from "@/lib/dashboard-layout"
import { cn } from "@/lib/utils"

export type { DashboardLayout } from "@/lib/dashboard-layout"

/** One card of the dashboard. Its place comes from the layout; `w`, `h`, `x`, `y` are the place before any is saved. */
export type ChartDashboardItemProps = {
  /** Names the card in the saved layout. Keep it stable. */
  id: string
  /** Names the card for the move and resize buttons and in the presentation. */
  title: string
  children: React.ReactNode
} & Partial<DashboardRect> &
  DashboardLimits

/** Marks a card of a `ChartDashboard`; the dashboard places it. */
export function ChartDashboardItem({ children }: ChartDashboardItemProps) {
  return <>{children}</>
}

/** Texts of the dashboard. `{title}`, `{x}`, `{y}`, `{w}`, `{h}`, `{n}` and `{total}` are filled in. */
export type ChartDashboardLabels = {
  edit: string
  done: string
  reset: string
  present: string
  move: string
  resize: string
  moved: string
  previous: string
  next: string
  counter: string
  presentation: string
  presentationHint: string
}

export const defaultDashboardLabels: ChartDashboardLabels = {
  edit: "Edit layout",
  done: "Done",
  reset: "Reset layout",
  present: "Present",
  move: "Move {title}. Arrow keys move it, Shift and arrow keys change its size.",
  resize: "Resize {title}. Arrow keys change its size.",
  moved: "{title}: column {x}, row {y}, {w} columns wide, {h} rows high.",
  previous: "Previous card",
  next: "Next card",
  counter: "{n} of {total}",
  presentation: "Presentation",
  presentationHint: "Arrow keys go to the previous and next card, Escape ends.",
}

export type ChartDashboardProps = {
  /** `ChartDashboardItem`s, each around one card (usually a `ChartCard`). */
  children: React.ReactNode
  /** The layout, controlled. With `onLayoutChange`. */
  layout?: DashboardLayout | null
  /** The layout to start with, for example one read from storage with `parseLayout`. */
  defaultLayout?: DashboardLayout | null
  /** Called with the new layout after every move or resize: store it as JSON. */
  onLayoutChange?: (layout: DashboardLayout) => void
  /** Columns of the grid. Default 12. */
  columns?: number
  /** Height of one row in px. Default 64. */
  rowHeight?: number
  /** Space between cards in px. Default 16. */
  gap?: number
  /** Width of the dashboard's own box in px below which the cards stack in one column. Default 640. */
  breakpoint?: number
  /** Show the buttons to edit the layout. Default true. */
  editable?: boolean
  /** Show the button for the presentation (one card at a time, full screen). Default true. */
  presentable?: boolean
  /** Content at the start of the bar above the grid, for example `ChartFilterChips`. */
  toolbar?: React.ReactNode
  labels?: Partial<ChartDashboardLabels>
  className?: string
}

const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match))

const keyDirections: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
}

/** The width of an element, kept up to date. */
function useWidth<T extends HTMLElement>(): [(element: T | null) => void, number] {
  const [element, setElement] = React.useState<T | null>(null)
  const [width, setWidth] = React.useState(0)
  React.useLayoutEffect(() => {
    if (!element) return
    const read = () => setWidth(element.getBoundingClientRect().width)
    read()
    const observer = new ResizeObserver(read)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])
  return [setElement, width]
}

type Drag = {
  id: string
  kind: "move" | "resize"
  pointer: number
  startX: number
  startY: number
  start: { left: number; top: number; width: number; height: number }
  base: DashboardLayoutItem[]
}

// cards fill their cell in the grid: the chart grows with the card instead of keeping its own aspect ratio
const fillStyles = `
[data-slot="chart-dashboard"][data-mode="grid"] [data-slot="chart-dashboard-item"] > [data-slot="chart-card"] { height: 100%; }
[data-slot="chart-dashboard"][data-mode="grid"] [data-slot="chart-card-body"],
[data-slot="chart-dashboard"][data-mode="grid"] [data-slot="chart-card-body"] > div:not([hidden]),
[data-slot="chart-dashboard"][data-mode="grid"] [data-slot="chart-card-body"] [data-slot="chart-frame"] { display: flex; flex-direction: column; flex: 1 1 0; min-height: 0; }
[data-slot="chart-dashboard"][data-mode="grid"] [data-slot="chart-card-body"] [data-slot="chart"],
[data-slot="chart-dashboard"][data-mode="grid"] [data-slot="chart-card-body"] [data-slot="chart-skeleton"] { aspect-ratio: auto; flex: 1 1 0; min-height: 0; max-height: none; height: auto; }
[data-slot="chart-dashboard"][data-mode="grid"] [data-slot="chart-card-body"] [data-slot="chart-data"] { max-height: none; flex: 1 1 0; min-height: 0; }
`

/**
 * Chart cards on a grid: drag a card by its handle and resize it from its corner (or with the arrow keys), save
 * the layout as versioned JSON, and show the cards one by one in a presentation. Below `breakpoint` (the
 * dashboard's own width, not the window's) the cards stack in one column in reading order.
 */
export function ChartDashboard({
  children,
  layout: controlled,
  defaultLayout,
  onLayoutChange,
  columns = 12,
  rowHeight = 64,
  gap = 16,
  breakpoint = 640,
  editable = true,
  presentable = true,
  toolbar,
  labels: ownLabels,
  className,
}: ChartDashboardProps) {
  const labels = { ...defaultDashboardLabels, ...ownLabels }
  const cards = React.Children.toArray(children).filter((child): child is React.ReactElement<ChartDashboardItemProps> =>
    React.isValidElement<ChartDashboardItemProps>(child) && typeof child.props.id === "string"
  )
  const byId = new Map(cards.map((card) => [card.props.id, card.props]))
  const ids = cards.map((card) => card.props.id)
  const sizes = Object.fromEntries(
    cards.map(({ props }) => [props.id, { x: props.x, y: props.y, w: props.w, h: props.h, minW: props.minW, minH: props.minH, maxW: props.maxW, maxH: props.maxH }])
  )
  const idsKey = ids.join("\u0000")

  const [own, setOwn] = React.useState<DashboardLayout | null>(defaultLayout ?? null)
  const saved = controlled !== undefined ? controlled : own
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layout = React.useMemo(() => layoutFor(saved, ids, columns, sizes), [saved, idsKey, columns])
  const initial = React.useMemo(
    () => layoutFor(defaultLayout ?? null, ids, columns, sizes),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [defaultLayout, idsKey, columns]
  )

  const [preview, setPreview] = React.useState<DashboardLayoutItem[] | null>(null)
  const items = preview ?? layout.items
  const [drag, setDrag] = React.useState<Drag | null>(null)
  const [offset, setOffset] = React.useState({ x: 0, y: 0 })
  const [editing, setEditing] = React.useState(false)
  const [live, setLive] = React.useState("")
  const [root, width] = useWidth<HTMLDivElement>()
  const [grid, gridWidth] = useWidth<HTMLDivElement>()
  const stacked = width > 0 && width < breakpoint
  const metrics: GridMetrics = { width: gridWidth, columns, rowHeight, gap }
  const handles = React.useRef(new Map<string, HTMLButtonElement | null>())
  const refocus = React.useRef<string | null>(null)

  const commit = (next: readonly DashboardLayoutItem[]) => {
    const value: DashboardLayout = { ...layout, items: [...next] }
    if (controlled === undefined) setOwn(value)
    onLayoutChange?.(value)
  }

  const describe = (id: string, next: readonly DashboardLayoutItem[]) => {
    const item = next.find((entry) => entry.id === id)
    if (!item) return
    setLive(fill(labels.moved, { title: byId.get(id)?.title ?? id, x: item.x + 1, y: item.y + 1, w: item.w, h: item.h }))
  }

  // keyboard moves change the order of the cards in the page; keep the focus on the button that was used
  React.useLayoutEffect(() => {
    if (!refocus.current) return
    handles.current.get(refocus.current)?.focus()
    refocus.current = null
  })

  const onHandleKey = (id: string, kind: "move" | "resize") => (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const direction = keyDirections[event.key]
    if (!direction) return
    event.preventDefault()
    const resize = kind === "resize" || event.shiftKey
    const next = resize ? resizeStep(items, id, direction, columns, byId.get(id)) : moveStep(items, id, direction, columns)
    if (next === items) return
    refocus.current = `${id}:${kind}`
    commit(next)
    describe(id, next)
  }

  const onPointerDown = (id: string, kind: "move" | "resize") => (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    const item = items.find((entry) => entry.id === id)
    if (!item) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({
      id,
      kind,
      pointer: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      start: toPixels(item, metrics),
      base: items,
    })
    setOffset({ x: 0, y: 0 })
  }

  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag || event.pointerId !== drag.pointer) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (drag.kind === "move") {
      const left = drag.start.left + dx
      const top = drag.start.top + dy
      const cell = cellAt(left, top, metrics)
      const next = moveItem(drag.base, drag.id, cell.x, cell.y, columns)
      const placed = next.find((entry) => entry.id === drag.id)!
      const at = toPixels(placed, metrics)
      setPreview(next)
      // the card follows the pointer; the others make room cell by cell
      setOffset({ x: left - at.left, y: top - at.top })
    } else {
      const size = sizeAt(drag.start.width + dx, drag.start.height + dy, metrics)
      setPreview(resizeItem(drag.base, drag.id, size.w, size.h, columns, byId.get(drag.id)))
    }
  }

  const endDrag = (keep: boolean) => {
    if (!drag) return
    if (keep && preview) {
      commit(preview)
      describe(drag.id, preview)
    }
    setPreview(null)
    setDrag(null)
    setOffset({ x: 0, y: 0 })
  }

  // presentation: one card at a time
  const [presenting, setPresenting] = React.useState<number | null>(null)
  const ordered = readingOrder(items)
  const presentOrder = ordered.map((item) => byId.get(item.id)).filter((card): card is ChartDashboardItemProps => Boolean(card))
  const total = presentOrder.length
  const showing = presenting === null ? null : presentOrder[Math.min(presenting, total - 1)]
  const changed = JSON.stringify(layout.items) !== JSON.stringify(initial.items)

  return (
    <div
      ref={root}
      data-slot="chart-dashboard"
      data-mode={stacked ? "stack" : "grid"}
      data-editing={editing && !stacked ? "" : undefined}
      className={cn("flex min-w-0 flex-col gap-3", className)}
    >
      <style>{fillStyles}</style>
      {toolbar || (editable && !stacked) || presentable ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 flex-1">{toolbar}</div>
          <div className="flex flex-wrap items-center gap-1">
            {editable && !stacked && editing && changed ? (
              <Button variant="ghost" size="sm" onClick={() => (commit(initial.items), setLive(labels.reset))}>
                <RotateCcw aria-hidden />
                {labels.reset}
              </Button>
            ) : null}
            {editable && !stacked ? (
              <Button
                variant={editing ? "default" : "outline"}
                size="sm"
                aria-pressed={editing}
                onClick={() => setEditing((value) => !value)}
              >
                <LayoutGrid aria-hidden />
                {editing ? labels.done : labels.edit}
              </Button>
            ) : null}
            {presentable && total > 0 ? (
              <Button variant="outline" size="sm" onClick={() => setPresenting(0)}>
                <Presentation aria-hidden />
                {labels.present}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {stacked ? (
        <div className="flex min-w-0 flex-col" style={{ gap }}>
          {ordered.map((item) => (
            <div key={item.id} data-slot="chart-dashboard-item" className="min-w-0">
              {byId.get(item.id)?.children}
            </div>
          ))}
        </div>
      ) : (
        <div
          ref={grid}
          data-slot="chart-dashboard-grid"
          className="relative grid min-w-0"
          style={{
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
            gridAutoRows: rowHeight,
            gap,
          }}
        >
          {ordered.map((item) => {
            const card = byId.get(item.id)!
            const dragging = drag?.id === item.id
            const title = card.title
            return (
              <div
                key={item.id}
                data-slot="chart-dashboard-item"
                data-dragging={dragging ? "" : undefined}
                className={cn(
                  "relative min-h-0 min-w-0 [&>*]:min-h-0",
                  editing && "rounded-xl outline-2 outline-offset-2 outline-dashed outline-border",
                  dragging && "z-20 opacity-90 shadow-lg outline-primary"
                )}
                style={{
                  gridColumn: `${item.x + 1} / span ${item.w}`,
                  gridRow: `${item.y + 1} / span ${item.h}`,
                  transform: dragging && drag?.kind === "move" ? `translate(${offset.x}px, ${offset.y}px)` : undefined,
                }}
              >
                {card.children}
                {editing ? (
                  <>
                    <button
                      type="button"
                      ref={(element) => {
                        handles.current.set(`${item.id}:move`, element)
                      }}
                      aria-label={fill(labels.move, { title })}
                      title={fill(labels.move, { title })}
                      onPointerDown={onPointerDown(item.id, "move")}
                      onPointerMove={onPointerMove}
                      onPointerUp={() => endDrag(true)}
                      onPointerCancel={() => endDrag(false)}
                      onKeyDown={(event) => (event.key === "Escape" && drag ? endDrag(false) : onHandleKey(item.id, "move")(event))}
                      data-slot="chart-dashboard-move"
                      className="absolute top-2 left-1/2 z-10 inline-flex h-7 w-12 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm after:absolute after:-inset-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:cursor-grabbing"
                    >
                      <GripVertical className="size-4 rotate-90" aria-hidden />
                    </button>
                    <button
                      type="button"
                      ref={(element) => {
                        handles.current.set(`${item.id}:resize`, element)
                      }}
                      aria-label={fill(labels.resize, { title })}
                      title={fill(labels.resize, { title })}
                      onPointerDown={onPointerDown(item.id, "resize")}
                      onPointerMove={onPointerMove}
                      onPointerUp={() => endDrag(true)}
                      onPointerCancel={() => endDrag(false)}
                      onKeyDown={(event) => (event.key === "Escape" && drag ? endDrag(false) : onHandleKey(item.id, "resize")(event))}
                      data-slot="chart-dashboard-resize"
                      className="absolute right-1 bottom-1 z-10 inline-flex size-7 cursor-nwse-resize touch-none items-center justify-center rounded-full border bg-background text-muted-foreground shadow-sm after:absolute after:-inset-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <MoveDiagonal2 className="size-3.5" aria-hidden />
                    </button>
                  </>
                ) : null}
              </div>
            )
          })}
        </div>
      )}

      <div aria-live="polite" aria-atomic className="sr-only">
        {live}
      </div>

      <Dialog open={showing !== null} onOpenChange={(open) => (open ? undefined : setPresenting(null))}>
        <DialogContent
          data-slot="chart-dashboard-presentation"
          className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-4 rounded-none p-4 ring-0 sm:max-w-none sm:p-8"
          onKeyDown={(event) => {
            if (presenting === null || (event.key !== "ArrowRight" && event.key !== "ArrowLeft")) return
            if ((event.target as HTMLElement).closest("[role=toolbar],[role=menu],table")) return
            event.preventDefault()
            setPresenting((presenting + (event.key === "ArrowRight" ? 1 : total - 1)) % total)
          }}
        >
          <div className="flex items-center gap-2 pr-10">
            <DialogTitle className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
              {labels.presentation}: {showing?.title}
            </DialogTitle>
            <DialogDescription className="sr-only">{labels.presentationHint}</DialogDescription>
            {total > 1 ? (
              <>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={labels.previous}
                  title={labels.previous}
                  onClick={() => setPresenting(((presenting ?? 0) + total - 1) % total)}
                >
                  <ChevronLeft aria-hidden />
                </Button>
                <span className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
                  {fill(labels.counter, { n: (presenting ?? 0) + 1, total })}
                </span>
                <Button
                  variant="outline"
                  size="icon-sm"
                  aria-label={labels.next}
                  title={labels.next}
                  onClick={() => setPresenting(((presenting ?? 0) + 1) % total)}
                >
                  <ChevronRight aria-hidden />
                </Button>
              </>
            ) : null}
          </div>
          <div
            key={showing?.id}
            data-slot="chart-dashboard-slide"
            className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col justify-center overflow-auto [&_[data-slot=chart]]:max-h-[calc(100dvh-14rem)]"
          >
            {showing?.children}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
