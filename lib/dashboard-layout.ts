// The layout of a chart dashboard as plain JSON, and pure helpers to move and resize its cards (no React, no DOM),
// so an app can store, migrate and test it.
//
// A layout has a version and one place per card on a grid of `columns` columns (x, y, w, h in cells, from the top
// left, counted from 0). The helpers keep three rules:
// - no two cards share a cell;
// - every card floats up as far as it can, so there are no holes above a card;
// - sizes stay within their limits and every card stays inside the columns.
// Moving places the card at its target and packs the rest again, so moving a card onto the row of another one
// lets them swap.

export const DASHBOARD_LAYOUT_VERSION = 1

/** Place and size of one card in grid cells. */
export type DashboardRect = { x: number; y: number; w: number; h: number }

/** One card on the grid. */
export type DashboardLayoutItem = DashboardRect & { id: string }

/** A saved layout. Store it as JSON; `parseLayout` reads it back, also from older or broken input. */
export type DashboardLayout = {
  version: typeof DASHBOARD_LAYOUT_VERSION
  /** Columns of the grid. Default 12. */
  columns: number
  items: DashboardLayoutItem[]
}

/** Size limits of a card, in cells. */
export type DashboardLimits = { minW?: number; minH?: number; maxW?: number; maxH?: number }

export type Direction = "up" | "down" | "left" | "right"

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

/** True when two rects share at least one cell. */
export function collides(a: DashboardRect, b: DashboardRect) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
}

/** The rows a layout uses. */
export function bottom(items: readonly DashboardRect[]) {
  return items.reduce((most, item) => Math.max(most, item.y + item.h), 0)
}

/** Whole cells, the size within its limits, the card inside the columns. */
export function clampItem<T extends DashboardLayoutItem>(item: T, columns: number, limits: DashboardLimits = {}): T {
  const maxW = clamp(limits.maxW ?? columns, 1, columns)
  const minW = clamp(limits.minW ?? 1, 1, maxW)
  const maxH = Math.max(1, limits.maxH ?? Infinity)
  const minH = clamp(limits.minH ?? 1, 1, maxH)
  const w = clamp(Math.round(item.w) || minW, minW, maxW)
  const h = clamp(Math.round(item.h) || minH, minH, maxH)
  return { ...item, w, h, x: clamp(Math.round(item.x) || 0, 0, columns - w), y: Math.max(0, Math.round(item.y) || 0) }
}

/** Reading order: top to bottom, then left to right. Also the order on a phone and for the Tab key. */
export function readingOrder<T extends DashboardLayoutItem>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => a.y - b.y || a.x - b.x || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}

/**
 * Packs the cards: in reading order every card floats up until it touches one placed before it, and goes below
 * any it overlaps. `first` wins its row (the card someone just moved). Keeps the order of the array.
 */
export function compact<T extends DashboardLayoutItem>(items: readonly T[], columns: number, first?: string): T[] {
  const order = items
    .map((item) => clampItem(item, columns))
    .sort(
      (a, b) =>
        a.y - b.y || (a.id === first ? -1 : b.id === first ? 1 : 0) || a.x - b.x || (a.id < b.id ? -1 : 1)
    )
  const placed: T[] = []
  for (const item of order) {
    let y = item.y
    while (y > 0 && !placed.some((other) => collides(other, { ...item, y: y - 1 }))) y--
    for (let hits = placed.filter((other) => collides(other, { ...item, y })); hits.length; hits = placed.filter((other) => collides(other, { ...item, y }))) {
      y = Math.max(...hits.map((hit) => hit.y + hit.h))
    }
    placed.push({ ...item, y })
  }
  const byId = new Map(placed.map((item) => [item.id, item]))
  return items.map((item) => byId.get(item.id)!)
}

/**
 * Places card `id` at (x, y) and packs the rest. When it lands on exactly one card and that card fits into the
 * place it left, the two swap; otherwise the others make room below.
 */
