import assert from "node:assert/strict"
import { execFileSync, spawnSync } from "node:child_process"
import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, test as it } from "node:test"

describe("chart CLI", () => {
  const dir = mkdtempSync(join(tmpdir(), "chart-cli-"))
  const cli = (...args: string[]) => spawnSync(process.execPath, ["scripts/chart.mjs", ...args], { encoding: "utf8" })

  it("suggests a chart with reasons for a CSV", () => {
    const csv = join(dir, "sales.csv")
    writeFileSync(csv, "month,revenue\n2026-01,120\n2026-02,180\n2026-03,150\n2026-04,210\n")
    const out = execFileSync(process.execPath, ["scripts/chart.mjs", "suggest", csv, "--json"], { encoding: "utf8" })
    const result = JSON.parse(out)
    assert.equal(result.suggestions[0].chart, "line")
    assert.ok(result.suggestions[0].reasons.length > 0)
  })

  it("validates a spec, names the error and exits with 1", () => {
    const spec = join(dir, "spec.json")
    writeFileSync(spec, JSON.stringify({ chart: "bar", props: { index: "regoin", data: [{ region: "North", revenue: 3 }], config: { revenue: { label: "Revenue" } } } }))
    const run = cli("validate", spec)
    assert.equal(run.status, 1)
    assert.ok(run.stdout.includes("CHART_E_FIELD_MISSING"))
    assert.ok(run.stdout.includes('Did you mean "region"?'))
  })

  it("explains an error code and suggests the closest one", () => {
    assert.ok(cli("errors", "CHART_E_NO_SERIES").stdout.includes("CHART_E_NO_SERIES"))
    const typo = cli("errors", "CHART_E_FIELD_MISING")
    assert.equal(typo.status, 1)
    assert.ok(typo.stderr.includes("CHART_E_FIELD_MISSING"))
  })
})
