/**
 * The tools of the MCP server as plain functions: each takes JSON-ready input and returns JSON-ready output. They
 * only call the data core (`lib/core/`) and the generated agent docs (`lib/agent-docs.ts`), so the server says
 * exactly what the docs, the prop checks and `AutoChart` say. No network, no key, no React.
 */
import { chartDocsMd, frameSettingsMd, SITE_URL } from "@/lib/agent-docs"
import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { CATALOGUE, checkCode, docsLink, errorsFor, formatIssue, type ErrorCode, type FormattedIssue, type Issue } from "@/lib/core/catalogue"
import { closest, formatTypeSpec, type Locale } from "@/lib/core/data-types"
import { CHART_NAMES, INTENT_NAMES, INTENTS, type ChartContract, type ChartName, type Intent } from "@/lib/core/define"
import { coerceRows, describeColumn, detectColumns, type DetectInput, type DetectionResult } from "@/lib/core/detect"
import { explain, type ExplainFact, type ExplainKind, type ExplainProps } from "@/lib/core/explain"
import { safeFields } from "@/lib/core/keys"
import { suggestCharts, suggestionConfig } from "@/lib/core/rank"
import { validateChart } from "@/lib/core/validate"

/** Data as an agent has it: CSV text, an array of row objects, or columns (`{ field: values[] }`). */
export type DataInput = string | Record<string, unknown>[] | Record<string, unknown[]>

export type DetectArgs = {
  data: DataInput
  locale?: Locale
  /** Type overrides: "month: temporal:month, code: nominal" or `{ month: "temporal:month" }`. */
  schema?: string | Record<string, string>
  dayFirst?: boolean
  decimal?: "," | "."
}

export const EXPLAIN_KINDS: readonly ExplainKind[] = [...CHART_NAMES, "bar-race", "line-race", "tile-map"]

const registryUrl = (name: string) => `${SITE_URL}/r/${name}.json`
const installCommand = (contract: ChartContract) => `npx shadcn@latest add ${registryUrl(contract.registry)}`
const isChartName = (name: unknown): name is ChartName => typeof name === "string" && (CHART_NAMES as readonly string[]).includes(name)

function detect(args: DetectArgs): DetectionResult {
  return detectColumns(args.data as DetectInput, { locale: args.locale, schema: args.schema, dayFirst: args.dayFirst, decimal: args.decimal })
}

/** Problems found while reading the data (CSV lines, schema overrides), with their messages. */
function dataIssues(detection: DetectionResult, locale: Locale | undefined): (FormattedIssue & { line?: number })[] {
  const csv = (detection.csv?.issues ?? []).map((item) => ({ issue: { code: item.code as ErrorCode, severity: CATALOGUE[item.code as ErrorCode].severity, params: item.params } as Issue, line: item.line }))
  const schema = detection.schemaErrors.map((issue) => ({ issue: issue as Issue, line: undefined }))
  return [...csv, ...schema].map(({ issue, line }) => ({ ...formatIssue(issue, { locale }), ...(line ? { line } : {}) }))
}

/** CSV text becomes typed rows (numbers and dates as values); rows and columns pass through as rows. */
function toRows(data: DataInput, detectArgs: Omit<DetectArgs, "data"> = {}): Record<string, unknown>[] {
  if (Array.isArray(data)) return data
  return coerceRows(data as DetectInput, detect({ ...detectArgs, data }))
}

function unknownChart(chart: unknown, locale: Locale | undefined, allowed: readonly string[] = CHART_NAMES): FormattedIssue {
  const issue: Issue = {
    code: "DATA_E_UNKNOWN_CHART",
    severity: "error",
    params: { chart: String(chart), allowed: allowed.join(", "), suggestion: closest(String(chart ?? ""), allowed) },
  }
  return formatIssue(issue, { locale })
}

/** Input the tool cannot work with: `error` says what is wrong (the server flags these results as errors). */
function rejectChart(chart: unknown, locale: Locale | undefined, allowed: readonly string[] = CHART_NAMES) {
  const issue = unknownChart(chart, locale, allowed)
  return { ok: false as const, error: issue.dev, issues: [issue] }
}