export function moveItem<T extends DashboardLayoutItem>(items: readonly T[], id: string, x: number, y: number, columns: number): T[] {
  const moving = items.find((item) => item.id === id)
  if (!moving) return [...items]
  const target = clampItem({ ...moving, x, y }, columns)
  const others = items.filter((item) => item.id !== id)
  const hits = others.filter((item) => collides(item, target))
  let swapped: T | null = null
  if (hits.length === 1) {
    const candidate = clampItem({ ...hits[0], x: moving.x, y: moving.y }, columns)
    const free = !collides(candidate, target) && others.every((item) => item === hits[0] || !collides(item, candidate))
    if (free) swapped = candidate
  }
  return compact(
    items.map((item) => (item.id === id ? target : swapped && item.id === swapped.id ? swapped : item)),
    columns,
    id
  )
}

/** Gives card `id` the size w x h within its limits and packs the rest. */
export function resizeItem<T extends DashboardLayoutItem>(
  items: readonly T[],
  id: string,
  w: number,
  h: number,
  columns: number,
  limits: DashboardLimits = {}
): T[] {
  return compact(
    items.map((item) =>
      item.id === id ? clampItem({ ...item, w: Math.min(w, columns - item.x), h }, columns, limits) : item
    ),
    columns,
    id
  )
}

const same = (a: readonly DashboardLayoutItem[], b: readonly DashboardLayoutItem[]) =>
  a.length === b.length &&
  a.every((item, position) => {
    const other = b[position]
    return item.id === other.id && item.x === other.x && item.y === other.y && item.w === other.w && item.h === other.h
  })

/**
 * One keyboard step: moves card `id` one cell in `direction`. Packing can undo a single cell (moving down into a
 * hole that closes again), so it tries the next cell until the layout changes or the edge is reached. Returns the
 * same array when nothing can change.
 */
export function moveStep<T extends DashboardLayoutItem>(items: readonly T[], id: string, direction: Direction, columns: number): readonly T[] {
  const item = items.find((entry) => entry.id === id)
  if (!item) return items
  const tries: [number, number][] = []
  if (direction === "left") for (let x = item.x - 1; x >= 0; x--) tries.push([x, item.y])
  if (direction === "right") for (let x = item.x + 1; x <= columns - item.w; x++) tries.push([x, item.y])
  if (direction === "up") for (let y = item.y - 1; y >= 0; y--) tries.push([item.x, y])
  if (direction === "down") for (let y = item.y + 1; y <= bottom(items); y++) tries.push([item.x, y])
  for (const [x, y] of tries) {
    const next = moveItem(items, id, x, y, columns)
    if (!same(next, items)) return next
  }
  return items
}

/** One keyboard resize step: right and left change the width, down and up the height, by one cell. */
export function resizeStep<T extends DashboardLayoutItem>(
  items: readonly T[],
  id: string,
  direction: Direction,
  columns: number,
  limits: DashboardLimits = {}
): readonly T[] {
  const item = items.find((entry) => entry.id === id)
  if (!item) return items
  const dw = direction === "right" ? 1 : direction === "left" ? -1 : 0
  const dh = direction === "down" ? 1 : direction === "up" ? -1 : 0
  const next = resizeItem(items, id, item.w + dw, item.h + dh, columns, limits)
  return same(next, items) ? items : next
}

/** Size of the grid in px, to turn pointer positions into cells. */
export type GridMetrics = { width: number; columns: number; rowHeight: number; gap: number }

const columnWidth = ({ width, columns, gap }: GridMetrics) => Math.max(0, (width - gap * (columns - 1)) / columns)

/** The cell nearest to a px position (the top left of a dragged card, relative to the grid). */
export function cellAt(left: number, top: number, metrics: GridMetrics) {
  return {
    x: Math.round(left / (columnWidth(metrics) + metrics.gap)),
    y: Math.max(0, Math.round(top / (metrics.rowHeight + metrics.gap))),
  }
}

