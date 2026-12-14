import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
  BRUSH_ROOM,
  clampRange,
  domainFromRange,
  fullRange,
  isFullRange,
  keyStep,
  moveEdge,
  overviewPath,
  panBy,
  rangeFromDomain,
  wheelFactor,
  zoomAround,
  zoomLabels,
  zoomOptions,
} from "@/lib/chart-zoom"

const weeks = Array.from({ length: 52 }, (_, i) => `2026-W${String(i + 1).padStart(2, "0")}`)

describe("zoom options", () => {
  test("off, on and the short forms", () => {
    assert.equal(zoomOptions(undefined), null)
    assert.equal(zoomOptions(false), null)
    assert.deepEqual(zoomOptions(true), { brush: true, wheel: true, minPoints: 2 })
    assert.deepEqual(zoomOptions("brush"), { brush: true, wheel: false, minPoints: 2 })
    assert.deepEqual(zoomOptions("wheel"), { brush: false, wheel: true, minPoints: 2 })
  })

  test("an object fills in defaults; both parts off is off", () => {
    assert.deepEqual(zoomOptions({ wheel: false, minPoints: 7 }), { brush: true, wheel: false, minPoints: 7, labels: undefined })
    assert.equal(zoomOptions({ brush: false, wheel: false }), null)
    assert.equal(zoomOptions({ minPoints: 0 })?.minPoints, 1)
  })

  test("the brush room is its height and the gap", () => {
    assert.equal(BRUSH_ROOM, 52)
  })
})

describe("ranges", () => {
  test("full range and its test", () => {
    assert.deepEqual(fullRange(10), { start: 0, end: 9 })
    assert.deepEqual(fullRange(0), { start: 0, end: 0 })
    assert.ok(isFullRange({ start: 0, end: 9 }, 10))
    assert.ok(!isFullRange({ start: 1, end: 9 }, 10))
  })

  test("clamp keeps the range inside the rows and at least minPoints wide", () => {
    assert.deepEqual(clampRange({ start: -4, end: 30 }, 10), { start: 0, end: 9 })
    assert.deepEqual(clampRange({ start: 9, end: 9 }, 10, 3), { start: 7, end: 9 })
    assert.deepEqual(clampRange({ start: 5, end: 2 }, 10), { start: 2, end: 5 })
    assert.deepEqual(clampRange({ start: 0, end: 0 }, 1, 5), { start: 0, end: 0 })
  })
})

describe("domains", () => {
  test("exact index values", () => {
    assert.deepEqual(rangeFromDomain(weeks, ["2026-W10", "2026-W20"]), { start: 9, end: 19 })
    assert.deepEqual(domainFromRange(weeks, { start: 9, end: 19 }), ["2026-W10", "2026-W20"])
  })

  test("values between rows find their place in a sorted index", () => {
    const days = ["2026-01-01", "2026-01-08", "2026-01-15", "2026-01-22"]
    assert.deepEqual(rangeFromDomain(days, ["2026-01-05", "2026-01-20"]), { start: 1, end: 2 })
    assert.deepEqual(rangeFromDomain([1990, 2000, 2010, 2020], [1995, 2030]), { start: 1, end: 3 })
  })

  test("numbers stay numbers in the domain", () => {
    assert.deepEqual(domainFromRange([1990, 2000, 2010], { start: 0, end: 1 }), [1990, 2000])
  })

  test("an unsorted index without the values gives no range", () => {
    assert.equal(rangeFromDomain(["Mar", "Jan", "Feb"], ["Apr", "May"]), null)
    assert.equal(rangeFromDomain(weeks, null), null)
    assert.equal(rangeFromDomain([], ["a", "b"]), null)
  })

  test("a reversed domain is turned around", () => {
    assert.deepEqual(rangeFromDomain(weeks, ["2026-W20", "2026-W10"]), { start: 9, end: 19 })
  })
})

