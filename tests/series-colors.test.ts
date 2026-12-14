import assert from "node:assert/strict"
import { test } from "node:test"

import { createSeriesColors, hashName, seriesColor, seriesColorCss } from "@/lib/series-colors"

test("the same name always gets the same colour", () => {
  assert.equal(hashName("Revenue"), hashName("Revenue"))
  assert.equal(seriesColor("Revenue"), seriesColor("Revenue"))
  assert.match(seriesColor("Revenue"), /^chart-[1-5]$/)
})

test("a registry keeps a name's colour across charts and orders", () => {
  const colors = createSeriesColors()
  const first = colors.assign(["revenue", "costs", "profit"])
  const second = colors.assign(["profit", "revenue"])
  assert.equal(second.revenue, first.revenue)
  assert.equal(second.profit, first.profit)
})

test("series of one chart never share a slot", () => {
  const colors = createSeriesColors()
  const names = ["a", "b", "c", "d", "e"]
  assert.equal(new Set(Object.values(colors.assign(names))).size, 5)
})

test("fixed colours win and config builds a ChartConfig", () => {
  const colors = createSeriesColors({ overrides: { costs: "muted" } })
  colors.set("target", "highlight")
  const config = colors.config({ revenue: "Revenue", costs: "Costs", target: "Target" })
  assert.equal(config.revenue.label, "Revenue")
  assert.match(config.revenue.color, /^var\(--chart-[1-5]\)$/)
  assert.equal(config.costs.color, seriesColorCss("muted"))
  assert.equal(config.target.color, seriesColorCss("highlight"))
  colors.reset()
  assert.equal(colors.assign(["costs"]).costs, "muted")
  assert.equal(colors.assign(["target"]).target.startsWith("chart-"), true)
})

test("slots above five fall back to the shadcn tokens", () => {
  assert.equal(seriesColorCss("chart-2"), "var(--chart-2)")
  assert.match(seriesColorCss("chart-7"), /^var\(--chart-7, color-mix\(in oklab, var\(--chart-2\)/)
})
