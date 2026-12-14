import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import { formatIssue } from "@/lib/core/catalogue"
import { detectColumns } from "@/lib/core/detect"
import { isNoFitCode, suggestCharts } from "@/lib/core/rank"

const top = (input: Parameters<typeof detectColumns>[0], options = {}) => suggestCharts(detectColumns(input), options)

describe("suggestCharts", () => {
  it("picks a line chart for a measure over time and says why", () => {
    const r = top("month,visitors\n2026-01-01,120\n2026-02-01,180\n2026-03-01,150")
    assert.equal(r.suggestions[0].chart, "line")
    assert.deepEqual(r.suggestions[0].props, { index: "month", series: ["visitors"] })
    assert.ok(r.suggestions[0].summary.includes("index: month (point in time by month)"))
  })

  it("picks bars for totals per category, lying when the names are long", () => {
    const r = top([
      { team: "Customer success and onboarding", tickets: 30 },
      { team: "Research and development", tickets: 12 },
      { team: "Facilities and travel", tickets: 8 },
    ])
    assert.equal(r.suggestions[0].chart, "bar")
    assert.equal(r.suggestions[0].props.orientation, "horizontal")
  })

  it("picks a pie for shares that add up to 100, and rejects it for many parts", () => {
    const shares = top({ channel: ["Mobile", "Desktop", "Tablet"], share: ["55 %", "35 %", "10 %"] })
    assert.equal(shares.suggestions[0].chart, "pie")
    const many = top({ city: Array.from({ length: 9 }, (_, i) => `City ${String.fromCharCode(65 + i)}`), people: [9, 8, 7, 6, 5, 4, 3, 2, 1] })
    assert.ok(!many.suggestions.map((s) => s.chart).includes("pie"))
    assert.equal(many.rejected.find((r) => r.chart === "pie")?.reason, "More than six parts.")
  })

  it("picks a scatter for two measures without time", () => {
    const rows = Array.from({ length: 20 }, (_, i) => ({ height: 150 + i * 2, weight: 50 + i * 1.5 + (i % 3) }))
    assert.equal(top(rows).suggestions[0].chart, "scatter")
  })

  it("suggests a composed chart for two measures in different units", () => {
    const r = top({ month: ["2026-01", "2026-02", "2026-03"], revenue: ["€ 1.200", "€ 1.500", "€ 1.100"], margin: ["12 %", "14 %", "9 %"] }, { limit: 5 })
    assert.ok(r.suggestions.map((s) => s.chart).includes("composed"))
  })

  it("lets the caller choose the chart and the fields", () => {
    const input = "month,visitors\n2026-01-01,120\n2026-02-01,180"
    assert.equal(top(input, { chart: "bar" }).suggestions[0].chart, "bar")
    assert.partialDeepStrictEqual(top(input, { chart: "barr" }).issues[0], { code: "DATA_E_UNKNOWN_CHART", params: { suggestion: "bar" } })
    assert.equal(top(input, { props: { series: ["visitors"] } }).suggestions[0].reasons[0], "Fields set by you.")
  })

  it("boosts charts for an intent", () => {
    const input = { region: ["North", "South", "East"], share: [0.5, 0.3, 0.2] }
    assert.equal(top(input, { intent: "share" }).suggestions[0].chart, "pie")
  })

  it("says when nothing fits", () => {
    const r = top({ name: ["Ada", "Bo"], city: ["Rome", "Oslo"] })
    assert.deepEqual(r.suggestions, [])
    assert.equal(r.issues[0].code, "DATA_E_NO_CHART_FITS")
  })

  it("says too few rows when there are numbers but only one row (en, de)", () => {
    const r = top({ region: ["North"], sales: [12] })
    assert.deepEqual(r.suggestions, [])
    assert.equal(r.issues[0].code, "DATA_E_TOO_FEW_ROWS")
    assert.match(formatIssue(r.issues[0], { locale: "en" }).user, /at least 2 rows/)
    assert.match(formatIssue(r.issues[0], { locale: "de" }).user, /mindestens 2 Zeilen/)
    assert.ok(isNoFitCode(r.issues[0].code))
  })

  it("writes reasons in German", () => {
    const r = suggestCharts(detectColumns("Monat;Umsatz\n01.01.2026;1.200,50\n01.02.2026;980,00"), { locale: "de" })
    assert.equal(r.suggestions[0].title, "Liniendiagramm")
    assert.ok(r.suggestions[0].summary.includes("Zeitpunkt nach Monat"))
  })
})

// found on real open-data files (tests/real-csv/)
describe("suggestCharts: real-file shapes", () => {
  it("draws the amount, not codes, sort keys or date parts written as numbers", () => {
    const months = Array.from({ length: 24 }, (_, i) => `${1975 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}-01`)
    const r = top({
      date: months,
      month: months.map((_, i) => (i % 12) + 1),
      ndays: months.map((_, i) => 20 + (i % 9)),
      average: months.map((_, i) => 330 + i * 0.11),
    })
    assert.equal(r.suggestions[0].chart, "line")
    assert.deepEqual((r.suggestions[0].props.series as string[])[0], "average")
  })

  it("shows the latest year as bars for a wide table with one column per year", () => {
    const countries = ["Aruba", "Chad", "Peru", "Togo", "Fiji"]
    const r = top({
      "Country Name": countries,
      "2023": [106, 18_000, 33_000, 9_000, 900],
      "2024": [107, 18_500, 33_500, 9_200, 905],
      "2025": [108, 19_000, 34_000, 9_400, 910],
    })
    assert.equal(r.suggestions[0].chart, "bar")
    assert.deepEqual(r.suggestions[0].props, { index: "Country Name", series: ["2025"], orientation: "horizontal" })
    assert.ok(r.suggestions[0].summary.includes("points in time"))
    assert.notEqual(r.suggestions[0].chart, "scatter")
  })

  it("draws no line over one single date", () => {
    const r = top({ day: ["2025-02-23", "2025-02-23", "2025-02-23"], party: ["A", "B", "C"], share: [40, 35, 25] })
    assert.notEqual(r.suggestions[0].chart, "line")
    assert.ok(!r.suggestions.some((s) => s.chart === "line"))
  })

  it("prefers one line over bars plus a line when both measures share a unit", () => {
    const days = Array.from({ length: 10 }, (_, i) => `2026-01-${String(i + 1).padStart(2, "0")}`)
    const r = top({ day: days, alarms: days.map((_, i) => 100 + i * 7), groups: days.map((_, i) => 2 + (i % 3)) })
    assert.equal(r.suggestions[0].chart, "line")
  })
})