describe("zoom and pan", () => {
  test("zoom in around the centre halves the window", () => {
    assert.deepEqual(zoomAround({ start: 0, end: 99 }, 100, 0.5), { start: 25, end: 74 })
  })

  test("the anchor stays in place", () => {
    const next = zoomAround({ start: 0, end: 99 }, 100, 0.5, 1)
    assert.equal(next.end, 99)
    assert.equal(next.end - next.start + 1, 50)
  })

  test("zoom out stops at all rows; zoom in stops at minPoints", () => {
    assert.deepEqual(zoomAround({ start: 40, end: 59 }, 100, 100), { start: 0, end: 99 })
    const tight = zoomAround({ start: 10, end: 13 }, 100, 0.01, 0.5, 3)
    assert.equal(tight.end - tight.start + 1, 3)
  })

  test("a small factor still moves by a row", () => {
    const next = zoomAround({ start: 10, end: 14 }, 100, 0.98)
    assert.equal(next.end - next.start + 1, 4)
    const out = zoomAround({ start: 10, end: 14 }, 100, 1.02)
    assert.equal(out.end - out.start + 1, 6)
  })

  test("pan keeps the size and stops at the edges", () => {
    assert.deepEqual(panBy({ start: 10, end: 19 }, 100, 5), { start: 15, end: 24 })
    assert.deepEqual(panBy({ start: 10, end: 19 }, 100, -50), { start: 0, end: 9 })
    assert.deepEqual(panBy({ start: 10, end: 19 }, 100, 500), { start: 90, end: 99 })
  })

  test("moving an edge keeps minPoints between the ends", () => {
    assert.deepEqual(moveEdge({ start: 10, end: 20 }, "start", 19, 100, 3), { start: 18, end: 20 })
    assert.deepEqual(moveEdge({ start: 10, end: 20 }, "end", 5, 100, 2), { start: 10, end: 11 })
    assert.deepEqual(moveEdge({ start: 10, end: 20 }, "end", 500, 100), { start: 10, end: 99 })
  })
})

describe("keyboard", () => {
  const range = { start: 20, end: 39 }

  test("arrows move a handle by one row, Home and End to the edge", () => {
    assert.deepEqual(keyStep("ArrowLeft", range, 100, "start"), { start: 19, end: 39 })
    assert.deepEqual(keyStep("ArrowRight", range, 100, "end"), { start: 20, end: 40 })
    assert.deepEqual(keyStep("Home", range, 100, "start"), { start: 0, end: 39 })
    assert.deepEqual(keyStep("End", range, 100, "end"), { start: 20, end: 99 })
  })

  test("Page Up and Page Down move by a tenth", () => {
    assert.deepEqual(keyStep("PageUp", range, 100, "end"), { start: 20, end: 49 })
    assert.deepEqual(keyStep("PageDown", range, 100, "window"), { start: 10, end: 29 })
  })

  test("on the window: arrows pan, + and - zoom", () => {
    assert.deepEqual(keyStep("ArrowRight", range, 100, "window"), { start: 21, end: 40 })
    const zoomedIn = keyStep("+", range, 100, "window")!
    assert.ok(zoomedIn.end - zoomedIn.start < range.end - range.start)
    const zoomedOut = keyStep("-", range, 100, "window")!
    assert.ok(zoomedOut.end - zoomedOut.start > range.end - range.start)
  })

  test("other keys are not zoom keys", () => {
    assert.equal(keyStep("a", range, 100, "window"), null)
    assert.equal(keyStep("Enter", range, 100, "start"), null)
  })
})

describe("wheel and overview", () => {
  test("wheel down zooms out, up zooms in, lines and pages scale", () => {
    assert.ok(wheelFactor(100) > 1)
    assert.ok(wheelFactor(-100) < 1)
    assert.equal(wheelFactor(0), 1)
    assert.ok(Math.abs(wheelFactor(3, 1) - wheelFactor(48)) < 1e-9)
  })

  test("the overview path breaks at gaps and fits the 100 x 100 box", () => {
    const rows = [{ v: 0 }, { v: 10 }, { v: null }, { v: 5 }, { v: 10 }]
    const path = overviewPath(rows, ["v"])
    assert.equal((path.match(/M/g) ?? []).length, 2)
    for (const [, x, y] of path.matchAll(/[ML]([\d.]+),([\d.]+)/g)) {
      assert.ok(Number(x) >= 0 && Number(x) <= 100)
      assert.ok(Number(y) >= 0 && Number(y) <= 100)
    }
    assert.equal(overviewPath([{ v: 1 }], ["v"]), "")
  })
})

describe("labels", () => {
  test("English and German have every text", () => {
    assert.deepEqual(Object.keys(zoomLabels.de).sort(), Object.keys(zoomLabels.en).sort())
    assert.equal(zoomLabels.de.range("Mär", "Sep"), "Mär bis Sep")
    assert.equal(zoomLabels.en.range("Mar", "Sep"), "Mar to Sep")
  })
})
