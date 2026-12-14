// The callout layout: labels that cover no other label, keep off the data, stay inside the plot and get leader
// lines that do not cross; the same input always gives the same layout. Plus text measuring and wrapping.
import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import {
  estimateTextWidth,
  isAnnotation,
  nearestPoint,
  overlapArea,
  placeCallouts,
  segmentsCross,
  wrapText,
  type CalloutInput,
  type CalloutPlacement,
  type Rect,
} from "@/lib/core/annotations"

const bounds: Rect = { x: 0, y: 0, width: 480, height: 240 }
const box = (placed: CalloutPlacement): Rect => ({ x: placed.x, y: placed.y, width: placed.width, height: placed.height })
const inside = (rect: Rect, outer: Rect) =>
  rect.x >= outer.x - 0.001 &&
  rect.y >= outer.y - 0.001 &&
  rect.x + rect.width <= outer.x + outer.width + 0.001 &&
  rect.y + rect.height <= outer.y + outer.height + 0.001

describe("geometry helpers", () => {
  it("measures the overlap of two rectangles", () => {
    assert.equal(overlapArea({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 10, height: 10 }), 25)
    assert.equal(overlapArea({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 0, width: 10, height: 10 }), 0)
  })

  it("finds crossing segments, not touching or parallel ones", () => {
    assert.equal(segmentsCross({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 10, y: 0 }), true)
    assert.equal(segmentsCross({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 5 }, { x: 10, y: 5 }), false)
    assert.equal(segmentsCross({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }), false)
  })

  it("finds the point of a rectangle nearest to a point", () => {
    assert.deepEqual(nearestPoint({ x: 10, y: 10, width: 20, height: 10 }, { x: 0, y: 15 }), { x: 10, y: 15 })
    assert.deepEqual(nearestPoint({ x: 10, y: 10, width: 20, height: 10 }, { x: 40, y: 0 }), { x: 30, y: 10 })
  })
})

