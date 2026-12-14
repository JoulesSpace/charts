/**
 * The agent docs, generated from the same sources as the library: the chart contracts (use and avoid rules,
 * channels, settings), the data types, the error catalogue, the style presets and the registry. One script
 * (`pnpm agent:generate`) writes them to `skill/` (an installable agent skill) and to `AGENTS.md`; the routes
 * `/llms.txt` and `/llms-full.txt` read the files it wrote, and `pnpm agent:check` fails when they are stale.
 *
 * Plain functions that return text, so the output is deterministic: the same contracts give the same files.
 */
import { chartPresets, chartTones, defaultChartStyle, presetStyles, type ChartStyle } from "@/components/charts/chart-style"
import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { CATALOGUE, ERROR_CODES, docsLink, errorsFor, type ErrorCode } from "@/lib/core/catalogue"
import { DATA_TYPE_INFO, DATA_TYPES, GEO_KINDS, MEASURE_TYPES, CATEGORY_TYPES, TEMPORAL_GRANULARITIES, parseTypeSpec } from "@/lib/core/data-types"
import { CHART_NAMES, FRAME_SETTINGS, INTENTS, INTENT_NAMES, type ChannelContract, type ChartContract, type ChartName, type SettingContract } from "@/lib/core/define"
import { AGGREGATES, DOWNSAMPLE_METHODS, PAYLOAD_VERSION } from "@/lib/core/payload/types"
import { REASON_TEXTS } from "@/lib/core/reasons"
import { SPEC_VERSION } from "@/lib/core/schema"
import { validateChart } from "@/lib/core/validate"
import { MCP_TOOL_NAMES } from "@/lib/mcp/tool-names"
import { SKILL_NAME } from "@/lib/skill-files"

export const SITE_URL = "https://joulesspace.github.io/charts"
const REPO_URL = "https://github.com/JoulesSpace/charts"

export type GeneratedFile = { path: string; content: string }

/** What the generator needs from `registry.json`. */
export type RegistryItem = { name: string; title?: string; description?: string; type?: string }

const registryUrl = (name: string) => `${SITE_URL}/r/${name}.json`
const code = (text: string) => `\`${text}\``
const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\n/g, " ")
const table = (head: string[], rows: string[][]) =>
  [`| ${head.join(" | ")} |`, `| ${head.map(() => "---").join(" | ")} |`, ...rows.map((row) => `| ${row.map(cell).join(" | ")} |`)].join("\n")
const contracts = () => CHART_NAMES.map((name) => CHART_CONTRACTS[name])
const titleOf = (name: ChartName) => CHART_CONTRACTS[name].title.en

// ---- minimal code per chart --------------------------------------------------------------------------------------

/** The smallest useful call of every chart. The generator checks each one against its contract. */
export type ChartSample = {
  data: Record<string, unknown>[]
  config: Record<string, { label: string; color?: string }>
  props: Record<string, unknown>
  title: string
  source?: string
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]

