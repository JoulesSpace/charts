import { defineChart } from "@/lib/core/define"
import {
  curve,
  indexChannel,
  indexFormatter,
  seriesChannel,
  showGrid,
  showIndexAxis,
  showLegend,
  showValueAxis,
  strokeWidth,
  valueFormatter,
} from "@/lib/core/contracts/shared"

export const composedContract = defineChart({
  name: "composed",
  component: "ComposedChart",
  registry: "composed-chart",
  title: { en: "Composed chart", de: "Kombiniertes Diagramm" },
  description: { en: "Bars, lines and areas in one chart.", de: "Balken, Linien und Flächen in einem Diagramm." },
  intents: ["trend", "compare"],
  useFor: [
    { en: "Two related measures over the same axis: an amount as bars and a rate or target as a line.", de: "Zwei zusammengehörige Größen über derselben Achse: eine Menge als Balken und eine Rate oder ein Ziel als Linie." },
    { en: "Actual against plan or forecast: bars for the actual values, a line for the plan.", de: "Ist gegen Plan oder Prognose: Balken für die Ist-Werte, eine Linie für den Plan." },
    { en: "A second axis only for two measures in different units that must be read together (revenue and margin).", de: "Eine zweite Achse nur für zwei Größen in verschiedenen Einheiten, die man zusammen lesen muss (Umsatz und Marge)." },
  ],
  avoidFor: [
    { when: { en: "Measures in the same unit: one chart type and one axis read more clearly.", de: "Größen in derselben Einheit: ein Diagrammtyp und eine Achse lesen sich klarer." }, instead: "bar" },
    { when: { en: "More than two measures on two axes: readers cannot tell which axis belongs to which series.", de: "Mehr als zwei Größen auf zwei Achsen: man sieht nicht mehr, welche Achse zu welcher Reihe gehört." }, hint: { en: "separate charts below each other", de: "getrennte Diagramme untereinander" } },
    { when: { en: "A simple trend.", de: "Ein einfacher Verlauf." }, instead: "line" },
  ],
  channels: {
    index: indexChannel(["temporal", "ordinal", "nominal"]),
    series: seriesChannel(4, {
      prop: "series[].key",
      required: true,
      defaultsToConfig: false,
      label: { en: "the values, each with its own mark (bar, line or area)", de: "die Werte, jeder mit eigener Darstellung (Balken, Linie oder Fläche)" },
    }),
  },
  settings: {
    type: {
      type: "enum",
      item: "series",
      values: ["bar", "line", "area"],
      description: { en: "How one series is drawn.", de: "Wie eine Reihe gezeichnet wird." },
    },
    axis: {
      type: "enum",
      item: "series",
      values: ["left", "right"],
      default: "left",
      description: { en: "The value axis a series is measured on; \"right\" adds a second axis.", de: "Die Werteachse einer Reihe; „right“ fügt eine zweite Achse hinzu." },
    },
    curve,
    strokeWidth,
    showGrid,
    showLegend,
    showIndexAxis,
    showValueAxis,
    valueFormatter,
    rightValueFormatter: { type: "function", description: { en: "Formats values of the right axis.", de: "Formatiert Werte der rechten Achse." } },
    indexFormatter,
  },
  minRows: 2,
})
