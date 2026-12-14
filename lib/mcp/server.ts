/**
 * The MCP server of the library: the tools of `lib/mcp/tools.ts` with their input schemas and descriptions, for any
 * MCP client (Claude Code, Cursor, ...). `scripts/mcp-server.mjs` connects it to stdio. Local only: no network,
 * no key, read-only.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"

import { CHART_NAMES, INTENTS } from "@/lib/core/define"
import { SPEC_VERSION } from "@/lib/core/schema"
import { detectTypes, EXPLAIN_KINDS, explainChart, explainError, getChartDocs, listCharts, suggestChart, validateProps } from "@/lib/mcp/tools"
import type { McpToolName } from "@/lib/mcp/tool-names"

const locale = z.enum(["en", "de"]).optional().describe('Language of reasons and messages: "en" (default) or "de".')

const data = z
  .union([z.string(), z.array(z.record(z.string(), z.unknown())), z.record(z.string(), z.array(z.unknown()))])
  .describe("The data: CSV text (header line first; comma, semicolon or tab), an array of row objects, or columns { field: values[] }. A sample of a few hundred rows is enough.")

const detectOptions = {
  schema: z
    .union([z.string(), z.record(z.string(), z.string())])
    .optional()
    .describe('Type overrides when the detection guesses wrong: "month: temporal:month, code: nominal" or { "revenue": "currency:EUR" }.'),
  dayFirst: z.boolean().optional().describe("Read 03/04/2026 as 3 April (default: month first unless the data tells)."),
  decimal: z.enum([",", "."]).optional().describe("Decimal separator of numbers written as text, when the data cannot tell."),
}

const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }

const INSTRUCTIONS = `Tools of the charts library (React components installed with the shadcn CLI). To chart data:
1. suggest_chart with a sample of the data (CSV text or rows): the ranked charts, with props, config, reasons and when to avoid each.
2. get_chart_docs for the chosen chart: install command, minimal code, every prop.
3. Write the call, then validate_props with the props and the data: fix every error code until ok is true.
4. explain_chart gives the plain-language summary the chart shows; use it to check the title says the takeaway.
detect_types shows the type of every column and why; explain_error explains a code such as CHART_E_FIELD_MISSING from the browser console.`

/**
 * A tool result: the value as JSON text (markdown for docs). Input the tool cannot use (an unknown chart or code)
 * comes back with an `error` and is flagged as an error; a check that finds problems is a normal result.
 */
function reply(value: unknown) {
  const failed = Boolean(value && typeof value === "object" && "error" in value)
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2)
  return { content: [{ type: "text" as const, text }], ...(failed ? { isError: true } : {}) }
}

export function createServer(): McpServer {
  const server = new McpServer({ name: "charts", version: SPEC_VERSION }, { instructions: INSTRUCTIONS })
  const tool = <T extends z.ZodRawShape>(name: McpToolName, title: string, description: string, inputSchema: T, run: (args: z.infer<z.ZodObject<T>>) => unknown) =>
    server.registerTool(name, { title, description, inputSchema: inputSchema as z.ZodRawShape, annotations: { title, ...readOnly } }, (args: unknown) => reply(run(args as z.infer<z.ZodObject<T>>)))

  tool(
    "list_charts",
    "List charts",
    "Every chart of the library with what it is for (intents such as trend, compare, share), when to use it and its install command.",
    { locale },
    (args) => listCharts(args)
  )

  tool(
    "detect_types",
    "Detect column types",
    "The semantic type of every column of a data sample (quantitative, currency, percent, temporal with granularity, nominal, ordinal, geo, id, ...), with confidence, samples, likely roles and the reasons. Also reports broken CSV lines.",
    { data, locale, ...detectOptions },
    (args) => detectTypes(args)
  )

  tool(
    "suggest_chart",
    "Suggest a chart",
    "Rank the charts that fit a data sample. Each suggestion has the component, the props and config to draw it, the reasons, when to avoid it, and the install command; charts ruled out come with the rule that ruled them out.",
    {
      data,
      intent: z.enum(INTENTS).optional().describe("What the chart should show; boosts charts made for it."),
      chart: z.string().optional().describe(`Put this chart first: ${CHART_NAMES.join(", ")}.`),
      exclude: z.array(z.string()).optional().describe("Charts to leave out."),
      limit: z.number().int().min(1).max(CHART_NAMES.length).optional().describe("How many suggestions (default 3)."),
      locale,
      ...detectOptions,
    },
    (args) => suggestChart(args)
  )

  tool(
    "validate_props",
    "Validate chart props",
    "Check the props of a chart against its contract before it reaches the browser. Returns ok (false when the chart cannot draw) and every issue with its error code, severity, user message, developer message, fix hint and docs link.",
    {
      chart: z.string().describe(`The chart: ${CHART_NAMES.join(", ")}.`),
      props: z.record(z.string(), z.unknown()).describe("The component props: index, series, nameKey, valueKey, x, y, config, settings; data may be inside or given below."),
      data: data.optional().describe("Replaces props.data; CSV text is read and typed first."),
      locale,
    },
    (args) => validateProps(args)
  )

  tool(
    "explain_chart",
    "Explain a chart",
    "The plain-language summary a chart shows for its data (trend, extremes, shares, crossings, correlation), with the facts behind it. No AI: fixed templates over the same numbers the chart draws.",
    {
      chart: z.string().describe(`The chart: ${EXPLAIN_KINDS.join(", ")}.`),
      data,
      props: z.record(z.string(), z.unknown()).optional().describe("The chart props that name fields: index, series, nameKey, valueKey, x, y, group, config, stack, focus."),
      locale,
    },
    (args) => explainChart(args)
  )

  tool(
    "get_chart_docs",
    "Get chart docs",
    "Docs of one chart as markdown: description, install command, minimal working code, data props with accepted types, settings, error codes, when to use and when to avoid it.",
    { chart: z.string().describe(`The chart: ${CHART_NAMES.join(", ")}.`) },
    (args) => {
      const result = getChartDocs(args)
      return result.ok ? result.markdown : result
    }
  )

  tool(
    "explain_error",
    "Explain an error code",
    "What an error code of the library means (such as CHART_E_FIELD_MISSING or DATA_W_CSV_FIELD_COUNT from the browser console) and how to fix it. Without a code: every code, or the codes one chart can raise.",
    {
      code: z.string().optional().describe("The error code; close typos are suggested."),
      chart: z.string().optional().describe("Without a code: list the codes this chart can raise."),
      locale,
    },
    (args) => explainError(args)
  )

  return server
}