export const CHART_SAMPLES: Record<ChartName, ChartSample> = {
  area: {
    data: months.map((month, i) => ({ month, desktop: [186, 305, 237, 273, 209, 314][i], mobile: [80, 200, 120, 190, 130, 140][i] })),
    config: { desktop: { label: "Desktop", color: "var(--chart-1)" }, mobile: { label: "Mobile", color: "var(--chart-2)" } },
    props: { index: "month", stack: "stacked" },
    title: "Mobile visits doubled since January",
    source: "Web analytics",
  },
  bar: {
    data: [
      { region: "North", revenue: 4200 },
      { region: "South", revenue: 3100 },
      { region: "East", revenue: 2800 },
      { region: "West", revenue: 1900 },
    ],
    config: { revenue: { label: "Revenue (EUR)", color: "var(--chart-1)" } },
    props: { index: "region" },
    title: "North sells the most",
  },
  line: {
    data: months.map((month, i) => ({ month, visitors: [1200, 1350, 1280, 1500, 1720, 1810][i] })),
    config: { visitors: { label: "Visitors", color: "var(--chart-1)" } },
    props: { index: "month" },
    title: "Visitors grew every month since March",
  },
  pie: {
    data: [
      { device: "Mobile", share: 54 },
      { device: "Desktop", share: 38 },
      { device: "Tablet", share: 8 },
    ],
    config: { Mobile: { label: "Mobile", color: "var(--chart-1)" }, Desktop: { label: "Desktop", color: "var(--chart-2)" }, Tablet: { label: "Tablet", color: "var(--chart-3)" } },
    props: { nameKey: "device", valueKey: "share", donut: true },
    title: "More than half of all orders come from phones",
  },
  radar: {
    data: ["Speed", "Battery", "Camera", "Screen", "Price"].map((axis, i) => ({ axis, phoneA: [8, 6, 9, 7, 4][i], phoneB: [6, 9, 6, 8, 8][i] })),
    config: { phoneA: { label: "Phone A", color: "var(--chart-1)" }, phoneB: { label: "Phone B", color: "var(--chart-2)" } },
    props: { index: "axis" },
    title: "Phone B trades camera for battery and price",
  },
  radial: {
    data: [
      { goal: "Budget", used: 72 },
      { goal: "Tasks", used: 80 },
    ],
    config: { Budget: { label: "Budget", color: "var(--chart-1)" }, Tasks: { label: "Tasks", color: "var(--chart-2)" } },
    props: { nameKey: "goal", valueKey: "used", max: 100 },
    title: "On track: 80 % of the tasks done with 72 % of the budget",
  },
  composed: {
    data: months.map((month, i) => ({ month, revenue: [42, 45, 51, 49, 58, 63][i], margin: [0.18, 0.2, 0.22, 0.19, 0.24, 0.25][i] })),
    config: { revenue: { label: "Revenue (kEUR)", color: "var(--chart-1)" }, margin: { label: "Margin", color: "var(--chart-2)" } },
    props: { index: "month", series: [{ key: "revenue", type: "bar" }, { key: "margin", type: "line", axis: "right" }] },
    title: "Revenue and margin rose together",
  },
  scatter: {
    data: [
      { spend: 12, revenue: 40, channel: "Search" },
      { spend: 18, revenue: 52, channel: "Search" },
      { spend: 25, revenue: 61, channel: "Social" },
      { spend: 31, revenue: 70, channel: "Social" },
      { spend: 40, revenue: 74, channel: "Search" },
    ],
    config: {
      spend: { label: "Ad spend (kEUR)" },
      revenue: { label: "Revenue (kEUR)" },
      Search: { label: "Search", color: "var(--chart-1)" },
      Social: { label: "Social", color: "var(--chart-2)" },
    },
    props: { x: "spend", y: "revenue", group: "channel" },
    title: "More ad spend, more revenue, with returns flattening above 30",
  },
  pictogram: {
    data: [
      { role: "Engineers", answers: 120 },
      { role: "Designers", answers: 70 },
      { role: "Managers", answers: 45 },
    ],
    config: { Engineers: { label: "Engineers", color: "var(--chart-1)" }, Designers: { label: "Designers", color: "var(--chart-2)" }, Managers: { label: "Managers", color: "var(--chart-3)" } },
    props: { nameKey: "role", valueKey: "answers", unit: 10, unitLabel: "10 answers" },
    title: "Engineers sent more answers than everyone else together",
  },
  slope: {
    data: [
      { store: "Berlin", y2025: 42, y2026: 51 },
      { store: "Hamburg", y2025: 38, y2026: 35 },
      { store: "Munich", y2025: 30, y2026: 44 },
      { store: "Cologne", y2025: 25, y2026: 27 },
    ],
    config: { y2025: { label: "2025" }, y2026: { label: "2026" } },
    props: { index: "store" },
    title: "Munich overtook Hamburg in one year",
  },
  dumbbell: {
    data: [
      { screen: "Checkout", before: 3.1, after: 4.4 },
      { screen: "Search", before: 3.6, after: 4.1 },
      { screen: "Profile", before: 3.9, after: 3.8 },
      { screen: "Home", before: 4.2, after: 4.5 },
    ],
    config: { before: { label: "Before", color: "var(--chart-5)" }, after: { label: "After", color: "var(--chart-1)" } },
    props: { index: "screen", sort: "gap", arrow: true },
    title: "The redesign helped checkout most",
  },
  pyramid: {
    data: [
      { age: "0-19", women: 18, men: 19 },
      { age: "20-39", women: 24, men: 25 },
      { age: "40-59", women: 27, men: 27 },
      { age: "60-79", women: 22, men: 20 },
      { age: "80+", women: 9, men: 6 },
    ],
    config: { women: { label: "Women", color: "var(--chart-1)" }, men: { label: "Men", color: "var(--chart-2)" } },
    props: { index: "age" },
    title: "Women outnumber men from 60 on",
    source: "Made-up figures, in thousands",
  },
  diverging: {
    data: [
      { question: "Easy to start", disagree: 8, neutral: 12, agree: 80 },
      { question: "Good docs", disagree: 15, neutral: 25, agree: 60 },
      { question: "Fast enough", disagree: 30, neutral: 30, agree: 40 },
    ],
    config: {
      disagree: { label: "Disagree" },
      neutral: { label: "Neutral" },
      agree: { label: "Agree" },
    },
    props: { index: "question" },
    title: "Most find it easy to start; speed splits opinion",
  },
}

/** Checks every sample against its contract; returns one line per problem. */
export function checkSamples(): string[] {
  const problems: string[] = []
  for (const name of CHART_NAMES) {
    const sample = CHART_SAMPLES[name]
    for (const issue of validateChart(CHART_CONTRACTS[name], { data: sample.data, config: sample.config, ...sample.props })) {
      problems.push(`${name}: ${issue.code} ${JSON.stringify(issue.params)}`)
    }
  }
  return problems
}

function jsValue(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(jsValue).join(", ")}]`
  if (value && typeof value === "object") {
    const entries = Object.entries(value).map(([key, v]) => `${/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)}: ${jsValue(v)}`)
    return `{ ${entries.join(", ")} }`
  }
  return String(value)
}

function jsxProp(name: string, value: unknown): string {
  if (value === true) return name
  if (typeof value === "string") return `${name}=${JSON.stringify(value)}`
  return `${name}={${jsValue(value)}}`
}

/** The minimal code of a chart: import, data, config and the component call. */
export function sampleCode(name: ChartName): string {
  const contract = CHART_CONTRACTS[name]
  const sample = CHART_SAMPLES[name]
  const file = contract.registry
  const props = ["data={data}", "config={config}"]
  for (const [prop, value] of Object.entries(sample.props)) props.push(jsxProp(prop, value))
  props.push(jsxProp("title", sample.title))
  if (sample.source) props.push(jsxProp("source", sample.source))
  props.push(`className="h-72"`)
  return [
    "```tsx",
    `import { ${contract.component} } from "@/components/charts/${file}"`,
    "",
    "const data = [",
    ...sample.data.map((row) => `  ${jsValue(row)},`),
    "]",
    "",
    "const config = {",
    ...Object.entries(sample.config).map(([key, value]) => `  ${/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)}: ${jsValue(value)},`),
    "}",
    "",
    `<${contract.component}`,
    ...props.map((p) => `  ${p}`),
    "/>",
    "```",
  ].join("\n")
}

// ---- pieces of text ----------------------------------------------------------------------------------------------

function channelRules(channel: ChannelContract): string[] {
  const rules: string[] = []
  if (channel.required && !channel.defaultsToConfig) rules.push("required")
  if (channel.defaultsToConfig) rules.push("defaults to the keys of `config`")
  if (channel.multiple) rules.push("a list of field names")
  if (channel.maxFields) rules.push(`at most ${channel.maxFields} fields read well`)
  if (channel.minCategories) rules.push(`at least ${channel.minCategories} distinct values`)
  if (channel.maxCategories) rules.push(`at most ${channel.maxCategories} distinct values`)
  if (channel.unique) rules.push("each value once")
  if (channel.sorted) rules.push("in order")
  if (channel.nonNegative) rules.push("no values below zero")
  if (channel.uncertainty) rules.push(channel.perSeries ? "`{ seriesKey: errorField }`, each value a number or `[below, above]`" : "a number or `[below, above]` per row")
  if (channel.atMostSetting) rules.push(`values up to the setting ${code(channel.atMostSetting)}`)
  return rules
}

