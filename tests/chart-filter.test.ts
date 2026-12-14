import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { filterRows, filtersToParam, paramToFilters, sumBy, toggleFilter } from "@/lib/chart-filter"

const rows = [
  { region: "North", channel: "store", sales: 10 },
  { region: "North", channel: "online", sales: 5 },
  { region: "South", channel: "store", sales: 20 },
  { region: "South", channel: "online", sales: 7 },
]

describe("filterRows", () => {
  test("keeps the rows that pass every filter", () => {
    assert.deepEqual(filterRows(rows, { region: ["South"], channel: ["online"] }), [rows[3]])
  })

  test("leaves out the chart's own field", () => {
    assert.equal(filterRows(rows, { region: ["South"] }, "region").length, 4)
  })

  test("a field without values filters nothing", () => {
    assert.equal(filterRows(rows, { region: [] }).length, 4)
  })
})

describe("sumBy", () => {
  test("sums per group in a given order, empty groups included", () => {
    assert.deepEqual(sumBy(rows, "region", "sales", ["South", "North", "West"]), [
      { region: "South", sales: 27 },
      { region: "North", sales: 15 },
      { region: "West", sales: 0 },
    ])
  })
})

describe("toggleFilter", () => {
  test("adds and removes a value; an empty field goes away", () => {
    const on = toggleFilter({}, "region", "North")
    assert.deepEqual(on, { region: ["North"] })
    assert.deepEqual(toggleFilter(on, "region", "South"), { region: ["North", "South"] })
    assert.deepEqual(toggleFilter(on, "region", "North"), {})
  })
})

describe("URL state", () => {
  test("round trip, also with characters that need escaping", () => {
    const filters = { region: ["North", "South"], "the shop": ["a|b", "c;d:e"] }
    assert.deepEqual(paramToFilters(filtersToParam(filters)), filters)
  })

  test("empty and broken input", () => {
    assert.deepEqual(paramToFilters(null), {})
    assert.deepEqual(paramToFilters("nocolon;:x;a:"), {})
    assert.equal(filtersToParam({ region: [] }), "")
  })
})
