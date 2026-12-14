/**
 * The JSON Schema (draft 2020-12) of the chart payload, built from the library's own lists: chart names, data
 * types, granularities, the channel props of every chart contract, aggregates and downsampling methods. It is
 * written to `schema/payload.v1.schema.json` (`pnpm payload:generate`), served at `/schema/payload.v1.schema.json`,
 * and the Python models are generated from that file, so the two languages cannot drift apart.
 */
import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { DATA_TYPES, TEMPORAL_GRANULARITIES } from "@/lib/core/data-types"
import { CHART_NAMES } from "@/lib/core/define"
import { AGGREGATES, DOWNSAMPLE_METHODS, PAYLOAD_SCHEMA_URL, PAYLOAD_VERSION, SORT_ORDERS } from "@/lib/core/payload/types"

type JsonSchema = Record<string, unknown>

/** Every channel prop of every chart (`series[].key` counts as `series`). */
export function allChannelProps(): string[] {
  const props = new Set<string>()
  for (const name of CHART_NAMES)
    for (const channel of Object.values(CHART_CONTRACTS[name].channels)) props.add(channel.prop.endsWith("[].key") ? channel.prop.slice(0, -"[].key".length) : channel.prop)
  return [...props].sort()
}

const ref = (name: string) => ({ $ref: `#/$defs/${name}` })
const transform = (op: string, properties: Record<string, JsonSchema>, required: string[], description: string): JsonSchema => ({
  type: "object",
  description,
  properties: { op: { const: op }, ...properties },
  required: ["op", ...required],
  additionalProperties: false,
})