function settingValue(setting: SettingContract): string {
  if (setting.type === "enum") return (setting.values ?? []).map((v) => code(JSON.stringify(v))).join(" | ")
  if (setting.shape) return code(setting.shape)
  return setting.type
}

function settingDefault(setting: SettingContract): string {
  return setting.default === undefined ? "" : code(JSON.stringify(setting.default))
}

function avoidLine(rule: ChartContract["avoidFor"][number]): string {
  const instead = [rule.instead ? `use the ${titleOf(rule.instead).toLowerCase()} (${code(rule.instead)})` : "", rule.hint?.en ?? ""].filter(Boolean)
  return `${rule.when.en}${instead.length ? ` Instead: ${instead.join("; ")}.` : ""}`
}

function chartsOfError(errorCode: ErrorCode): string {
  const charts: "all" | readonly ChartName[] = CATALOGUE[errorCode].charts
  if (charts === "all") return "all charts"
  return charts.length ? charts.join(", ") : "outside a chart (CSV, schema, auto-select)"
}

/** The decision rules by intent: which charts are made for what, the best first. */
function intentTable(): string {
  const rows = INTENTS.map((intent) => {
    const first = contracts().filter((c) => c.intents[0] === intent).map((c) => code(c.name))
    const also = contracts().filter((c) => c.intents.includes(intent) && c.intents[0] !== intent).map((c) => code(c.name))
    return [INTENT_NAMES[intent].en, code(intent), first.join(", ") || "-", also.join(", ") || "-"]
  })
  return table(["The chart should show", "intent", "Made for it", "Also works"], rows)
}

function decisionList(): string {
  return contracts()
    .map((c) => {
      const avoid = c.avoidFor.filter((rule) => rule.instead).map((rule) => `${rule.when.en.replace(/\.$/, "")} -> ${code(rule.instead!)}`)
      return `- **${code(c.name)} ${c.title.en}** (${code(c.component)}): ${c.useFor[0].en}${avoid.length ? ` Not for: ${avoid.join("; ")}.` : ""}`
    })
    .join("\n")
}

const STYLE_KNOBS: { key: keyof ChartStyle; label: string; show?: (v: unknown) => string }[] = [
  { key: "tone", label: "tone" },
  { key: "strokeWidth", label: "line width" },
  { key: "radius", label: "corner radius" },
  { key: "grid", label: "grid" },
  { key: "valueAxis", label: "value axis", show: (v) => (v === undefined ? "chart default" : v ? "shown" : "hidden") },
  { key: "valueLabels", label: "value labels", show: (v) => (v === undefined ? "chart default" : v ? "on" : "off") },
  { key: "numberFormat", label: "numbers" },
  { key: "legend", label: "legend", show: (v) => (v === undefined ? "chart default" : String(v)) },
  { key: "palette", label: "palette use" },
  { key: "dots", label: "markers on lines", show: (v) => (v ? "yes" : "no") },
  { key: "animation", label: "motion", show: (v) => (v === false ? "none" : v === undefined ? "Recharts default" : `${(v as { duration: number }).duration} ms`) },
]

/** What each preset is for. The generator stops when a preset has no entry, so a new preset gets one. */
const PRESET_PURPOSE: Record<string, string> = {
  research: "papers, theses, lab reports",
  business: "reports, slides, board decks",
  marketing: "landing pages, social posts",
  editorial: "articles and data stories",
  dashboard: "apps and live screens",
}

function presetTable(): string {
  const missing = chartPresets.filter((p) => !PRESET_PURPOSE[p])
  if (missing.length) throw new Error(`agent-docs: describe the preset(s) ${missing.join(", ")} in PRESET_PURPOSE`)
  const columns = ["(none)", ...chartPresets]
  const styles: ChartStyle[] = [defaultChartStyle, ...chartPresets.map((p) => presetStyles[p])]
  const show = (knob: (typeof STYLE_KNOBS)[number], value: unknown) => (knob.show ? knob.show(value) : value === undefined ? "-" : String(value))
  return table(
    ["", ...columns.map(code)],
    [["for", "the library default", ...chartPresets.map((p) => PRESET_PURPOSE[p])], ...STYLE_KNOBS.map((knob) => [knob.label, ...styles.map((s) => show(knob, s[knob.key]))])]
  )
}

const durationUnits = (() => {
  const result = parseTypeSpec("duration:?")
  return "error" in result ? result.error.allowed : []
})()

// ---- the skill ---------------------------------------------------------------------------------------------------

const SKILL_DESCRIPTION =
  "Pick, build and fix charts with the charts library from " + SITE_URL + " (React, shadcn/ui registry, Recharts): " +
  "which chart fits which data and why, data types and how they are detected, honest defaults, style presets, the " +
  "props of every chart, and every error code with its fix. Use when the user asks to chart, plot, graph or " +
  "visualize data, add a chart or dashboard to a React or Next.js app, pick a chart for a CSV, JSON or table, asks " +
  "\"which chart should I use\", installs charts from the registry, or sees an error code such as CHART_E_... or " +
  "DATA_W_... in the console."