/** The size in cells nearest to a px size (while resizing from the corner). */
export function sizeAt(width: number, height: number, metrics: GridMetrics) {
  return {
    w: Math.max(1, Math.round((width + metrics.gap) / (columnWidth(metrics) + metrics.gap))),
    h: Math.max(1, Math.round((height + metrics.gap) / (metrics.rowHeight + metrics.gap))),
  }
}

/** The px rect of a card, relative to the grid. */
export function toPixels(rect: DashboardRect, metrics: GridMetrics) {
  const width = columnWidth(metrics)
  return {
    left: rect.x * (width + metrics.gap),
    top: rect.y * (metrics.rowHeight + metrics.gap),
    width: rect.w * width + (rect.w - 1) * metrics.gap,
    height: rect.h * metrics.rowHeight + (rect.h - 1) * metrics.gap,
  }
}

/**
 * The layout for a set of cards: the saved places of the cards that exist, packed; cards without a place go
 * below, `w` x `h` each (default half the width, 4 rows), side by side where they fit.
 */
export function layoutFor(
  layout: DashboardLayout | null | undefined,
  ids: readonly string[],
  columns = layout?.columns ?? 12,
  sizes: Record<string, Partial<DashboardRect> & DashboardLimits> = {}
): DashboardLayout {
  const wanted = new Set(ids)
  const kept = (layout?.columns === columns ? layout.items : []).filter((item) => wanted.has(item.id))
  const known = new Set(kept.map((item) => item.id))
  const placed: DashboardLayoutItem[] = kept.map((item) => clampItem(item, columns, sizes[item.id]))
  for (const id of ids) {
    if (known.has(id)) continue
    known.add(id)
    const size = sizes[id] ?? {}
    const item = clampItem(
      { id, x: size.x ?? 0, y: size.y ?? 0, w: size.w ?? Math.ceil(columns / 2), h: size.h ?? 4 },
      columns,
      size
    )
    // the first free spot from the top, so new cards fill gaps before they start a new row
    let spot: DashboardRect | null = size.x !== undefined && size.y !== undefined ? item : null
    for (let y = 0; !spot; y++) {
      for (let x = 0; x <= columns - item.w && !spot; x++) {
        if (!placed.some((other) => collides(other, { ...item, x, y }))) spot = { ...item, x, y }
      }
    }
    placed.push({ ...item, ...spot })
  }
  return { version: DASHBOARD_LAYOUT_VERSION, columns, items: compact(placed, columns) }
}

/**
 * A layout from outside (storage, a URL, an older version) as a valid layout: cards with broken places are left
 * out, duplicates dropped, overlaps resolved. Anything that is not a layout of this version gives `null`.
 */
export function parseLayout(input: unknown): DashboardLayout | null {
  let value = input
  if (typeof value === "string") {
    try {
      value = JSON.parse(value)
    } catch {
      return null
    }
  }
  if (!value || typeof value !== "object") return null
  const raw = value as Partial<DashboardLayout>
  if (raw.version !== DASHBOARD_LAYOUT_VERSION || !Array.isArray(raw.items)) return null
  const columns = typeof raw.columns === "number" && raw.columns >= 1 && raw.columns <= 48 ? Math.round(raw.columns) : 12
  const seen = new Set<string>()
  const items = raw.items.filter(
    (item): item is DashboardLayoutItem =>
      !!item &&
      typeof item.id === "string" &&
      [item.x, item.y, item.w, item.h].every((number) => typeof number === "number" && Number.isFinite(number)) &&
      (seen.has(item.id) ? false : (seen.add(item.id), true))
  )
  return {
    version: DASHBOARD_LAYOUT_VERSION,
    columns,
    items: compact(
      items.map(({ id, x, y, w, h }) => ({ id, x, y, w, h })),
      columns
    ),
  }
}
