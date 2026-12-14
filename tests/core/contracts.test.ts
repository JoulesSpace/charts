import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { DATA_TYPES } from "@/lib/core/data-types"
import { CHART_NAMES } from "@/lib/core/define"
import { chartPropsJsonSchema, contractsJson } from "@/lib/core/schema"

describe("chart contracts", () => {
  it("has one contract per chart, named like the chart", () => {
    for (const name of CHART_NAMES) {
      assert.equal(CHART_CONTRACTS[name].name, name)
      assert.equal(CHART_CONTRACTS[name].registry, `${name}-chart`)
    }
  })

  it("states when to use and when to avoid each chart, in both languages", () => {
    for (const name of CHART_NAMES) {
      const c = CHART_CONTRACTS[name]
      assert.ok(c.useFor.length >= 3, name)
      assert.ok(c.avoidFor.length >= 3, name)
      for (const rule of c.useFor) assert.ok(rule.en && rule.de)
      for (const rule of c.avoidFor) {
        assert.ok(rule.when.en && rule.when.de)
        assert.ok(rule.instead ?? rule.hint, `${name}: "${rule.when.en}" needs an alternative`)
        if (rule.instead) assert.notEqual(rule.instead, name)
      }
    }
  })

  it("uses only known data types and has at least one required channel", () => {
    for (const name of CHART_NAMES) {
      const channels = Object.values(CHART_CONTRACTS[name].channels)
      for (const channel of channels) for (const type of channel.accepts) assert.ok(DATA_TYPES.includes(type))
      assert.equal(channels.some((channel) => channel.required || channel.defaultsToConfig), true)
    }
  })

  it("matches the props of the components", async () => {
    // every channel prop and setting must exist in the component's props type
    const { readFileSync } = await import("node:fs")
    for (const name of CHART_NAMES) {
      const source = readFileSync(`components/charts/${name}-chart.tsx`, "utf8")
      const c = CHART_CONTRACTS[name]
      const props = [...Object.values(c.channels).map((ch) => ch.prop.replace("[].key", "")), ...Object.keys(c.settings).filter((s) => !c.settings[s].item)]
      for (const prop of props) assert.match(source, new RegExp(`\\n\\s+${prop}\\??:`), `${name}: ${prop}`)
    }
  })

  it("exports JSON and a JSON Schema that survive a round trip", () => {
    const json = JSON.parse(JSON.stringify(contractsJson()))
    assert.equal(json.charts.length, CHART_NAMES.length)
    assert.ok(json.errors.length > 20)
    const schema = JSON.parse(JSON.stringify(chartPropsJsonSchema()))
    assert.equal(schema.oneOf.length, CHART_NAMES.length)
    const line = schema.oneOf.find((s: { properties: { chart: { const: string } } }) => s.properties.chart.const === "line")
    assert.deepEqual(line.properties.props.required, ["data", "config", "index"])
    assert.deepEqual(line.properties.props.properties.curve.enum, ["linear", "monotone", "natural", "step"])
  })
})
