import assert from "node:assert/strict"
import { after, before, describe, test as it } from "node:test"

import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js"

import { CHART_NAMES } from "@/lib/core/define"
import { detectTypes, explainChart, explainError, getChartDocs, listCharts, suggestChart, validateProps } from "@/lib/mcp/tools"
import { MCP_TOOL_NAMES } from "@/lib/mcp/tool-names"

const csv = "month,revenue\n2026-01,120\n2026-02,180\n2026-03,150\n2026-04,210\n2026-05,260\n2026-06,240\n"
const regions = [
  { region: "North", revenue: 4200 },
  { region: "South", revenue: 3100 },
  { region: "East", revenue: 2800 },
  { region: "West", revenue: 3600 },
]

describe("MCP tools", () => {
  it("list_charts: every chart with intents and an install command", () => {
    const result = listCharts()
    assert.deepEqual(result.charts.map((c) => c.chart), [...CHART_NAMES])
    const bar = result.charts.find((c) => c.chart === "bar")!
    assert.equal(bar.component, "BarChart")
    assert.match(bar.install, /^npx shadcn@latest add https:\/\/.+\/r\/bar-chart\.json$/)
    assert.ok(result.intents.some((i) => i.intent === "trend"))
    assert.equal(listCharts({ locale: "de" }).charts[0].title !== result.charts[0].title, true)
  })

  it("detect_types: types, reasons and broken CSV lines", () => {
    const result = detectTypes({ data: csv })
    assert.equal(result.rows, 6)
    assert.equal(result.columns[0].type, "temporal:month")
    assert.match(result.columns[1].type, /^(quantitative|currency)/)
    assert.ok(result.columns[0].reasons.length > 0)
    const broken = detectTypes({ data: "a,b\n1,2\n3,4,5\n6,7\n" })
    assert.ok(broken.issues.some((issue) => issue.code === "DATA_W_CSV_FIELD_COUNT" && issue.line === 3), JSON.stringify(broken.issues))
    const forced = detectTypes({ data: regions, schema: "revenue: currency:EUR" })
    assert.equal(forced.columns[1].type, "currency:EUR")
  })

  it("suggest_chart: ranked charts with props, config, reasons and when to avoid", () => {
    const result = suggestChart({ data: csv })
    const best = result.suggestions[0]
    assert.equal(best.chart, "line")
    assert.equal(best.props.index, "month")
    assert.deepEqual(Object.keys(best.config), ["revenue"])
    assert.ok(best.reasons.length > 0)
    assert.ok(best.whenToAvoid.length > 0)
    assert.match(best.install, /line-chart\.json$/)
    assert.equal(suggestChart({ data: regions, chart: "pie" }).suggestions[0].chart, "pie")
    assert.ok(!suggestChart({ data: regions, exclude: ["bar"] }).suggestions.some((s) => s.chart === "bar"))
  })

  it("suggest_chart: column names that cannot be config keys are renamed", () => {
    const result = suggestChart({ data: "Monat,Umsatz in €\n2026-01,1\n2026-02,2\n2026-03,4\n" })
    const best = result.suggestions[0]
    assert.ok(best.renameColumns, JSON.stringify(best))
    const key = best.renameColumns["Umsatz in €"]
    assert.equal(best.config[key].label, "Umsatz in €")
  })

  it("validate_props: error codes with user and developer messages and a fix", () => {
    const ok = validateProps({ chart: "bar", props: { index: "region", data: regions, config: { revenue: { label: "Revenue" } } } })
    assert.equal(ok.ok, true)
    const typo = validateProps({ chart: "bar", props: { index: "regoin", config: { revenue: { label: "Revenue" } } }, data: regions })
    assert.equal(typo.ok, false)
    const issue = typo.issues.find((i) => i.code === "CHART_E_FIELD_MISSING")!
    assert.ok(issue.user && issue.fix && issue.docs)
    assert.match(issue.dev, /Did you mean "region"\?/)
    const fromCsv = validateProps({ chart: "line", props: { index: "month", config: { revenue: { label: "Revenue" } } }, data: csv })
    assert.equal(fromCsv.ok, true, JSON.stringify(fromCsv.issues))
    const unknown = validateProps({ chart: "barr", props: {} })
    assert.equal(unknown.issues[0].code, "DATA_E_UNKNOWN_CHART")
    assert.match(unknown.issues[0].dev, /"bar"/)
  })

  it("explain_chart: the summary and its facts, in English and German", () => {
    const props = { index: "month", series: ["revenue"], config: { revenue: { label: "Revenue" } } }
    const en = explainChart({ chart: "line", data: csv, props })
    assert.equal(en.ok, true)
    assert.ok(en.text && en.text.includes("Revenue"), en.text)
    assert.ok(en.facts!.length > 0)
    const de = explainChart({ chart: "line", data: csv, props, locale: "de" })
    assert.notEqual(de.text, en.text)
    assert.equal(explainChart({ chart: "nope", data: csv }).ok, false)
  })

  it("get_chart_docs: install, code, props, use and avoid rules", () => {
    const result = getChartDocs({ chart: "pie" })
    assert.equal(result.ok, true)
    if (!result.ok) return
    for (const part of ["## PieChart", "npx shadcn@latest add", "```tsx", "**Data props**", "**When to use**", "**When to avoid**", "**Props every chart takes**"]) {
      assert.ok(result.markdown.includes(part), part)
    }
    assert.equal(getChartDocs({ chart: "pi" }).ok, false)
  })

  it("explain_error: one code, a typo, the codes of a chart", () => {
    const one = explainError({ code: "chart_e_no_series" })
    assert.equal(one.ok, true)
    assert.equal(one.errors![0].code, "CHART_E_NO_SERIES")
    const typo = explainError({ code: "CHART_E_FIELD_MISING" })
    assert.equal(typo.ok, false)
    assert.equal(typo.suggestion, "CHART_E_FIELD_MISSING")
    const pie = explainError({ chart: "pie" })
    assert.ok(pie.errors!.length > 0 && pie.errors!.length < explainError({}).errors!.length)
  })
})

