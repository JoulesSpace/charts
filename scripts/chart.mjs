#!/usr/bin/env node
// A local command line for the data core: detect column types, rank charts with reasons, validate a chart spec
// and explain error codes. No network, no key; reads files only. Needs Node 22.18 or newer (it runs the
// TypeScript sources of lib/core directly).
// Run: node scripts/chart.mjs help
import { readFileSync } from "node:fs"
import { extname } from "node:path"

import "./test-alias.mjs"

const core = await import("../lib/core/index.ts")
const { CHART_CONTRACTS, CHART_NAMES, CATALOGUE, INTENTS, checkCode, coerceRows, detectColumns, formatIssue, formatTypeSpec, suggestCharts, validateChart } = core

const HELP = `Usage: node scripts/chart.mjs <command> [file] [options]

Commands
  detect <data.csv|data.json>      the type of every column, with the reasons
  suggest <data.csv|data.json>     the charts that fit, ranked, with props and reasons
  validate <spec.json>             check { "chart": "bar", "props": { ... } } against the chart's contract
  errors [CODE]                    explain one error code, or list them all
  help                             this text

Options
  --json                 machine-readable output
  --locale en|de         language of reasons and messages (default en)
  --schema "<spec>"      override column types: "month: temporal:month, code: nominal"
  --day-first            read 03/04/2026 as 3 April
  --decimal , | .        decimal separator when the data cannot tell
  --intent <intent>      suggest: what the chart should show (${INTENTS.join(", ")})
  --chart <name>         suggest: put this chart first (${CHART_NAMES.join(", ")})
  --limit <n>            suggest: how many charts (default 3)
  --data <file>          validate: take props.data from this CSV or JSON file

Exit code 1 when the input cannot be read or (validate) when the chart cannot be drawn.`

function parseArgs(argv) {
  const flags = { json: false, locale: "en", dayFirst: false }
  const positional = []
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    const value = () => {
      const next = argv[++i]
      if (next === undefined) fail(`${arg} needs a value`)
      return next
    }
    if (arg === "--json") flags.json = true
    else if (arg === "--day-first") flags.dayFirst = true
    else if (arg === "--locale") flags.locale = value()
    else if (arg === "--schema") flags.schema = value()
    else if (arg === "--decimal") flags.decimal = value()
    else if (arg === "--intent") flags.intent = value()
    else if (arg === "--chart") flags.chart = value()
    else if (arg === "--limit") flags.limit = Number(value())
    else if (arg === "--data") flags.data = value()
    else if (arg === "-h" || arg === "--help") positional.unshift("help")
    else if (arg.startsWith("--")) fail(`unknown option ${arg}; see \`node scripts/chart.mjs help\``)
    else positional.push(arg)
  }
  if (!["en", "de"].includes(flags.locale)) fail(`--locale takes en or de, not ${flags.locale}`)
  return { command: positional[0] ?? "help", file: positional[1], flags }
}

function fail(message) {
  console.error(`chart: ${message}`)
  process.exit(1)
}

function read(file) {
  if (!file) fail("give a file")
  try {
    return readFileSync(file, "utf8")
  } catch {
    fail(`cannot read ${file}`)
  }
}

/** CSV text as it is; JSON as rows, columns or `{ data: rows }`. */
function loadData(file) {
  const text = read(file)
  if (extname(file).toLowerCase() !== ".json") return text
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    fail(`${file} is not valid JSON: ${error.message}`)
  }
  return Array.isArray(parsed) ? parsed : Array.isArray(parsed?.data) ? parsed.data : parsed
}

function detect(input, flags) {
  return detectColumns(input, {
    locale: flags.locale,
    schema: flags.schema,
    dayFirst: flags.dayFirst || undefined,
    decimal: flags.decimal,
  })
}

const pad = (text, width) => (text.length >= width ? text : text + " ".repeat(width - text.length))

function printColumns(detection, flags) {
  const rows = detection.columns.map((c) => [c.key, formatTypeSpec(c), `${Math.round(c.confidence * 100)} %`, String(c.cardinality), String(c.nulls), c.samples.slice(0, 3).join(" | ")])
  const head = flags.locale === "de" ? ["Spalte", "Typ", "Sicher", "Werte", "Leer", "Beispiele"] : ["column", "type", "sure", "distinct", "empty", "samples"]
  const widths = head.map((h, i) => Math.min(28, Math.max(h.length, ...rows.map((r) => r[i].length))))
  console.log(`${detection.rows} ${flags.locale === "de" ? "Zeilen" : "rows"}${detection.csv ? `, delimiter ${JSON.stringify(detection.csv.delimiter)}, decimal ${JSON.stringify(detection.csv.decimalHint)}` : ""}\n`)
  console.log(head.map((h, i) => pad(h, widths[i])).join("  "))
  for (const r of rows) console.log(r.map((v, i) => (i === r.length - 1 ? v : pad(v.length > widths[i] ? `${v.slice(0, widths[i] - 1)}…` : v, widths[i]))).join("  "))
}

function printIssues(issues, flags) {
  for (const issue of issues) {
    const f = formatIssue(issue, { locale: flags.locale })
    console.log(`  ${f.severity.toUpperCase()} ${f.code}${issue.line ? ` (line ${issue.line})` : ""}: ${f.dev}`)
    console.log(`    ${flags.locale === "de" ? "Lösung" : "Fix"}: ${f.fix}`)
    console.log(`    ${f.docs}`)
  }
}