function skillMd(): string {
  return `---
name: ${SKILL_NAME}
description: ${JSON.stringify(SKILL_DESCRIPTION)}
---

# Charts: which chart when, and how to build it

Generated from the chart contracts of ${SITE_URL} (spec ${SPEC_VERSION}); do not edit by hand. The charts are React
components copied into the project with the shadcn CLI. Every chart checks its props against a contract and reports
problems with a stable code (${code("CHART_E_FIELD_MISSING")}, ${code("DATA_W_CSV_FIELD_COUNT")}) that says how to fix them.

## Workflow

1. **Look at the data first.** Name the type of every column: ${DATA_TYPES.filter((t) => t !== "unknown").map(code).join(", ")}.
   In the project, ${code("detectColumns(rowsOrCsvText)")} from ${code("@/lib/core/detect")} (registry items ${code("chart-core")} or
   ${code("auto-chart")}) does it and says why; outside it,
   ${code("node scripts/chart.mjs suggest data.csv")} in a checkout of the library. See [data types](references/data-types.md).
2. **Ask what the chart should show** (trend, comparison, ranking, parts of a whole, relationship, distribution,
   profile, progress) and pick with the rules below. When unsure, rank with ${code("suggestCharts(detection)")}: it returns
   the props and the reasons. Full rules: [which chart when](references/which-chart.md).
3. **Install** the chart from the registry: ${code(`npx shadcn@latest add ${registryUrl("<chart>-chart")}`)}. See [install](references/install.md).
4. **Write the call** with the minimal code of [components](references/components.md): ${code("data")} (one object per row),
   ${code("config")} (label and color per series), and the channel props (${code("index")}, ${code("series")}, ${code("nameKey")}, ${code("valueKey")}, ${code("x")}, ${code("y")}).
5. **Say what it shows**: ${code("title")} is the takeaway as a sentence ("Visitors doubled since March"), not the
   column names; ${code("source")} names where the data comes from. Mark what a reader would ask about with
   ${code("annotations")} (an event, a target, a period), keep the series of the story in colour with ${code("highlight")}, and add
   ${code("showExplanation")} for a generated "How to read this" line. See [annotations and explanations](#annotations-and-explanations).
6. **Pick a preset** for where the chart lives instead of tuning settings: ${chartPresets.map(code).join(", ")}; ${code("tone")} ${chartTones.map(code).join(", ")}.
   See [presets](references/presets.md).
7. **Large data or a backend?** Do not send millions of rows to the browser: build a chart payload (aggregated,
   binned, top N, downsampled) on the server with ${code("buildPayload")} (TypeScript) or ${code("charts.build_payload")} (Python:
   pandas, Polars, DuckDB) and load it with ${code("useChartData(url)")}. See [backend data](references/backend-data.md).
8. **Read the console.** A chart that cannot draw shows a short message to the user and logs the code, the
   developer message, the fix and a docs link. Look the code up in [errors](references/errors.md), fix the props
   or the data, never silence it.

## Which chart when

${intentTable()}

${decisionList()}

Beyond this library: one measure's distribution needs a histogram or a box plot; more than about 30 categories
need a top N plus "Other", or a table.

## Honest defaults (do not break them)

- Bars start at zero; a bar's length is its value. Do not cut the value axis of bars or areas.
- Parts of a whole (pie) need two to six parts with no values below zero that add up to a whole; averages and
  rates are not parts.
- One value axis holds one unit. Two units (money and percent) go into the composed chart, bars on the left axis,
  a line on the right axis; never more than two measures on two axes.
- Series on one axis should be of similar size; a series ten times smaller looks flat. Leave it out or chart it
  apart.
- Time runs left to right, in order, one row per point in time. Repeated points in time are summed first.
- Colors come from the theme tokens ${code("var(--chart-1)")} to ${code("var(--chart-5)")}; never hard-code hex colors, so
  light and dark mode and the user's brand keep working.
- Missing values stay missing (a gap), they are not zero.

## Annotations and explanations

Every chart describes itself: without a ${code("description")}, the text for screen readers is generated from the
data it draws (trend, extremes, shares, crossings), in the language of ${code("ChartMessagesProvider")}. Do not write a
${code("description")} that only repeats the numbers; write one when the point is something the data cannot say.

${"```tsx"}
<LineChart
  data={rows}
  config={config}
  index="month"
  title="Sign-ups doubled after the launch"
  annotations={[
    { type: "line", axis: "index", value: "Apr", label: "Launch" },
    { type: "line", value: 400, label: "Target" },
    { type: "range", from: "Jun", to: "Aug", label: "Campaign" },
    { type: "point", x: "Feb", label: "Outage" },
  ]}
  insights={["max"]}
  showExplanation
/>
${"```"}

- ${code("annotations")}: positions are data values (a category of ${code("index")}, a number on the value axis), never pixels;
  callouts place themselves without overlapping. Labels: a few words. Pie: ${code("point")} on a slice name; radar:
  ${code("point")} with ${code("series")}; radial: none. Pictogram: ${code("point")} on a category; slope and dumbbell:
  ${code("point")} on a row, value lines and zones; pyramid: ${code("point")} on a band with ${code("series")} the group,
  ${code('axis: "index"')} lines and bands; diverging: ${code("point")} on an item, value and index lines and bands.
- ${code("highlight")}: one or two keys, the rest turns grey; use it instead of a palette with many strong colors.
  Pictogram, slope, dumbbell and diverging highlight rows (categories, items), the pyramid one of its two groups.
- ${code("insights")}: ${code("true")} or ${code('["max", "min", "change", "cross"]')}; automatic callouts make room for yours.
- ${code("explain(rows, contract, props, { locale })")} from ${code("@/lib/core/explain")} returns the same text and its facts
  without React (registry item ${code("chart-core")}); ${code("ChartExplanation")} shows it anywhere (registry item ${code("chart-annotations")}).

## Data each chart takes

${table(
  ["Chart", "Channel props (accepted types)", "Rows"],
  contracts().map((c) => [
    `${code(c.name)} ${code(c.component)}`,
    Object.values(c.channels)
      .filter((ch) => !ch.uncertainty)
      .map((ch) => `${code(ch.prop)}${ch.required && !ch.defaultsToConfig ? "*" : ""}: ${ch.accepts.join(", ")}`)
      .join("; "),
    c.minRows ? `${c.minRows}+` : "1+",
  ])
)}

\\* required. Series props default to the keys of ${code("config")}.

## References

- [which-chart.md](references/which-chart.md): every chart with use and avoid rules and the data it accepts
- [data-types.md](references/data-types.md): the types, their facets, how they are detected, the one-line schema
- [components.md](references/components.md): install, minimal code and every prop of every chart
- [presets.md](references/presets.md): style presets and tone
- [errors.md](references/errors.md): every error code, what it means and how to fix it
- [install.md](references/install.md): registry items and setup
- [auto-select.md](references/auto-select.md): detection and ranking in code, the local CLI and the MCP server
- [backend-data.md](references/backend-data.md): chart payloads built on a server (TypeScript, Python), zoom round trips

Machine-readable: ${SITE_URL}/schema/contracts.json (contracts, types, errors) and
${SITE_URL}/schema/chart-props.schema.json (JSON Schema of ${code("{ chart, props }")}), and
${SITE_URL}/schema/payload.v1.schema.json (the chart payload a backend sends).
`
}

function whichChartMd(): string {
  const parts = contracts().map((c) => {
    const channels = Object.values(c.channels).map((ch) => {
      const rules = channelRules(ch)
      return `- ${code(ch.prop)}: ${ch.label.en}. Accepts ${ch.accepts.join(", ")}${rules.length ? `; ${rules.join(", ")}` : ""}.`
    })
    return `## ${c.title.en} (${code(c.name)})

${c.description.en} Component ${code(c.component)}, registry item ${code(c.registry)}. Made for: ${c.intents.map((i) => INTENT_NAMES[i].en).join(", ")}.${c.minRows ? ` Needs at least ${c.minRows} rows.` : ""}

**Use for**

${c.useFor.map((rule) => `- ${rule.en}`).join("\n")}

**Avoid for**

${c.avoidFor.map((rule) => `- ${avoidLine(rule)}`).join("\n")}

**Data**

${channels.join("\n")}`
  })
  return `# Which chart when

Generated from the chart contracts; the same rules drive the docs, the prop checks and the auto-select.

## By intent

${intentTable()}

## Measures and categories

- Measures (can be summed or averaged, go on a value axis): ${MEASURE_TYPES.map(code).join(", ")}.
- Categories (split rows into groups): ${CATEGORY_TYPES.map(code).join(", ")}.
- ${code("temporal")} is time; ${code("geo")} country and region names can act as categories; ${code("id")} and ${code("text")} are never charted directly.

${parts.join("\n\n")}
`
}

function dataTypesMd(): string {
  const reasons = REASON_TEXTS.en
  return `# Data types and how they are detected

Generated from ${code("lib/core/data-types.ts")} and the reasons of ${code("lib/core/detect.ts")}.

${table(
  ["Type", "Means", "Examples"],
  DATA_TYPES.map((type) => [code(type), `${DATA_TYPE_INFO[type].label.en}: ${DATA_TYPE_INFO[type].description.en}`, DATA_TYPE_INFO[type].examples.map((e) => code(e)).join(", ") || "-"])
)}

## Facets

- ${code("temporal")} granularity, coarse to fine: ${TEMPORAL_GRANULARITIES.map(code).join(", ")}.
- ${code("geo")} kind: ${GEO_KINDS.map(code).join(", ")}.
- ${code("currency")}: an ISO 4217 code (${code("EUR")}); missing when only the column name hints at money.
- ${code("percent")}: scale ${code("0-1")} or ${code("0-100")}.
- ${code("duration")} unit: ${durationUnits.map(code).join(", ")}; ${code("quantitative")} may carry a unit (${code("kg")}).
- ${code("ordinal")}: the levels, lowest first.

## How detection decides

${code("detectColumns(input, options)")} reads rows (array of objects), columns (${code("{ a: [...] }")}), CSV text or an Arrow
table. Per column it returns ${code("type")}, ${code("facets")}, ${code("confidence")} (0 to 1), ${code("cardinality")}, ${code("nulls")}, ${code("isUnique")},
${code("min")}/${code("max")}, ${code("samples")}, likely ${code("roles")} and the ${code("reasons")}, each with a stable code. The reasons it can give:

${Object.entries(reasons)
  .map(([key, text]) => `- ${code(key)}: ${text}`)
  .join("\n")}

Empty cells (${code('""')}, ${code("NA")}, ${code("n/a")}, ${code("-")}, ...) count as nulls, not as values. German numbers (${code("1.234,5")}) and dates
(${code("01.03.2026")}) are read; after a ${code(";")} delimiter the decimal separator defaults to ${code(",")}.

## Options

- ${code("schema")}: override types, ${code('{ revenue: "currency:EUR", month: "temporal:month", code: "nominal" }')} or the same as one line of text
  (${code('"revenue: currency:EUR, month: temporal:month"')}). Bad entries come back in ${code("schemaErrors")} with a suggestion.
- ${code("dayFirst")}: read ${code("03/04/2026")} as 3 April (default month first; German dotted dates are always day first).
- ${code("decimal")}: ${code('","')} or ${code('"."')} when the data cannot tell.
- ${code("excelDates")}: read integers 20000 to 80000 as Excel date serials (off by default).
- ${code("locale")}: ${code('"en"')} or ${code('"de"')} for the reasons.

## One-line schema syntax

${code("type")} or ${code("type:facet")}: ${code("temporal:month")}, ${code("currency:EUR")}, ${code("percent:0-1")}, ${code("percent:0-100")},
${code("geo:lat")}, ${code("geo:country")}, ${code("duration:min")}, ${code("quantitative:kg")}, ${code("ordinal:low|medium|high")}.
`
}

/** The docs of one chart: description, install command, minimal code, data props, settings and error codes. */
export function chartDocsMd(name: ChartName): string {
  const c = CHART_CONTRACTS[name]
  const channels = table(
    ["Prop", "Takes", "Rules"],
    Object.values(c.channels).map((ch) => [code(ch.prop), `${ch.label.en} (${ch.accepts.join(", ")})`, channelRules(ch).join(", ")])
  )
  const settings = table(
    ["Prop", "Type", "Default", "What it does"],
    Object.entries(c.settings).map(([key, s]) => [code(s.item ? `${s.item}[].${key}` : key), settingValue(s), settingDefault(s), s.description.en])
  )
  return `## ${c.component}

${c.description.en}

${"```bash"}
npx shadcn@latest add ${registryUrl(c.registry)}
${"```"}

${sampleCode(c.name)}

**Data props** (plus ${code("data")} and ${code("config")})

${channels}

**Settings**

${settings}

Error codes it can raise: ${errorsFor(c.name).map(code).join(", ")}.`
}

/** The props every chart shares (title, source, loading, ...), as a table. */
export function frameSettingsMd(): string {
  return table(
    ["Prop", "Type", "Default", "What it does"],
    Object.entries(FRAME_SETTINGS).map(([name, s]) => [code(name), settingValue(s), settingDefault(s), s.description.en])
  )
}

function componentsMd(registry: RegistryItem[]): string {
  const known = new Set(registry.map((item) => item.name))
  const frame = table(
    ["Prop", "Type", "Default", "What it does"],
    Object.entries(FRAME_SETTINGS).map(([name, s]) => [code(name), settingValue(s), settingDefault(s), s.description.en])
  )
  const charts = contracts().map((c) => {
    if (!known.has(c.registry)) throw new Error(`agent-docs: the registry has no item ${c.registry}`)
    return chartDocsMd(c.name)
  })
  return `# Components

Generated from the chart contracts; every sample below is checked against its contract when the file is generated.

## Shared by every chart

- ${code("data")}: an array of row objects, one per category or point in time. CSV text: parse it first (${code("parseCsv")},
  ${code("detectColumns")} and ${code("coerceRows")}, see [auto-select](auto-select.md)), or use ${code("AutoChart")}, which takes CSV text.
- ${code("config")}: ${code('{ [key]: { label, color } }')}; for series charts the keys are the value fields; for pie and radial
  the keys are the category values (one color per part); for scatter, ${code("x")} and ${code("y")} keys label the axes and the
  ${code("group")} values get the colors. Colors: ${code("var(--chart-1)")} to ${code("var(--chart-5)")}.
- ${code("className")}: the chart fills its parent's width; give it a height (${code("h-72")}) when the parent has none.
- ${code("preset")}: ${chartPresets.map(code).join(", ")}; ${code("tone")}: ${chartTones.map(code).join(", ")}. See [presets](presets.md).
- ${code("annotations")}, ${code("highlight")}, ${code("insights")}, ${code("showExplanation")}: notes in data coordinates, one series in
  colour, automatic callouts and a generated explanation; see the table and the skill's "Annotations and explanations".

${frame}

${charts.join("\n\n")}

## AutoChart

${code("AutoChart")} (registry item ${code("auto-chart")}) takes rows or CSV text, detects the types, picks the best chart and
shows the reason. Overrides: ${code("schema")}, ${code("chart")}, ${code("chartProps")}, ${code("intent")}, ${code("showReason")}.

${"```tsx"}
import { AutoChart } from "@/components/charts/auto-chart"

<AutoChart data={csvText} intent="trend" />
${"```"}
`
}

function presetsMd(): string {
  return `# Style presets and tone

Generated from ${code("components/charts/chart-style.ts")}. A preset says what the chart is for; it never sets colors, it
decides how the active palette and theme are used. ${code("tone")} moves any preset towards ${code("serious")} (thinner, square,
no motion) or ${code("playful")} (bolder, rounder, livelier); without it a preset keeps its own tone.

${"```tsx"}
<BarChart data={data} config={config} index="month" preset="business" />
<LineChart data={data} config={config} index="month" preset="research" tone="playful" />
${"```"}

${presetTable()}

For a page or the whole app:

${"```tsx"}
import { ChartStyleProvider } from "@/components/charts/chart-style"

<ChartStyleProvider preset="dashboard" tone="serious">{children}</ChartStyleProvider>
${"```"}

Which setting wins, weakest first: the library default, ${code("ChartStyleProvider")}, the chart's ${code("preset")} and ${code("tone")},
the chart's own props (${code("showGrid")}, ${code("showLegend")}, ${code("showLabels")}, ${code("strokeWidth")}, ${code("radius")}, ...).

Pick by where the chart lives: a paper or thesis ${code("research")}; a report or slide ${code("business")}; a landing page or post
${code("marketing")}; an article ${code("editorial")} (first series in color, the rest grey); an app screen ${code("dashboard")}.
`
}

function errorsMd(): string {
  const groups: [string, string][] = [
    ["error", "E: the chart cannot be drawn as asked; it shows a message instead."],
    ["warning", "W: drawn, but probably not as meant."],
    ["info", "I: for your information."],
  ]
  return `# Error codes

Generated from the error catalogue (${code("lib/core/catalogue.ts")}). Codes start with ${code("CHART_")} (chart props and data)
or ${code("DATA_")} (CSV, schemas, auto-select); the letter after it is the severity. ${groups.map(([, text]) => text).join(" ")}

## How to read and fix one

A chart logs one line per problem: ${code("CODE: developer message Fix: hint docs-link")}. Find the code below, apply the fix
to the props or the data, reload. Placeholders in braces (${code("{prop}")}, ${code("{field}")}) are filled with the real names.
When a message ends in "Did you mean ...?", the suggestion is the closest valid name.

Replace the text people see, per chart or for the whole app, without hiding the problem:

${"```tsx"}
<BarChart messages={{ CHART_E_FIELD_MISSING: { user: "Data is still being prepared." } }} ... />
${"```"}

In code: ${code("validateChart(contract, props)")} returns the issues, ${code("issueText(issue)")} formats one line, and
${code("node scripts/chart.mjs validate spec.json")} checks a ${code("{ chart, props }")} spec from the command line.

${ERROR_CODES.map((errorCode) => {
  const e = CATALOGUE[errorCode]
  return `## ${errorCode}

${e.severity}, ${e.area}, ${chartsOfError(errorCode)}.

- Developer: ${e.dev.en}
- User sees: ${e.user.en}
- Fix: ${e.fix.en}
- Docs: ${docsLink(errorCode)}`
}).join("\n\n")}
`
}

function installMd(registry: RegistryItem[]): string {
  const rows = registry.map((item) => [code(item.name), item.description ?? item.title ?? "", registryUrl(item.name)])
  return `# Install

The charts are shadcn/ui registry items: the CLI copies their source into the project (${code("components/charts/")},
${code("lib/core/")}), so the project owns the code. Generated from ${code("registry.json")}.

1. The project needs shadcn/ui: without a ${code("components.json")}, run ${code("npx shadcn@latest init")}.
2. Add one chart: ${code(`npx shadcn@latest add ${registryUrl("bar-chart")}`)}.
3. Or every chart at once: ${code(`npx shadcn@latest add ${registryUrl("all")}`)}.
4. Import from ${code("@/components/charts/<item>")} and pass the data as props.

${table(["Item", "What it is", "URL"], rows)}

## This skill

- Claude Code: copy the folder into ${code(`.claude/skills/${SKILL_NAME}/`)} of the project (or ${code(`~/.claude/skills/${SKILL_NAME}/`)} for all projects),
  or run ${code(`npx shadcn@latest add ${registryUrl("chart-skill")}`)}, which writes it there.
- Download: ${SITE_URL}/skill.zip, or the raw files under ${SITE_URL}/skill/SKILL.md.
- Other agents (Codex, Cursor, Copilot, Gemini): point them at ${code("SKILL.md")} from their rules file
  (${code("AGENTS.md")}, ${code(".cursor/rules")}), or give them ${SITE_URL}/llms.txt.

Source: ${REPO_URL}
`
}

function autoSelectMd(): string {
  return `# Detection and ranking in code, the local CLI and the MCP server

## In the project

${"```ts"}
import { coerceRows, detectColumns } from "@/lib/core/detect"
import { suggestCharts } from "@/lib/core/rank"

const detection = detectColumns(csvText)          // types per column, with reasons
const { suggestions, rejected, issues } = suggestCharts(detection, { intent: "trend" })
const best = suggestions[0]                        // { chart, props, fields, reasons, summary, score }
const rows = coerceRows(csvText, detection)        // numbers and dates as values
${"```"}

Then render ${code("best.chart")} with ${code("data={rows}")}, a ${code("config")} entry per field in ${code("best.fields")}, and ${code("{...best.props}")}.
${code("rejected")} lists the charts ruled out, each with the contract rule that ruled it out.

Options of ${code("suggestCharts")}: ${code("intent")} (${INTENTS.map(code).join(", ")}), ${code("chart")} (put one chart first),
${code("props")} (replace picked props), ${code("exclude")}, ${code("limit")} (default 3), ${code("locale")}.

The ranking is rule-based and deterministic: a point in time with numbers gets a line (bars for a few periods,
bars plus a line on a second axis for two units); categories with numbers get bars, lying when the names are
long; two to six parts of a whole get a pie; two numbers get a scatter.

## Local CLI (no network, no key)

In a checkout of the library (Node 22.18 or newer):

${"```bash"}
node scripts/chart.mjs detect data.csv              # the type of every column, with reasons
node scripts/chart.mjs suggest data.csv             # the ranking with props and reasons
node scripts/chart.mjs suggest data.csv --intent share --schema "code: nominal"
node scripts/chart.mjs validate spec.json           # check { chart, props } against the contract
node scripts/chart.mjs validate spec.json --data data.csv
node scripts/chart.mjs errors CHART_E_FIELD_MISSING # explain an error code
${"```"}

Add ${code("--json")} for machine-readable output and ${code("--locale de")} for German. ${code("validate")} exits with 1 when a chart
cannot be drawn.

## MCP server (no network, no key)

The same checks as tools for any MCP client (Claude Code, Cursor and others), over stdio, from a checkout:

${"```bash"}
claude mcp add charts -- node /path/to/charts/scripts/mcp-server.mjs
${"```"}

Tools: ${MCP_TOOL_NAMES.map(code).join(", ")}. Setup for other clients: ${SITE_URL}/docs/mcp
`
}

function backendDataMd(): string {
  return `# Backend data: chart payloads built on a server

A chart should not get a million rows. Build a **chart payload** where the data lives (an API route, a worker, a
notebook, a nightly job) and send the browser a few thousand prepared points. The payload (version ${PAYLOAD_VERSION}) names the
chart, says which field feeds which channel (${code("encoding")}: the chart's own props), carries the data as rows or
columns, describes every field (type, label, unit, number format, time step) and lists what was done
(${code("meta.transforms")}). ${code("aggregates")} hold count, sum, min, max and mean of every measure over all source rows, so
totals stay honest after downsampling. JSON Schema: ${SITE_URL}/schema/payload.v1.schema.json.

## TypeScript (registry item ${code("chart-data")})

${"```ts"}
import { buildPayload } from "@/lib/core/payload/build"

const payload = buildPayload(rowsOrColumns, {
  chart: "line", index: "time", series: ["value"],
  points: 1000,                 // most rows a long series keeps
  window: [from, to],           // the visible part, from the request (zoom)
  digits: 2,
})
${"```"}

Options: ${code("chart")}, channels (${code("index")}/${code("series")}, ${code("nameKey")}/${code("valueKey")}, ${code("x")}/${code("y")}/${code("size")}/${code("group")}, ${code("errors")}),
${code("groupBy")} + ${code("maxSeries")} (a long table: one series per category, the rest as "Others"), ${code("aggregate")}
(${AGGREGATES.map(code).join(", ")}), ${code("timeUnit")} (year to second, weeks start on Monday), ${code("bin")} (${code("{ step }")} or
${code("{ maxBins }")}, counts per bin, empty bins kept), ${code("topN")} (${code("{ n, others, by }")}), ${code("sort")}
(${code("index")}, ${code("value-desc")}, ${code("value-asc")}), ${code("window")}, ${code("points")}, ${code("downsample")} (${DOWNSAMPLE_METHODS.map(code).join(", ")},
${code("{ method: \"mean\", envelope: true }")} adds the range as an error band), ${code("layout")} (${code("rows")}, ${code("columns")}), ${code("fields")} (type,
label, unit, format, color per field), ${code("digits")}, ${code("props")} (title, source, ... travel with the data).

Use ${code("timeUnit")} plus ${code("aggregate")} for bars over time, ${code("bin")} for a distribution (histogram as bars), ${code("topN")} for
many categories, ${code("downsample")} (default LTTB on line, area and composed charts) for long series. Problems throw
${code("PayloadError")} with a catalogue code (${code("DATA_E_PAYLOAD_OPTION")}, ${code("CHART_E_FIELD_MISSING")}).

## Python (folder ${code("python/")} of the repository)

${"```python"}
import charts
payload = charts.build_payload(df_or_duckdb_relation, "line", index="time", series=["value"], points=1000)
charts.to_json(payload)    # or charts.to_arrow(payload) with pyarrow
${"```"}

Same options in snake_case (${code("group_by")}, ${code("time_unit")}, ${code("top_n")}, ...). pandas, Polars and DuckDB: large tables are
reduced inside the engine (partial aggregates per group; first, last, lowest and highest point per bucket for long
series), small ones give exactly the TypeScript payload.

## In the browser

${"```tsx"}
import { useChartData } from "@/components/charts/use-chart-data"

const chart = useChartData("/api/sensor", { width: 800 })   // or a function (request, signal) => payload, or a payload
<LineChart index="time" {...chart.props} />                   // data, config, channels, formatters, loading, issue
${"```"}

The hook shows the skeleton while loading and the catalogue message on failure (${code("DATA_E_PAYLOAD_FETCH")},
${code("DATA_E_PAYLOAD_INVALID")}, ${code("DATA_E_PAYLOAD_VERSION")}). Zoom and pan with ${code("chart.zoom(0.5)")}, ${code("chart.pan(0.25)")},
${code("chart.setWindow([from, to])")}, ${code("chart.reset()")}: it asks for the window as ${code("?from=&to=&points=")} (points in time as ISO
text), caches answers, serves a narrower window from a detailed answer and keeps the old picture while loading.
Write the endpoint to read those three query parameters and pass them to the builder as ${code("window")} and ${code("points")}.
`
}

/** The files of the skill, paths relative to the skill folder. */
export function skillFiles(registry: RegistryItem[]): GeneratedFile[] {
  return [
    { path: "SKILL.md", content: skillMd() },
    { path: "references/which-chart.md", content: whichChartMd() },
    { path: "references/data-types.md", content: dataTypesMd() },
    { path: "references/components.md", content: componentsMd(registry) },
    { path: "references/presets.md", content: presetsMd() },
    { path: "references/errors.md", content: errorsMd() },
    { path: "references/install.md", content: installMd(registry) },
    { path: "references/auto-select.md", content: autoSelectMd() },
    { path: "references/backend-data.md", content: backendDataMd() },
  ]
}

// ---- AGENTS.md for contributors ----------------------------------------------------------------------------------

export function agentsMd(scripts: Record<string, string>): string {
  const commands = ["lint", "types:check", "test", "build", "registry:check", "agent:generate", "agent:check"].filter((name) => scripts[name])
  return `# AGENTS.md

Instructions for coding agents working on this repository. Generated by ${code("pnpm agent:generate")} from the chart
contracts and ${code("package.json")}; edit ${code("lib/agent-docs.ts")}, not this file. Agents that build charts *with* the
library want the skill in ${code("skill/")} instead.

## What this is

A chart library delivered as a shadcn/ui registry, plus its docs site (Next.js, Fumadocs, static export to GitHub
Pages). Charts: ${CHART_NAMES.map((name) => `${code(CHART_CONTRACTS[name].component)}`).join(", ")}.

## Layout

- ${code("components/charts/")}: the chart components and their shared frame, style, messages and skeleton.
- ${code("lib/core/")}: framework-free data core. ${code("contracts/")} (one contract per chart: use and avoid rules, channels,
  settings), ${code("data-types.ts")}, ${code("detect.ts")} (type detection), ${code("csv.ts")}, ${code("validate.ts")}, ${code("rank.ts")} (auto-select),
  ${code("catalogue.ts")} (every error code, en and de), ${code("payload/")} (the chart payload: builder, reader, zoom round trips,
  JSON Schema).
- ${code("python/")}: the Python package (same payload; pandas, Polars, DuckDB); models and schema generated by
  ${code("pnpm payload:generate")}, tests with ${code("pytest")}, lint with ${code("ruff")}. ${code("tests/payload-fixtures/")}: shared fixtures both builders must match.
- ${code("content/docs/")}: docs pages, ${code("page.mdx")} in English and ${code("page.de.mdx")} in German side by side.
- ${code("registry.json")}: the registry items; every file an item imports must ship with it.
- ${code("skill/")}, ${code("AGENTS.md")}: generated agent docs. ${code("tests/")}: ${code("node --test")} suites, ${code("tests/real-csv/")} real open-data CSVs.

## Commands

${commands.map((name) => `- ${code(`pnpm ${name}`)}: ${code(scripts[name])}`).join("\n")}
- ${code("node scripts/chart.mjs suggest data.csv")}: local CLI for detection, ranking and validation.
- ${code("node scripts/mcp-server.mjs")}: the MCP server (stdio) with the same checks as tools; code in ${code("lib/mcp/")}.

Before a commit run lint, types:check, test, build and registry:check. Build with ${code("NEXT_PUBLIC_BASE_PATH=/charts")} to
test the GitHub Pages path (on Windows set it from PowerShell; Git Bash rewrites the value into a Windows path).

## Rules

- The contracts are the single source of chart rules. Change a rule there, then run ${code("pnpm agent:generate")}; CI fails
  when ${code("skill/")} or ${code("AGENTS.md")} is stale.
- A new error goes into ${code("lib/core/catalogue.ts")} with user, dev and fix texts in English and German.
- The payload format, its schema and the Python models change together: edit ${code("lib/core/payload/")}, run
  ${code("pnpm payload:generate")} (also part of ${code("agent:generate")}), and keep the Python builder in step until both pass the
  shared fixtures.
- Every docs page exists in English and German.
- Never hard-code colors in charts; use ${code("var(--chart-1)")} to ${code("var(--chart-5)")} and the theme tokens.
- A registry item ships every local file it imports and lists every package in ${code("dependencies")}
  (${code("pnpm registry:check")}).
- Keep commits small and conventional (${code("feat:")}, ${code("fix:")}, ${code("docs:")}, ${code("test:")}); note user-facing changes in ${code("CHANGELOG.md")}.
- Third-party code only under MIT-compatible licences, credited in ${code("NOTICE.md")}.
`
}

/** Every generated file, paths relative to the repository root. */
export function generatedFiles(registry: RegistryItem[], scripts: Record<string, string>): GeneratedFile[] {
  return [...skillFiles(registry).map((file) => ({ path: `skill/${file.path}`, content: file.content })), { path: "AGENTS.md", content: agentsMd(scripts) }]
}
