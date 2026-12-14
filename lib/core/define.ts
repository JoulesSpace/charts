/**
 * Chart contracts: what each chart is for, which data it takes and how it is set up, in one machine-readable
 * object per chart. The docs ("When to use", "Accepts"), the validation of props, the auto-select and the JSON
 * export for agents all read these objects, so the rules exist once.
 */
import type { DataType, Localized } from "@/lib/core/data-types"

/** The charts of the library. */
export const CHART_NAMES = ["area", "bar", "line", "pie", "radar", "radial", "composed", "scatter", "pictogram", "slope", "dumbbell", "pyramid", "diverging"] as const
export type ChartName = (typeof CHART_NAMES)[number]

/** What a chart is meant to show; auto-select ranks by it. */
export const INTENTS = ["trend", "compare", "ranking", "share", "relationship", "distribution", "profile", "progress"] as const
export type Intent = (typeof INTENTS)[number]

export const INTENT_NAMES: Record<Intent, Localized> = {
  trend: { en: "trend over time", de: "Verlauf über die Zeit" },
  compare: { en: "comparison", de: "Vergleich" },
  ranking: { en: "ranking", de: "Rangfolge" },
  share: { en: "parts of a whole", de: "Anteile an einem Ganzen" },
  relationship: { en: "relationship", de: "Zusammenhang" },
  distribution: { en: "distribution", de: "Verteilung" },
  profile: { en: "profile", de: "Profil" },
  progress: { en: "progress towards a goal", de: "Fortschritt zu einem Ziel" },
}

/** One data channel: a prop that names a field (or several) of the rows. */
export type ChannelContract = {
  /** The component prop. `series[].key` means the `key` of every item of the `series` prop. */
  prop: string
  label: Localized
  /** Accepted data types, the best fit first. */
  accepts: readonly DataType[]
  required?: boolean
  /** The prop takes a list of field names. */
  multiple?: boolean
  /** Without the prop, the keys of `config` are used. */
  defaultsToConfig?: boolean
  /** Fields of this channel should have an entry in `config` (label and color). */
  needsConfig?: boolean
  /** More fields than this still draw, but get hard to read. */
  maxFields?: number
  /** Fewer fields than this cannot be drawn (a slope needs a start and an end). */
  minFields?: number
  /** Distinct values that still read well, and the minimum that makes sense. */
  maxCategories?: number
  minCategories?: number
  /** Values below zero make no sense here (shares, sizes). */
  nonNegative?: boolean
  /** Points in time should come in order. */
  sorted?: boolean
  /** Every value should occur once. */
  unique?: boolean
  /** Holds uncertainty: a number or a `[below, above]` pair per row. As a map `{ seriesKey: errorField }` when `perSeries`. */
  uncertainty?: boolean
  perSeries?: boolean
  /** Values should not exceed the number in this setting. */
  atMostSetting?: string
}

/** A setting: a prop that changes how the chart looks. */
export type SettingContract = {
  type: "enum" | "boolean" | "number" | "string" | "function" | "object"
  values?: readonly string[]
  default?: string | number | boolean
  description: Localized
  /** For settings inside a list item, such as `series[].type`. */
  item?: string
  /** The type as the docs write it when `type` alone cannot say it, such as "Annotation[]". */
  shape?: string
  /** The JSON Schema of the value when `type` alone cannot say it (lists, either-or). */
  json?: Record<string, unknown>
  /** A number setting that must be above zero. */
  positive?: boolean
}

/** A situation the chart is wrong for, and what to use instead. */
export type AvoidRule = {
  when: Localized
  /** The chart of this library to use instead. */
  instead?: ChartName
  /** How to set up the alternative, or an alternative outside this library ("a table"). */
  hint?: Localized
}

export type ChartContract = {
  name: ChartName
  /** The exported React component and the registry item. */
  component: string
  registry: string
  title: Localized
  description: Localized
  intents: readonly Intent[]
  useFor: readonly Localized[]
  avoidFor: readonly AvoidRule[]
  channels: Record<string, ChannelContract>
  settings: Record<string, SettingContract>
  /** Fewest rows that make the chart meaningful. */
  minRows?: number
  /**
   * The chart draws one mark per `unit` of the values in the channel `value` (a pictogram: one icon per 10 people);
   * more marks than `max` in total are hard to count.
   */
  maxUnits?: { value: string; unit: string; max: number }
}

