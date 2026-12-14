import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
  cellAt,
  collides,
  compact,
  layoutFor,
  moveItem,
  moveStep,
  parseLayout,
  readingOrder,
  resizeItem,
  resizeStep,
  sizeAt,
  toPixels,
  type DashboardLayoutItem,
} from "@/lib/dashboard-layout"

const items: DashboardLayoutItem[] = [
  { id: "a", x: 0, y: 0, w: 6, h: 4 },
  { id: "b", x: 6, y: 0, w: 6, h: 4 },
  { id: "c", x: 0, y: 4, w: 12, h: 3 },
]

const noOverlap = (list: DashboardLayoutItem[]) =>
  list.every((item, i) => list.every((other, j) => i === j || !collides(item, other)))

describe("compact", () => {
  test("cards float up into holes", () => {
    const packed = compact([{ id: "a", x: 0, y: 5, w: 4, h: 2 }], 12)
    assert.equal(packed[0].y, 0)
  })

  test("overlapping cards go below each other", () => {
    const packed = compact(
      [
        { id: "a", x: 0, y: 0, w: 6, h: 2 },
        { id: "b", x: 3, y: 0, w: 6, h: 2 },
      ],
      12
    )
    assert.ok(noOverlap(packed))
  })
})

describe("move and resize", () => {
  test("moving a card onto the row of another swaps them", () => {
    const next = moveItem(items, "b", 0, 0, 12)
    assert.deepEqual(
      readingOrder(next).map((item) => item.id),
      ["b", "a", "c"]
    )
    assert.ok(noOverlap(next))
  })

  test("cards of different widths swap when the other one fits into the free place", () => {
    const next = moveItem(
      [
        { id: "wide", x: 0, y: 0, w: 7, h: 6 },
        { id: "narrow", x: 7, y: 0, w: 5, h: 6 },
      ],
      "narrow",
      0,
      0,
      12
    )
    assert.deepEqual(
      next.map(({ id, x, y }) => [id, x, y]),
      [
        ["wide", 5, 0],
        ["narrow", 0, 0],
      ]
    )
  })

  test("a card stays inside the columns", () => {
    const next = moveItem(items, "a", 20, 0, 12)
    const a = next.find((item) => item.id === "a")!
    assert.equal(a.x + a.w <= 12, true)
  })

  test("resizing keeps limits and pushes others down", () => {
    const next = resizeItem(items, "a", 1, 6, 12, { minW: 3 })
    const a = next.find((item) => item.id === "a")!
    assert.equal(a.w, 3)
    assert.equal(a.h, 6)
    assert.ok(noOverlap(next))
  })

  test("keyboard steps change the layout or return the same array", () => {
    const right = moveStep(items, "c", "right", 12)
    assert.equal(right, items)
    const down = moveStep(items, "a", "down", 12)
    assert.notEqual(down, items)
    assert.ok(noOverlap([...down]))
    const wider = resizeStep(items, "a", "right", 12)
    assert.equal(wider.find((item) => item.id === "a")!.w, 7)
    const tooNarrow = resizeStep([{ id: "x", x: 0, y: 0, w: 2, h: 2 }], "x", "left", 12, { minW: 2 })
    assert.equal(tooNarrow.length, 1)
    assert.equal(tooNarrow[0].w, 2)
  })
})

describe("pixels and cells", () => {
  const metrics = { width: 1180, columns: 12, rowHeight: 60, gap: 20 }

  test("a card's pixels map back to its cell and size", () => {
    const rect = { x: 3, y: 2, w: 4, h: 3 }
    const px = toPixels(rect, metrics)
    assert.deepEqual(cellAt(px.left, px.top, metrics), { x: 3, y: 2 })
    assert.deepEqual(sizeAt(px.width, px.height, metrics), { w: 4, h: 3 })
  })
})

describe("saved layouts", () => {
  test("layoutFor keeps saved places, drops unknown cards and places new ones", () => {
    const layout = layoutFor({ version: 1, columns: 12, items: [...items, { id: "gone", x: 0, y: 9, w: 3, h: 3 }] }, [
      "a",
      "b",
      "c",
      "d",
    ])
    assert.deepEqual(
      layout.items.map((item) => item.id),
      ["a", "b", "c", "d"]
    )
    assert.deepEqual(layout.items.slice(0, 3), items)
    const d = layout.items[3]
    assert.equal(d.y, 7)
    assert.ok(noOverlap(layout.items))
  })

  test("layoutFor starts over when the columns differ", () => {
    const layout = layoutFor({ version: 1, columns: 6, items }, ["a", "b"], 12)
    assert.deepEqual(
      layout.items.map(({ x, y }) => [x, y]),
      [
        [0, 0],
        [6, 0],
      ]
    )
  })

  test("parseLayout reads JSON text and objects, and rejects other versions", () => {
    const layout = { version: 1, columns: 12, items }
    assert.deepEqual(parseLayout(JSON.stringify(layout)), layout)
    assert.equal(parseLayout({ version: 2, columns: 12, items }), null)
    assert.equal(parseLayout("not json"), null)
    assert.equal(parseLayout(null), null)
  })

  test("parseLayout drops broken cards and duplicates and resolves overlaps", () => {
    const parsed = parseLayout({
      version: 1,
      items: [
        { id: "a", x: 0, y: 0, w: 6, h: 4 },
        { id: "a", x: 6, y: 0, w: 6, h: 4 },
        { id: "b", x: 0, y: 0, w: 6, h: 4 },
        { id: "c", x: "1", y: 0, w: 2, h: 2 },
      ],
    })!
    assert.equal(parsed.columns, 12)
    assert.deepEqual(
      parsed.items.map((item) => item.id),
      ["a", "b"]
    )
    assert.ok(noOverlap(parsed.items))
  })
})
