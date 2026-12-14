// The public edge-case suite: every file in tests/edge-cases/ holds awkward inputs for one chart and the codes
// the validation must report for them. Found a case we miss? Add it to the file of the chart (or open an issue
// "Edge case found") and run `pnpm test`.
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { describe, test } from "node:test"

import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { ERROR_CODES, errorsFor } from "@/lib/core/catalogue"
import { CHART_NAMES, type ChartName } from "@/lib/core/define"
import { validateChart } from "@/lib/core/validate"
import { fixtureCases, pointFixtures, seriesFixtures, sliceFixtures } from "@/lib/chart-fixtures"

type EdgeCase = { name: string; description: string; props: Record<string, unknown>; expect: { codes: string[]; blocks: string | null } }

/** JSON has no NaN or Infinity: they are written as { "$number": "NaN" }. */
const revive = (_key: string, value: unknown) =>
  value && typeof value === "object" && "$number" in value ? Number((value as { $number: string }).$number) : value

const dir = new URL("./edge-cases/", import.meta.url)
const files = readdirSync(dir).filter((file) => file.endsWith(".json"))

test("every chart has an edge-case file", () => {
  assert.deepEqual(files.map((file) => file.replace(".json", "")).sort(), [...CHART_NAMES].sort())
})

for (const file of files) {
  const { chart, cases } = JSON.parse(readFileSync(new URL(file, dir), "utf8"), revive) as { chart: ChartName; cases: EdgeCase[] }
  describe(`edge cases: ${chart}`, () => {
    for (const item of cases) {
      test(item.name, () => {
        for (const code of item.expect.codes) assert.ok((ERROR_CODES as string[]).includes(code), `unknown code ${code}`)
        const issues = validateChart(CHART_CONTRACTS[chart], item.props)
        const codes = [...new Set(issues.map((issue) => issue.code))].sort()
        assert.deepEqual(codes, item.expect.codes, item.description)
        const blocking = issues.find((issue) => issue.severity === "error")?.code ?? null
        assert.equal(blocking, item.expect.blocks)
        for (const code of codes) assert.ok(errorsFor(chart).includes(code as never), `${chart} raises ${code} but the catalogue does not list it for ${chart}`)
      })
    }
  })
}

// The awkward data sets of the docs ("Titles and sources" page) draw on every chart without an error.
describe("shared fixtures draw without errors", () => {
  const props: Record<ChartName, (set: keyof typeof seriesFixtures) => Record<string, unknown>> = {
    area: (set) => ({ data: seriesFixtures[set], config: { a: { label: "A" }, b: { label: "B" } }, index: "label" }),
    bar: (set) => ({ data: seriesFixtures[set], config: { a: { label: "A" }, b: { label: "B" } }, index: "label" }),
    line: (set) => ({ data: seriesFixtures[set], config: { a: { label: "A" }, b: { label: "B" } }, index: "label" }),
    radar: (set) => ({ data: seriesFixtures[set], config: { a: { label: "A" }, b: { label: "B" } }, index: "label" }),
    composed: (set) => ({ data: seriesFixtures[set], config: { a: { label: "A" }, b: { label: "B" } }, index: "label", series: [{ key: "a", type: "bar" }, { key: "b", type: "line" }] }),
    pie: (set) => ({ data: sliceFixtures[set], config: {}, nameKey: "name", valueKey: "value" }),
    radial: (set) => ({ data: sliceFixtures[set], config: {}, nameKey: "name", valueKey: "value" }),
    scatter: (set) => ({ data: pointFixtures[set], config: {}, x: "x", y: "y" }),
    pictogram: (set) => ({ data: sliceFixtures[set], config: {}, nameKey: "name", valueKey: "value", unit: 5 }),
    slope: (set) => ({ data: seriesFixtures[set], config: { a: { label: "A" }, b: { label: "B" } }, index: "label" }),
    dumbbell: (set) => ({ data: seriesFixtures[set], config: { a: { label: "A" }, b: { label: "B" } }, index: "label" }),
    pyramid: (set) => ({ data: seriesFixtures[set], config: { a: { label: "A" }, b: { label: "B" } }, index: "label" }),
    diverging: (set) => ({ data: seriesFixtures[set], config: { a: { label: "A" }, b: { label: "B" } }, index: "label" }),
  }
  for (const chart of CHART_NAMES) {
    for (const set of ["regular", ...fixtureCases.map((c) => c.id)] as const) {
      test(`${chart}: ${set}`, () => {
        const issues = validateChart(CHART_CONTRACTS[chart], props[chart](set))
        const errors = issues.filter((issue) => issue.severity === "error").map((issue) => issue.code)
        assert.deepEqual(errors, [])
      })
    }
  }
})
