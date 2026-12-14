import { defineChart } from "@/lib/core/define"
import {
  curve,
  fillOpacity,
  indexChannel,
  indexFormatter,
  seriesChannel,
  showDots,
  showGrid,
  showIndexAxis,
  showLegend,
  showValueAxis,
  strokeWidth,
  valueFormatter,
} from "@/lib/core/contracts/shared"

export const areaContract = defineChart({
  name: "area",
  component: "AreaChart",
  registry: "area-chart",
  title: { en: "Area chart", de: "Flächendiagramm" },
  description: { en: "A trend over time, with the volume filled.", de: "Ein Verlauf über die Zeit, mit gefüllter Menge." },
  intents: ["trend", "share"],
  useFor: [
    { en: "Volume over time, where the amount matters as much as the trend: visitors, sales, energy.", de: "Mengen über die Zeit, bei denen die Menge so zählt wie der Verlauf: Besucher, Umsatz, Energie." },
    { en: "Parts of a total over time, stacked, or as shares of 100 % with stack=\"percent\".", de: "Anteile an einer Summe über die Zeit, gestapelt, oder als Anteile an 100 % mit stack=\"percent\"." },
    { en: "One or two series that should look calm and filled, as on a landing page.", de: "Eine oder zwei Reihen, die ruhig und gefüllt wirken sollen, etwa auf einer Startseite." },
  ],
  avoidFor: [
    { when: { en: "Precise comparison of several series: stacked areas hide how each one changes.", de: "Genauer Vergleich mehrerer Reihen: gestapelte Flächen verbergen, wie sich jede einzelne ändert." }, instead: "line" },
    { when: { en: "Values below zero: a filled area from zero misleads.", de: "Werte unter null: eine Fläche ab null führt in die Irre." }, instead: "line" },
    { when: { en: "More than about six series.", de: "Mehr als etwa sechs Reihen." }, instead: "line", hint: { en: "a line chart, or group the small series as \"Other\"", de: "ein Liniendiagramm, oder die kleinen Reihen als „Andere“ zusammenfassen" } },
    { when: { en: "Categories without an order.", de: "Kategorien ohne Reihenfolge." }, instead: "bar" },
  ],
  channels: {
    index: indexChannel(["temporal", "ordinal", "quantitative"], { sorted: true }),
    series: seriesChannel(6),
  },
  settings: {
    stack: {
      type: "enum",
      values: ["none", "stacked", "percent"],
      default: "none",
      description: { en: "Overlap the series, stack them, or stack them to 100 %.", de: "Reihen überlagern, stapeln oder auf 100 % stapeln." },
    },
    curve,
    gradient: { type: "boolean", default: true, description: { en: "Fade the fill towards the bottom.", de: "Die Füllung nach unten ausblenden." } },
    showDots,
    strokeWidth,
    fillOpacity,
    showGrid,
    showLegend,
    showIndexAxis,
    showValueAxis,
    valueFormatter,
    indexFormatter,
  },
  minRows: 2,
})