// ---- list_charts -------------------------------------------------------------------------------------------------

export function listCharts(args: { locale?: Locale } = {}) {
  const locale = args.locale ?? "en"
  return {
    intents: INTENTS.map((intent) => ({ intent, means: INTENT_NAMES[intent][locale] })),
    charts: CHART_NAMES.map((name) => {
      const c = CHART_CONTRACTS[name]
      return {
        chart: name,
        component: c.component,
        title: c.title[locale],
        description: c.description[locale],
        intents: c.intents,
        useFor: c.useFor.map((text) => text[locale]),
        install: installCommand(c),
      }
    }),
  }
}

// ---- detect_types ------------------------------------------------------------------------------------------------

export function detectTypes(args: DetectArgs) {
  const detection = detect(args)
  return {
    rows: detection.rows,
    ...(detection.csv ? { csv: { delimiter: detection.csv.delimiter, decimal: detection.csv.decimalHint } } : {}),
    columns: detection.columns.map((c) => ({
      key: c.key,
      type: formatTypeSpec(c),
      means: describeColumn(c, args.locale),
      confidence: Math.round(c.confidence * 100) / 100,
      distinct: c.cardinality,
      empty: c.nulls,
      unique: c.isUnique,
      ...(c.min !== undefined ? { min: c.min, max: c.max } : {}),
      order: c.sortedness,
      samples: c.samples,
      roles: c.roles,
      reasons: c.reasons.map((reason) => reason.text),
      ...(c.isOverridden ? { overridden: true } : {}),
    })),
    issues: dataIssues(detection, args.locale),
  }
}

// ---- suggest_chart -----------------------------------------------------------------------------------------------

export type SuggestArgs = DetectArgs & {
  intent?: Intent
  chart?: string
  exclude?: string[]
  limit?: number
}

export function suggestChart(args: SuggestArgs) {
  const locale = args.locale ?? "en"
  const detection = detect(args)
  const result = suggestCharts(detection, {
    locale,
    intent: args.intent,
    chart: args.chart,
    exclude: args.exclude?.filter(isChartName),
    limit: args.limit ?? 3,
  })
  const rows = coerceRows(args.data as DetectInput, detection)
  return {
    columns: detection.columns.map((c) => ({ key: c.key, type: formatTypeSpec(c) })),
    suggestions: result.suggestions.map((s) => {
      const contract = CHART_CONTRACTS[s.chart]
      // config keys become CSS variables, so column names with spaces or umlauts are renamed, as AutoChart does
      const safe = safeFields(rows, s.props)
      const renamed = Object.fromEntries([...safe.renamed].filter(([original, key]) => original !== key))
      return {
        chart: s.chart,
        component: contract.component,
        title: s.title,
        score: Math.round(s.score * 100) / 100,
        props: safe.props,
        config: suggestionConfig({ chart: s.chart, props: safe.props }, safe.rows, safe.labels),
        ...(Object.keys(renamed).length ? { renameColumns: renamed } : {}),
        fields: s.fields,
        reasons: s.reasons,
        whenToAvoid: contract.avoidFor.map((rule) => ({ when: rule.when[locale], ...(rule.instead ? { instead: rule.instead } : {}), ...(rule.hint ? { hint: rule.hint[locale] } : {}) })),
        install: installCommand(contract),
      }
    }),
    rejected: result.rejected,
    issues: [...dataIssues(detection, locale), ...result.issues.map((issue) => formatIssue(issue, { locale }))],
    next:
      "Install the chart, pass typed rows as data (CSV values converted with coerceRows; rename columns as in renameColumns), " +
      "spread props and config on the component, give it a title that states the takeaway, and check the call with validate_props.",
  }
}

// ---- validate_props ----------------------------------------------------------------------------------------------

