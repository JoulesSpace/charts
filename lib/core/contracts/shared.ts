/** Settings and channel parts that several charts share, written once. */
import type { ChannelContract, SettingContract } from "@/lib/core/define"
import { MEASURE_TYPES } from "@/lib/core/data-types"

export const curve: SettingContract = {
  type: "enum",
  values: ["linear", "monotone", "natural", "step"],
  default: "monotone",
  description: { en: "How points are joined.", de: "Wie die Punkte verbunden werden." },
}

export const showGrid: SettingContract = {
  type: "boolean",
  default: true,
  description: { en: "Show grid lines.", de: "Gitterlinien zeigen." },
}

export const showLegend: SettingContract = {
  type: "boolean",
  default: false,
  description: { en: "Show the legend.", de: "Die Legende zeigen." },
}

export const showLabels: SettingContract = {
  type: "boolean",
  default: false,
  description: { en: "Write the value on every mark.", de: "Den Wert an jede Markierung schreiben." },
}

export const showIndexAxis: SettingContract = {
  type: "boolean",
  default: true,
  description: { en: "Show the axis with the categories.", de: "Die Achse mit den Kategorien zeigen." },
}

export const showValueAxis: SettingContract = {
  type: "boolean",
  default: false,
  description: { en: "Show the axis with the values.", de: "Die Achse mit den Werten zeigen." },
}

export const showDots: SettingContract = {
  type: "boolean",
  default: false,
  description: { en: "Draw a dot on every point.", de: "Einen Punkt auf jeden Wert setzen." },
}

export const strokeWidth: SettingContract = {
  type: "number",
  default: 2,
  description: { en: "Width of the lines in pixels.", de: "Breite der Linien in Pixeln." },
}

export const fillOpacity: SettingContract = {
  type: "number",
  description: { en: "Opacity of the filled areas, 0 to 1.", de: "Deckkraft der Flächen, 0 bis 1." },
}

export const valueFormatter: SettingContract = {
  type: "function",
  description: { en: "Formats values on the axis, in labels and in the tooltip.", de: "Formatiert Werte an der Achse, in Beschriftungen und im Tooltip." },
}

export const indexFormatter: SettingContract = {
  type: "function",
  description: { en: "Formats the ticks of the index axis.", de: "Formatiert die Beschriftung der Kategorienachse." },
}

/** Zoom on the index axis: a brush below the chart and wheel or pinch on the plot (line, area, bar, composed). */
export const zoom: SettingContract = {
  type: "object",
  shape: 'boolean | "brush" | "wheel" | { brush?, wheel?, minPoints?, labels? }',
  json: {
    oneOf: [
      { type: "boolean" },
      { enum: ["brush", "wheel"] },
      { type: "object", properties: { brush: { type: "boolean" }, wheel: { type: "boolean" }, minPoints: { type: "number" } } },
    ],
  },
  default: false,
  description: {
    en: "Let readers zoom into a long series: a brush below the chart and Ctrl + wheel, pinch or + / - keys on the plot. Control the window with domain / onDomainChange ([first, last] index value, null for all); start with defaultDomain.",
    de: "Leser in eine lange Reihe zoomen lassen: ein Zoombalken unter dem Diagramm und Strg + Mausrad, zwei Finger oder die Tasten + / - im Diagramm. Den Ausschnitt mit domain / onDomainChange steuern ([erster, letzter] Indexwert, null für alle); mit defaultDomain beginnen.",
  },
}

/** A fixed value axis, for example one scale for every panel of small multiples. */
export const valueDomain: SettingContract = {
  type: "object",
  shape: "[number, number]",
  json: { type: "array", items: { type: "number" }, minItems: 2, maxItems: 2 },
  description: { en: "Fix the value axis to [min, max], for example one scale across small multiples.", de: "Die Werteachse auf [min, max] festlegen, etwa eine Skala für kleine Vielfache." },
}

/** The category or time field of the charts with an index axis. */
export const indexChannel = (accepts: ChannelContract["accepts"], extra: Partial<ChannelContract> = {}): ChannelContract => ({
  prop: "index",
  label: { en: "categories or points in time along the axis", de: "Kategorien oder Zeitpunkte entlang der Achse" },
  accepts,
  required: true,
  unique: true,
  ...extra,
})

/** The value fields drawn as series; without the prop, every key of `config`. */
export const seriesChannel = (maxFields: number, extra: Partial<ChannelContract> = {}): ChannelContract => ({
  prop: "series",
  label: { en: "the values, one series per field", de: "die Werte, eine Reihe je Feld" },
  accepts: MEASURE_TYPES,
  multiple: true,
  defaultsToConfig: true,
  needsConfig: true,
  maxFields,
  ...extra,
})

/** Uncertainty per series: `{ seriesKey: errorField }`. */
export const errorsChannel: ChannelContract = {
  prop: "errors",
  label: { en: "uncertainty per series: a number or a [below, above] pair", de: "Unsicherheit je Reihe: eine Zahl oder ein Paar [unten, oben]" },
  accepts: MEASURE_TYPES,
  uncertainty: true,
  perSeries: true,
}
