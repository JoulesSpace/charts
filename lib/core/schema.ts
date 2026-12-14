/**
 * The contracts as plain JSON for agents, Python and other languages: data types, every chart with its rules,
 * channels and settings, and the error catalogue. Plus a JSON Schema (draft 2020-12) of the chart props, so a
 * backend can check a chart spec before it reaches the browser.
 */
import { CATALOGUE, ERROR_CODES, errorsFor, docsLink } from "@/lib/core/catalogue"
import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { DATA_TYPE_INFO, DATA_TYPES, GEO_KINDS, TEMPORAL_GRANULARITIES } from "@/lib/core/data-types"
import { CHART_NAMES, FRAME_SETTINGS, INTENT_NAMES, type ChannelContract, type SettingContract } from "@/lib/core/define"

export const SPEC_VERSION = "0.1.0"

/** Everything the library knows about its charts, as one JSON-ready object. */
export function contractsJson() {
  return {
    version: SPEC_VERSION,
    dataTypes: DATA_TYPES.map((type) => ({ type, ...DATA_TYPE_INFO[type] })),
    granularities: TEMPORAL_GRANULARITIES,
    geoKinds: GEO_KINDS,
    intents: INTENT_NAMES,
    frameSettings: FRAME_SETTINGS,
    charts: CHART_NAMES.map((name) => ({ ...CHART_CONTRACTS[name], errors: errorsFor(name) })),
    errors: ERROR_CODES.map((code) => ({ code, ...CATALOGUE[code], docs: docsLink(code) })),
  }
}

type JsonSchema = Record<string, unknown>

function settingSchema(setting: SettingContract): JsonSchema | undefined {
  const description = setting.description.en
  if (setting.json) return { ...setting.json, description, ...(setting.default !== undefined ? { default: setting.default } : {}) }
  switch (setting.type) {
    case "enum":
      return { enum: setting.values, description, ...(setting.default !== undefined ? { default: setting.default } : {}) }
    case "boolean":
    case "number":
    case "string":
      return { type: setting.type, description, ...(setting.default !== undefined ? { default: setting.default } : {}) }
    case "object":
      return { type: "object", description }
    default:
      return undefined // functions cannot travel as JSON
  }
}

function channelSchema(channel: ChannelContract): JsonSchema {
  const description = `${channel.label.en}. Accepts: ${channel.accepts.join(", ")}.`
  if (channel.perSeries) return { type: "object", additionalProperties: { type: "string" }, description }
  if (channel.multiple) return { type: "array", items: { type: "string" }, description }
  return { type: "string", description }
}

/** JSON Schema of `{ chart, props }` for every chart. */
export function chartPropsJsonSchema(): JsonSchema {
  const frame = Object.fromEntries(
    Object.entries(FRAME_SETTINGS).map(([name, setting]) => [name, settingSchema(setting)]).filter(([, schema]) => schema)
  )
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "https://joulesspace.github.io/charts/schema/chart-props.schema.json",
    title: "Chart spec",
    description: "A chart of the library and its props. `data` holds one object per row; `config` labels and colors per key.",
    oneOf: CHART_NAMES.map((name) => {
      const contract = CHART_CONTRACTS[name]
      const properties: Record<string, JsonSchema> = {
        data: { type: "array", items: { type: "object" }, description: "One object per row." },
        config: { type: "object", additionalProperties: { type: "object", properties: { label: { type: "string" }, color: { type: "string" } } } },
        ...frame,
      }
      const required = ["data", "config"]
      for (const channel of Object.values(contract.channels)) {
        if (channel.prop.endsWith("[].key")) {
          const list = channel.prop.slice(0, -"[].key".length)
          const itemProps: Record<string, JsonSchema> = { key: { type: "string", description: channel.label.en } }
          for (const [setting, value] of Object.entries(contract.settings)) {
            if (value.item === list) itemProps[setting] = settingSchema(value) ?? {}
          }
          properties[list] = { type: "array", items: { type: "object", properties: itemProps, required: ["key"] } }
          if (channel.required) required.push(list)
          continue
        }
        properties[channel.prop] = channelSchema(channel)
        if (channel.required && !channel.defaultsToConfig) required.push(channel.prop)
      }
      for (const [setting, value] of Object.entries(contract.settings)) {
        if (value.item) continue
        const schema = settingSchema(value)
        if (schema) properties[setting] = schema
      }
      return {
        title: contract.title.en,
        description: contract.description.en,
        type: "object",
        properties: { chart: { const: name }, props: { type: "object", properties, required } },
        required: ["chart", "props"],
      }
    }),
  }
}