export function payloadJsonSchema(): JsonSchema {
  const str = { type: "string" }
  const int = { type: "integer", minimum: 0 }
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: PAYLOAD_SCHEMA_URL,
    title: "ChartPayload",
    description:
      "A prepared chart: which chart, which field feeds which channel, the data as rows or columns, what every field holds and what was done to the source rows. Built by the TypeScript builder (buildPayload) or the Python package (charts.build_payload).",
    type: "object",
    required: ["version", "chart", "encoding", "data", "meta"],
    additionalProperties: false,
    properties: {
      $schema: { type: "string", description: "The URL of this schema." },
      version: { const: PAYLOAD_VERSION, description: "Format version." },
      chart: ref("ChartName"),
      encoding: ref("Encoding"),
      data: ref("Data"),
      meta: ref("Meta"),
      aggregates: { type: "object", additionalProperties: ref("Aggregate"), description: "Count, sum, min, max and mean per measure over every source row in the window." },
      props: { type: "object", description: "Chart settings that travel with the data (title, source, curve, ...)." },
    },
    $defs: {
      ChartName: { enum: [...CHART_NAMES], description: "A chart of the library." },
      DataType: { enum: [...DATA_TYPES], description: "The semantic type of a field." },
      Granularity: { enum: [...TEMPORAL_GRANULARITIES], description: "The step of points in time." },
      AggregateFn: { enum: [...AGGREGATES] },
      DownsampleMethod: { enum: [...DOWNSAMPLE_METHODS] },
      SortOrder: { enum: SORT_ORDERS.filter((s) => s !== "none") },
      Channel: { enum: allChannelProps(), description: "A channel prop of a chart contract." },
      Value: {
        description: "Text, a number, yes/no, missing, or a [below, above] pair.",
        anyOf: [{ type: "string" }, { type: "number" }, { type: "boolean" }, { type: "null" }, { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 }],
      },
      IndexValue: { description: "A position on the index axis: a number, or ISO 8601 text for points in time.", anyOf: [{ type: "number" }, { type: "string" }] },
      IndexPair: { type: "array", items: ref("IndexValue"), minItems: 2, maxItems: 2 },
      Encoding: {
        type: "object",
        description: "Channel prop of the chart -> field name, list of field names, or map of field names (errors).",
        propertyNames: ref("Channel"),
        additionalProperties: {
          anyOf: [{ type: "string" }, { type: "array", items: { type: "string" } }, { type: "object", additionalProperties: { type: "string" } }],
        },
      },
      Data: {
        description: "Rows (one object per row) or columns (one array per field, all of the same length).",
        oneOf: [
          { type: "object", required: ["rows"], additionalProperties: false, properties: { rows: { type: "array", items: { type: "object", additionalProperties: ref("Value") } } } },
          { type: "object", required: ["columns"], additionalProperties: false, properties: { columns: { type: "object", additionalProperties: { type: "array", items: ref("Value") } } } },
        ],
      },
      NumberFormat: {
        type: "object",
        description: "How numbers are written; maps onto Intl.NumberFormat.",
        additionalProperties: false,
        properties: {
          style: { enum: ["number", "percent", "currency"] },
          currency: { type: "string", description: "ISO 4217 code." },
          decimals: { type: "integer", minimum: 0, maximum: 20 },
          compact: { type: "boolean" },
        },
      },
      FieldMeta: {
        type: "object",
        required: ["type"],
        additionalProperties: false,
        properties: {
          type: ref("DataType"),
          label: str,
          unit: str,
          format: ref("NumberFormat"),
          granularity: ref("Granularity"),
          color: str,
        },
      },
      Aggregate: {
        type: "object",
        required: ["count", "sum", "min", "max", "mean"],
        additionalProperties: false,
        properties: { count: int, sum: { type: "number" }, min: { type: ["number", "null"] }, max: { type: ["number", "null"] }, mean: { type: ["number", "null"] } },
      },
      Transform: {
        description: "One step of the preparation, in the order it ran.",
        oneOf: [
          transform("window", { field: str, from: ref("IndexValue"), to: ref("IndexValue"), rows: int }, ["field", "from", "to", "rows"], "Rows inside a window of the index, plus one beyond each edge."),
          transform("timeUnit", { field: str, unit: ref("Granularity") }, ["field", "unit"], "Points in time rounded down to a calendar unit."),
          transform("bin", { field: str, step: { type: "number" }, bins: int }, ["field", "step", "bins"], "Numbers cut into bins of equal width."),
          transform("aggregate", { groupBy: { type: "array", items: str }, fn: ref("AggregateFn"), fields: { type: "array", items: str } }, ["groupBy", "fn", "fields"], "Values aggregated per group."),
          transform("pivot", { field: str, value: str, series: { type: "array", items: str } }, ["field", "value", "series"], "One series per value of a field."),
          transform("topN", { field: str, n: int, by: str, others: str }, ["field", "n", "by"], "The largest categories, the rest merged."),
          transform("sort", { by: str, order: ref("SortOrder") }, ["by", "order"], "Rows sorted."),
          transform("downsample", { field: str, method: ref("DownsampleMethod"), from: int, to: int }, ["field", "method", "from", "to"], "A long series thinned out."),
          transform("prereduce", { field: str, method: { const: "m4" }, buckets: int, from: int, to: int }, ["field", "method", "buckets", "from", "to"], "Reduced inside the database first: first, last, lowest and highest point per bucket."),
        ],
      },
      Meta: {
        type: "object",
        required: ["fields", "rows", "sourceRows", "transforms"],
        additionalProperties: false,
        properties: {
          fields: { type: "object", additionalProperties: ref("FieldMeta") },
          rows: int,
          sourceRows: int,
          transforms: { type: "array", items: ref("Transform") },
          extent: { ...ref("IndexPair"), description: "First and last position of the whole index axis." },
          window: { ...ref("IndexPair"), description: "The part of the index axis this payload covers." },
          generator: str,
        },
      },
      Request: {
        type: "object",
        description: "What a client asks a payload endpoint for (as JSON, or as the query ?from=&to=&points=).",
        additionalProperties: false,
        properties: { window: ref("IndexPair"), width: { type: "number" }, points: int, seq: int },
      },
    },
  }
}