export type ValidateArgs = {
  chart: string
  props: Record<string, unknown>
  /** Takes the place of `props.data`; CSV text is read and typed first. */
  data?: DataInput
  locale?: Locale
}

export function validateProps(args: ValidateArgs) {
  const locale = args.locale ?? "en"
  if (!isChartName(args.chart)) return rejectChart(args.chart, locale)
  const props = { ...(args.props ?? {}) }
  if (args.data !== undefined) props.data = toRows(args.data, { locale })
  else if (typeof props.data === "string") props.data = toRows(props.data, { locale })
  const issues = validateChart(CHART_CONTRACTS[args.chart], props)
  return {
    ok: !issues.some((issue) => issue.severity === "error"),
    chart: args.chart,
    issues: issues.map((issue) => formatIssue(issue, { locale })),
  }
}

// ---- explain_chart -----------------------------------------------------------------------------------------------

export type ExplainArgs = {
  chart: string
  data: DataInput
  props?: ExplainProps
  locale?: Locale
}

export function explainChart(args: ExplainArgs): { ok: boolean; text?: string; sentences?: string[]; facts?: ExplainFact[]; error?: string; issues?: FormattedIssue[] } {
  const locale = args.locale ?? "en"
  if (!(EXPLAIN_KINDS as readonly string[]).includes(args.chart)) return rejectChart(args.chart, locale, EXPLAIN_KINDS)
  const result = explain(toRows(args.data, { locale }), args.chart as ExplainKind, args.props ?? {}, { locale })
  return { ok: true, text: result.text, sentences: result.sentences, facts: result.facts }
}

// ---- get_chart_docs ----------------------------------------------------------------------------------------------

export function getChartDocs(args: { chart: string }): { ok: true; markdown: string } | ReturnType<typeof rejectChart> {
  if (!isChartName(args.chart)) return rejectChart(args.chart, "en")
  const c = CHART_CONTRACTS[args.chart]
  const avoid = c.avoidFor.map((rule) => `- ${rule.when.en}${rule.instead ? ` Instead: \`${rule.instead}\`.` : ""}${rule.hint ? ` ${rule.hint.en}` : ""}`)
  const markdown = `${chartDocsMd(args.chart)}

**When to use**

${c.useFor.map((text) => `- ${text.en}`).join("\n")}

**When to avoid**

${avoid.join("\n")}

**Props every chart takes**

${frameSettingsMd()}

Docs page: ${SITE_URL}/docs/charts/${args.chart}
`
  return { ok: true, markdown }
}

// ---- explain_error -----------------------------------------------------------------------------------------------

export type ErrorInfo = { code: ErrorCode; severity: string; area: string; dev: string; user: string; fix: string; docs: string }

export function explainError(args: { code?: string; chart?: string; locale?: Locale }): {
  ok: boolean
  errors?: ErrorInfo[]
  error?: string
  suggestion?: string
  issues?: FormattedIssue[]
} {
  const locale = args.locale ?? "en"
  const entry = (code: ErrorCode): ErrorInfo => ({
    code,
    severity: CATALOGUE[code].severity,
    area: CATALOGUE[code].area,
    dev: CATALOGUE[code].dev[locale],
    user: CATALOGUE[code].user[locale],
    fix: CATALOGUE[code].fix[locale],
    docs: docsLink(code),
  })
  if (args.code) {
    const wanted = args.code.trim().toUpperCase()
    const known = checkCode(wanted)
    if (!known.ok) return { ok: false, error: `Unknown code ${args.code}.${known.suggestion ? ` Did you mean ${known.suggestion}?` : ""}`, ...(known.suggestion ? { suggestion: known.suggestion } : {}) }
    return { ok: true, errors: [entry(wanted as ErrorCode)] }
  }
  if (args.chart !== undefined && !isChartName(args.chart)) return rejectChart(args.chart, locale)
  const codes = args.chart ? errorsFor(args.chart as ChartName) : (Object.keys(CATALOGUE) as ErrorCode[])
  return { ok: true, errors: codes.map(entry) }
}