describe("MCP server over stdio", () => {
  const client = new Client({ name: "test", version: "0.0.0" })

  before(async () => {
    const transport = new StdioClientTransport({ command: process.execPath, args: ["scripts/mcp-server.mjs"], stderr: "ignore" })
    await client.connect(transport)
  })
  after(async () => {
    await client.close()
  })

  const call = async (name: string, args: Record<string, unknown>) => {
    const result = (await client.callTool({ name, arguments: args })) as { content: { type: string; text: string }[]; isError?: boolean }
    return { text: result.content[0].text, isError: Boolean(result.isError) }
  }

  it("lists the tools with read-only hints and instructions", async () => {
    const { tools } = await client.listTools()
    assert.deepEqual(tools.map((t) => t.name), [...MCP_TOOL_NAMES])
    for (const t of tools) {
      assert.ok(t.description && t.description.length > 40, t.name)
      assert.equal(t.annotations?.readOnlyHint, true, t.name)
    }
    assert.match(client.getInstructions() ?? "", /suggest_chart/)
  })

  it("answers every tool", async () => {
    const props = { index: "month", config: { revenue: { label: "Revenue" } } }
    assert.equal(JSON.parse((await call("list_charts", {})).text).charts.length, CHART_NAMES.length)
    assert.equal(JSON.parse((await call("detect_types", { data: csv })).text).columns[0].type, "temporal:month")
    assert.equal(JSON.parse((await call("suggest_chart", { data: csv, limit: 2 })).text).suggestions.length, 2)
    assert.equal(JSON.parse((await call("validate_props", { chart: "line", props, data: csv })).text).ok, true)
    assert.match(JSON.parse((await call("explain_chart", { chart: "line", data: csv, props })).text).text, /Revenue/)
    assert.match((await call("get_chart_docs", { chart: "bar" })).text, /^## BarChart/)
    assert.equal(JSON.parse((await call("explain_error", { code: "CHART_E_NO_SERIES" })).text).errors[0].code, "CHART_E_NO_SERIES")
  })

  it("returns failed checks as results and flags bad input as errors", async () => {
    const failed = await call("validate_props", { chart: "bar", props: { index: "regoin" }, data: regions })
    assert.equal(failed.isError, false)
    assert.equal(JSON.parse(failed.text).ok, false)
    assert.match(failed.text, /CHART_E_FIELD_MISSING/)
    const unknown = await call("get_chart_docs", { chart: "barr" })
    assert.equal(unknown.isError, true)
    assert.match(unknown.text, /DATA_E_UNKNOWN_CHART/)
    assert.equal((await call("suggest_chart", { data: 42 })).isError, true)
  })
})