describe("placeCallouts", () => {
  const cluster: CalloutInput[] = [
    { id: "a", anchor: { x: 200, y: 120 }, width: 80, height: 18 },
    { id: "b", anchor: { x: 210, y: 118 }, width: 90, height: 18 },
    { id: "c", anchor: { x: 220, y: 126 }, width: 70, height: 18 },
    { id: "d", anchor: { x: 205, y: 130 }, width: 60, height: 32 },
    { id: "e", anchor: { x: 215, y: 112 }, width: 100, height: 18 },
  ]

  it("places clustered labels without overlapping each other, inside the bounds", () => {
    const placed = placeCallouts(cluster, { bounds })
    for (const [i, a] of placed.entries()) {
      assert.ok(inside(box(a), bounds), `${a.id} inside`)
      for (const b of placed.slice(i + 1)) assert.equal(overlapArea(box(a), box(b)), 0, `${a.id} and ${b.id} overlap`)
    }
  })

  it("draws leader lines that do not cross each other", () => {
    const placed = placeCallouts(cluster, { bounds })
    const leaders = placed.flatMap((item) => (item.leader ? [item.leader] : []))
    for (const [i, a] of leaders.entries()) {
      for (const b of leaders.slice(i + 1)) {
        assert.equal(segmentsCross({ x: a.x1, y: a.y1 }, { x: a.x2, y: a.y2 }, { x: b.x1, y: b.y1 }, { x: b.x2, y: b.y2 }), false)
      }
    }
  })

  it("is deterministic", () => {
    assert.deepEqual(placeCallouts(cluster, { bounds }), placeCallouts(cluster, { bounds }))
  })

  it("keeps labels off the drawn data", () => {
    // a wall of data above and to the right of the anchor: the label should go below or left
    const anchor = { x: 240, y: 120 }
    const obstacles: Rect[] = [{ x: 150, y: 0, width: 330, height: 115 }, { x: 245, y: 0, width: 235, height: 240 }]
    const [placed] = placeCallouts([{ id: "a", anchor, width: 60, height: 16 }], { bounds, obstacles })
    assert.equal(obstacles.reduce((sum, rect) => sum + overlapArea(box(placed), rect), 0), 0)
    assert.equal(placed.overlap, 0)
  })

  it("pushes a label near the edge back inside", () => {
    const [placed] = placeCallouts([{ id: "a", anchor: { x: 478, y: 2 }, width: 120, height: 18 }], { bounds })
    assert.ok(inside(box(placed), bounds))
  })

  it("draws a leader only when the label sits away from its point", () => {
    const [near] = placeCallouts([{ id: "a", anchor: { x: 240, y: 120 }, width: 60, height: 16 }], { bounds })
    assert.equal(near.leader, null)
    const obstacles: Rect[] = [{ x: 200, y: 80, width: 80, height: 80 }]
    const [far] = placeCallouts([{ id: "a", anchor: { x: 240, y: 120 }, width: 60, height: 16 }], { bounds, obstacles })
    assert.ok(far.leader, "a label pushed out of a crowded spot gets a leader")
    // the leader starts at the edge of the marker and ends on the label box
    const end = nearestPoint(box(far), far.anchor)
    assert.ok(Math.abs(far.leader!.x2 - end.x) < 0.001 && Math.abs(far.leader!.y2 - end.y) < 0.001)
  })

  it("gives the best place to the highest priority", () => {
    const anchor = { x: 240, y: 120 }
    const placed = placeCallouts(
      [
        { id: "low", anchor, width: 60, height: 16, priority: 0 },
        { id: "high", anchor, width: 60, height: 16, priority: 5 },
      ],
      { bounds }
    )
    const high = placed.find((item) => item.id === "high")!
    // the preferred place is above right of the point
    assert.ok(high.x >= anchor.x && high.y + high.height <= anchor.y)
  })

  it("hides automatic callouts that find no clean place, and keeps the others", () => {
    const tiny: Rect = { x: 0, y: 0, width: 120, height: 40 }
    const many: CalloutInput[] = Array.from({ length: 6 }, (_, i) => ({ id: `n${i}`, anchor: { x: 60, y: 20 }, width: 100, height: 16, priority: 6 - i }))
    const placed = placeCallouts(many, { bounds: tiny, dropOverlapping: true })
    const shown = placed.filter((item) => !item.hidden)
    assert.ok(shown.length >= 1 && shown.length < many.length)
    assert.equal(placed[0].hidden, false, "the highest priority stays")
    for (const [i, a] of shown.entries()) for (const b of shown.slice(i + 1)) assert.equal(overlapArea(box(a), box(b)), 0)
  })

  it("returns nothing for nothing", () => {
    assert.deepEqual(placeCallouts([], { bounds }), [])
  })
})

describe("text", () => {
  it("estimates wider text as wider", () => {
    assert.ok(estimateTextWidth("Mobile passes desktop") > estimateTextWidth("Peak"))
    assert.ok(estimateTextWidth("WWW", 12) > estimateTextWidth("iii", 12))
    assert.ok(Math.abs(estimateTextWidth("Peak 340", 24) - 2 * estimateTextWidth("Peak 340", 12)) <= 1)
  })

  it("wraps at spaces, at most `maxLines`, the last cut with an ellipsis", () => {
    const lines = wrapText("Outage: the sign-up form was down for two whole days in week four", 110, 12, 3)
    assert.equal(lines.length, 3)
    assert.ok(lines.every((line) => estimateTextWidth(line, 12) <= 110))
    assert.ok(lines[2].endsWith("…"))
    assert.deepEqual(wrapText("Launch", 110), ["Launch"])
    assert.deepEqual(wrapText("", 110), [])
  })

  it("cuts a single word longer than the line", () => {
    const [line] = wrapText("Donaudampfschifffahrtsgesellschaft", 80, 12)
    assert.ok(line.endsWith("…") && estimateTextWidth(line, 12) <= 80)
  })
})

describe("isAnnotation", () => {
  it("accepts the three kinds and rejects broken objects", () => {
    assert.ok(isAnnotation({ type: "point", x: "Apr", label: "Launch" }))
    assert.ok(isAnnotation({ type: "line", value: 100 }))
    assert.ok(isAnnotation({ type: "range", from: "Mar", to: "May" }))
    assert.equal(isAnnotation({ type: "point", x: "Apr" }), false)
    assert.equal(isAnnotation({ type: "line", value: Number.NaN }), false)
    assert.equal(isAnnotation({ type: "arrow" }), false)
    assert.equal(isAnnotation(null), false)
  })
})
