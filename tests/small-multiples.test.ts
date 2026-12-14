import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { facetRows, gridColumns, niceDomain, sharedValueDomain, valueExtent } from "@/lib/small-multiples"

const rows = [
  { region: "South", month: "Jan", web: 10, app: 4 },
  { region: "North", month: "Jan", web: 30, app: -2 },
  { region: "South", month: "Feb", web: 14, app: 6 },
  { region: "North", month: "Feb", web: 35, app: 1 },
  { region: "", month: "Feb", web: 999, app: 0 },
  { region: "East", month: "Jan", web: null, app: null },
]

describe("facets", () => {
  test("groups in the order they first appear, rows in their order", () => {
    const facets = facetRows(rows, "region")
    assert.deepEqual(facets.map((f) => f.key), ["South", "North", "East"])
    assert.deepEqual(facets[0].rows.map((r) => r.month), ["Jan", "Feb"])
  })

  test("rows without a facet value are left out", () => {
    assert.ok(!facetRows(rows, "region").some((f) => f.key === ""))
  })

  test("by name, numbers in number order", () => {
    assert.deepEqual(facetRows(rows, "region", "name").map((f) => f.key), ["East", "North", "South"])
    const numbered = [{ g: "Group 10" }, { g: "Group 2" }]
    assert.deepEqual(facetRows(numbered, "g", "name").map((f) => f.key), ["Group 2", "Group 10"])
  })

  test("a list sets the order; the rest follows as it came", () => {
    assert.deepEqual(facetRows(rows, "region", ["North"]).map((f) => f.key), ["North", "South", "East"])
  })
})

describe("scales", () => {
  test("extent of all keys, and of stacked sums", () => {
    const north = rows.filter((r) => r.region === "North")
    assert.deepEqual(valueExtent(north, ["web", "app"]), [-2, 35])
    assert.deepEqual(valueExtent(north, ["web", "app"], true), [-2, 36])
    assert.equal(valueExtent([{ a: null }], ["a"]), null)
  })

  test("nice domains have round ends and include zero by default", () => {
    assert.deepEqual(niceDomain(3, 87), [0, 100])
    assert.deepEqual(niceDomain(-13, 42), [-20, 60])
    assert.deepEqual(niceDomain(0.12, 0.29), [0, 0.3])
    assert.deepEqual(niceDomain(980, 1040, { zero: false }), [980, 1040])
    assert.deepEqual(niceDomain(983, 1041, { zero: false }), [980, 1060])
    assert.deepEqual(niceDomain(0, 0), [0, 1])
    assert.deepEqual(niceDomain(5, 5), [0, 6])
  })

  test("one shared domain covers every panel", () => {
    const facets = facetRows(rows, "region")
    assert.deepEqual(sharedValueDomain(facets, ["web", "app"]), [-10, 40])
    assert.equal(sharedValueDomain(facetRows([{ g: "a", v: null }], "g"), ["v"]), null)
  })
})

describe("grid", () => {
  test("columns from the least width and the most columns", () => {
    const css = gridColumns(220, 4, 16)
    assert.match(css, /^repeat\(auto-fill, minmax\(min\(100%, max\(220px, calc\(\(100% - 48px\) \/ 4\)\)\), 1fr\)\)$/)
    assert.match(gridColumns(10, 0, 8), /max\(80px, calc\(\(100% - 0px\) \/ 1\)\)/)
  })
})
