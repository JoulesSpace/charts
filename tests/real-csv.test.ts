import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import { csvFiles, realCsvReport } from "@/tests/real-csv/report"

/**
 * Real open-data CSVs (tests/real-csv/, sources and licences in SOURCES.md). Floors, not targets: a change that
 * makes detection or ranking worse on real files fails here. Run `node scripts/real-csv-report.mjs --misses
 * --charts` to see the numbers.
 */
const report = realCsvReport()

describe("real CSV files", () => {
  it("has about twenty files with an expected type for every column", () => {
    assert.ok(csvFiles().length >= 20)
    assert.ok(report.columns >= 300)
  })

  it("finds every column the analyst named: headers survive title lines, comments and BOMs", () => {
    assert.deepEqual(report.misses.filter((m) => m.detected === "missing"), [])
  })

  it("types at least 70 % of the columns as an analyst would", () => {
    assert.ok(report.correct / report.columns >= 0.7, `${report.correct} of ${report.columns}`)
  })

  it("is never wrong when it says time, percent, duration or place", () => {
    for (const type of ["temporal", "percent", "duration", "geo"]) {
      const row = report.perType.find((r) => r.type === type)!
      assert.ok(row.precision >= 0.95, `${type}: precision ${row.precision}`)
    }
  })

  it("suggests a chart with reasons for every file with a header", () => {
    for (const file of report.charts) {
      if (file.file === "uk-cpih-inflation-ons.csv") continue // key-value metadata on top, no header row
      assert.ok(file.chart, `${file.file}: ${file.issues.join(", ")}`)
      assert.ok((file.summary ?? "").length > 20, file.file)
    }
  })

  it("has the analyst's chart among the first three for most files", () => {
    const judged = report.charts.filter((file) => file.analyst)
    const hits = judged.filter((file) => file.top3.includes(file.analyst!))
    assert.ok(hits.length / judged.length >= 0.6, `${hits.length} of ${judged.length}`)
  })
})
