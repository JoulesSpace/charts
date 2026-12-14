import { defineChart } from "@/lib/core/define"
import {
  errorsChannel,
  indexChannel,
  indexFormatter,
  seriesChannel,
  showGrid,
  showIndexAxis,
  showLabels,
  showLegend,
  showValueAxis,
  valueFormatter,
} from "@/lib/core/contracts/shared"

export const barContract = defineChart({
  name: "bar",
  component: "BarChart",
  registry: "bar-chart",
  title: { en: "Bar chart", de: "Balkendiagramm" },
  description: { en: "Compare values across categories.", de: "Werte zwischen Kategorien vergleichen." },
  intents: ["compare", "ranking", "share", "trend"],
  useFor: [
    { en: "Comparing totals or counts between categories: the eye compares lengths best.", de: "Summen oder Anzahlen zwischen Kategorien vergleichen: Längen vergleicht das Auge am besten." },
    { en: "Rankings, sorted from largest to smallest; horizontal when the names are long.", de: "Ranglisten, vom größten zum kleinsten Wert sortiert; liegend, wenn die Namen lang sind." },
    { en: "Grouped or stacked comparisons of a few series.", de: "Gruppierte oder gestapelte Vergleiche weniger Reihen." },
    { en: "A few points in time (months, quarters) where each period counts on its own.", de: "Wenige Zeitpunkte (Monate, Quartale), bei denen jeder Zeitraum für sich zählt." },
  ],
  avoidFor: [
    { when: { en: "Long continuous time series with many points.", de: "Lange, durchgehende Zeitreihen mit vielen Punkten." }, instead: "line" },
    { when: { en: "More than about 30 categories without a top N.", de: "Mehr als etwa 30 Kategorien ohne Top N." }, hint: { en: "keep the top 10 and group the rest as \"Other\", or use a table", de: "die 10 größten behalten und den Rest als „Andere“ zusammenfassen, oder eine Tabelle" } },
    { when: { en: "The relationship between two measures.", de: "Der Zusammenhang zweier Zahlen." }, instead: "scatter" },
    { when: { en: "The distribution of one measure.", de: "Die Verteilung einer Zahl." }, hint: { en: "a histogram or a box plot", de: "ein Histogramm oder ein Boxplot" } },
  ],
  channels: {
    index: indexChannel(["nominal", "ordinal", "boolean", "temporal"], { maxCategories: 30 }),
    series: seriesChannel(6),
    errors: errorsChannel,
  },
  settings: {
    orientation: {
      type: "enum",
      values: ["vertical", "horizontal"],
      default: "vertical",
      description: { en: "Upright bars or lying bars (for long names).", de: "Stehende oder liegende Balken (für lange Namen)." },
    },
    stacked: { type: "boolean", default: false, description: { en: "Stack the series on top of each other.", de: "Die Reihen aufeinander stapeln." } },
    showLabels,
    radius: { type: "number", default: 4, description: { en: "Corner radius of the bars.", de: "Eckenradius der Balken." } },
    showGrid,
    showLegend,
    showIndexAxis,
    showValueAxis,
    valueFormatter,
    indexFormatter,
  },
})