function dataIssues(detection) {
  const csv = (detection.csv?.issues ?? []).map((item) => ({ code: item.code, severity: CATALOGUE[item.code].severity, params: item.params, line: item.line }))
  return [...csv, ...detection.schemaErrors]
}

const { command, file, flags } = parseArgs(process.argv.slice(2))

switch (command) {
  case "help":
    console.log(HELP)
    break

  case "detect": {
    const detection = detect(loadData(file), flags)
    if (flags.json) {
      console.log(JSON.stringify(detection, null, 2))
      break
    }
    printColumns(detection, flags)
    console.log("")
    for (const c of detection.columns) {
      console.log(`${c.key}: ${formatTypeSpec(c)}`)
      for (const reason of c.reasons) console.log(`  - ${reason.text}`)
    }
    const issues = dataIssues(detection)
    if (issues.length) {
      console.log("")
      printIssues(issues, flags)
    }
    break
  }

  case "suggest": {
    if (flags.intent && !INTENTS.includes(flags.intent)) fail(`--intent takes one of ${INTENTS.join(", ")}`)
    const detection = detect(loadData(file), flags)
    const result = suggestCharts(detection, { locale: flags.locale, intent: flags.intent, chart: flags.chart, limit: flags.limit || 3 })
    if (flags.json) {
      console.log(JSON.stringify({ columns: detection.columns.map((c) => ({ key: c.key, type: formatTypeSpec(c), confidence: c.confidence })), ...result }, null, 2))
      break
    }
    printColumns(detection, flags)
    const de = flags.locale === "de"
    console.log(`\n${de ? "Vorschläge" : "Suggestions"}`)
    result.suggestions.forEach((s, i) => {
      const contract = CHART_CONTRACTS[s.chart]
      console.log(`\n${i + 1}. ${s.title} (${s.chart}, score ${s.score.toFixed(2)})`)
      console.log(`   <${contract.component} ${Object.entries(s.props).map(([k, v]) => `${k}=${typeof v === "string" ? JSON.stringify(v) : `{${JSON.stringify(v)}}`}`).join(" ")} />`)
      for (const reason of s.reasons) console.log(`   - ${reason}`)
    })
    if (result.rejected.length) {
      console.log(`\n${de ? "Verworfen" : "Ruled out"}`)
      for (const r of result.rejected) console.log(`  - ${r.title}: ${r.reason}`)
    }
    const issues = [...dataIssues(detection), ...result.issues]
    if (issues.length) {
      console.log("")
      printIssues(issues, flags)
    }
    break
  }

  case "validate": {
    let spec
    try {
      spec = JSON.parse(read(file))
    } catch (error) {
      fail(`${file} is not valid JSON: ${error.message}`)
    }
    const chart = spec?.chart
    if (!CHART_NAMES.includes(chart)) {
      const issue = { code: "DATA_E_UNKNOWN_CHART", severity: "error", params: { chart: String(chart), allowed: CHART_NAMES.join(", "), suggestion: core.closest(String(chart ?? ""), CHART_NAMES) } }
      if (flags.json) console.log(JSON.stringify({ ok: false, issues: [formatIssue(issue, { locale: flags.locale })] }, null, 2))
      else printIssues([issue], flags)
      process.exit(1)
    }
    const props = { ...(spec.props ?? {}) }
    if (flags.data) {
      const input = loadData(flags.data)
      props.data = typeof input === "string" ? coerceRows(input, detect(input, flags)) : input
    }
    const issues = validateChart(CHART_CONTRACTS[chart], props)
    const blocking = issues.some((issue) => issue.severity === "error")
    if (flags.json) {
      console.log(JSON.stringify({ ok: !blocking, issues: issues.map((issue) => formatIssue(issue, { locale: flags.locale })) }, null, 2))
    } else if (!issues.length) {
      console.log(`${chart}: ${flags.locale === "de" ? "keine Probleme" : "no problems"}`)
    } else {
      console.log(`${chart}: ${issues.length} ${flags.locale === "de" ? "Meldung(en)" : "issue(s)"}`)
      printIssues(issues, flags)
    }
    if (blocking) process.exit(1)
    break
  }

  case "errors": {
    const wanted = file?.toUpperCase()
    if (wanted) {
      const known = checkCode(wanted)
      if (!known.ok) fail(`unknown code ${file}${known.suggestion ? `; did you mean ${known.suggestion}?` : ""}`)
    }
    const codes = wanted ? [wanted] : Object.keys(CATALOGUE)
    const entries = codes.map((errorCode) => ({ code: errorCode, ...CATALOGUE[errorCode], docs: formatIssue({ code: errorCode, severity: CATALOGUE[errorCode].severity, params: {} }).docs }))
    if (flags.json) {
      console.log(JSON.stringify(wanted ? entries[0] : entries, null, 2))
      break
    }
    for (const e of entries) {
      if (!wanted) {
        console.log(`${pad(e.code, 30)} ${e.severity}  ${e.dev[flags.locale].replace(/\s+/g, " ").slice(0, 80)}`)
        continue
      }
      console.log(`${e.code} (${e.severity}, ${e.area})`)
      console.log(`  ${flags.locale === "de" ? "Entwickler" : "developer"}: ${e.dev[flags.locale]}`)
      console.log(`  ${flags.locale === "de" ? "Nutzer" : "user"}: ${e.user[flags.locale]}`)
      console.log(`  ${flags.locale === "de" ? "Lösung" : "fix"}: ${e.fix[flags.locale]}`)
      console.log(`  ${e.docs}`)
    }
    break
  }

  default:
    fail(`unknown command ${command}; see \`node scripts/chart.mjs help\``)
}