/** Declares a chart contract; the identity function keeps the literal types. */
export function defineChart<const T extends ChartContract>(contract: T): T {
  return contract
}

/** The props shared by every chart for text and states; listed once for the docs and the JSON export. */
export const FRAME_SETTINGS: Record<string, SettingContract> = {
  title: { type: "string", description: { en: "The takeaway, as a sentence.", de: "Die Kernaussage, als Satz." } },
  subtitle: { type: "string", description: { en: "What is measured and where.", de: "Was gemessen wird und wo." } },
  source: { type: "string", description: { en: "Where the data comes from.", de: "Woher die Daten kommen." } },
  note: { type: "string", description: { en: "A remark below the chart.", de: "Eine Anmerkung unter dem Diagramm." } },
  description: { type: "string", description: { en: "A text alternative for screen readers.", de: "Ein Alternativtext für Screenreader." } },
  loading: { type: "boolean", default: false, description: { en: "Show a placeholder while the data loads.", de: "Platzhalter zeigen, solange die Daten laden." } },
  emptyMessage: { type: "string", description: { en: "Shown when there is nothing to draw.", de: "Erscheint, wenn es nichts zu zeichnen gibt." } },
  messages: {
    type: "object",
    description: {
      en: "Replace the message of any error code for this chart.",
      de: "Die Meldung jedes Fehlercodes für dieses Diagramm ersetzen.",
    },
  },
  showExplanation: {
    type: "boolean",
    default: false,
    description: {
      en: "Show the generated plain-language explanation under the chart (\"How to read this\"). Without a description it is also the text for screen readers.",
      de: "Die erzeugte Erklärung in einfacher Sprache unter dem Diagramm zeigen („So liest man das“). Ohne description ist sie auch der Text für Screenreader.",
    },
  },
  annotations: {
    type: "object",
    shape: "Annotation[]",
    json: {
      type: "array",
      items: {
        oneOf: [
          { type: "object", required: ["type", "x", "label"], properties: { type: { const: "point" }, x: { type: ["string", "number"] }, y: { type: "number" }, series: { type: "string" }, label: { type: "string" }, priority: { type: "number" } } },
          { type: "object", required: ["type", "value"], properties: { type: { const: "line" }, axis: { enum: ["index", "value"] }, value: { type: ["string", "number"] }, label: { type: "string" }, stroke: { enum: ["dashed", "solid"] } } },
          { type: "object", required: ["type", "from", "to"], properties: { type: { const: "range" }, axis: { enum: ["index", "value"] }, from: { type: ["string", "number"] }, to: { type: ["string", "number"] }, label: { type: "string" } } },
        ],
      },
    },
    description: {
      en: "Notes in data coordinates: { type: \"point\", x, label } (callout with a leader line), { type: \"line\", value, label } (threshold; axis \"index\" for an event), { type: \"range\", from, to, label } (band).",
      de: "Anmerkungen in Datenkoordinaten: { type: \"point\", x, label } (Callout mit Führungslinie), { type: \"line\", value, label } (Schwelle; axis \"index\" für ein Ereignis), { type: \"range\", from, to, label } (Band).",
    },
  },
  highlight: {
    type: "string",
    shape: "string | string[]",
    json: { oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }] },
    description: {
      en: "Series keys to keep in colour (pie, radial: slice names; pictogram, slope, dumbbell, diverging: rows); the rest turns grey and the explanation leads with them.",
      de: "Reihen, die farbig bleiben (Kreis, Radial: Namen der Stücke; Piktogramm, Slope, Hantel, Divergierend: Zeilen); der Rest wird grau, und die Erklärung beginnt mit ihnen.",
    },
  },
  insights: {
    type: "boolean",
    shape: "boolean | (\"max\" | \"min\" | \"change\" | \"cross\")[]",
    default: false,
    json: { oneOf: [{ type: "boolean" }, { type: "array", items: { enum: ["max", "min", "change", "cross"] } }] },
    description: {
      en: "Label the most telling points automatically: maximum, minimum, biggest change, where one series overtakes another.",
      de: "Die aussagekräftigsten Punkte selbst beschriften: Maximum, Minimum, größte Veränderung, wo eine Reihe eine andere überholt.",
    },
  },
}
