import { defineChart } from "@/lib/core/define"
import { indexChannel, indexFormatter, seriesChannel, showGrid, showValueAxis, valueFormatter } from "@/lib/core/contracts/shared"

export const dumbbellContract = defineChart({
  name: "dumbbell",
  component: "DumbbellChart",
  registry: "dumbbell-chart",
  title: { en: "Dumbbell chart", de: "Hanteldiagramm" },
  description: { en: "The gap between two values per item: two dots joined by a line.", de: "Der Abstand zweier Werte je Element: zwei Punkte, durch eine Linie verbunden." },
  intents: ["compare", "ranking"],
  useFor: [
    { en: "The gap between two groups in each category: women and men, city and country, plan and actual.", de: "Der Abstand zweier Gruppen in jeder Kategorie: Frauen und Männer, Stadt und Land, Plan und Ist." },
    { en: "Before and after for many categories, sorted by the size of the change.", de: "Vorher und nachher für viele Kategorien, sortiert nach der Größe der Veränderung." },
    { en: "Many categories where grouped bars would be crowded: two dots take less room than two bars.", de: "Viele Kategorien, bei denen gruppierte Balken zu dicht stehen: zwei Punkte brauchen weniger Platz als zwei Balken." },
  ],
  avoidFor: [
    { when: { en: "One value per category.", de: "Ein Wert je Kategorie." }, instead: "bar" },
    { when: { en: "A path over many points in time.", de: "Ein Verlauf über viele Zeitpunkte." }, instead: "line" },
    { when: { en: "When the size of each value from zero matters more than the gap: dots have no baseline.", de: "Wenn die Größe jedes Werts ab null mehr zählt als der Abstand: Punkte haben keine Grundlinie." }, instead: "bar", hint: { en: "grouped bars", de: "gruppierte Balken" } },
    { when: { en: "More than two values per category.", de: "Mehr als zwei Werte je Kategorie." }, instead: "bar" },
  ],
  channels: {
    index: indexChannel(["nominal", "ordinal", "boolean"], { maxCategories: 30, label: { en: "the categories, one row each", de: "die Kategorien, je eine Zeile" } }),
    series: seriesChannel(2, { minFields: 2, label: { en: "the two values per row, one dot each", de: "die zwei Werte je Zeile, je ein Punkt" } }),
  },
  settings: {
    sort: {
      type: "enum",
      values: ["none", "gap", "start", "end"],
      default: "none",
      description: { en: "Keep the order of the rows, or sort by the gap, the first or the second value (largest first).", de: "Die Reihenfolge der Zeilen behalten, oder nach Abstand, erstem oder zweitem Wert sortieren (größter zuerst)." },
    },
    arrow: { type: "boolean", default: false, description: { en: "Point from the first to the second value, for a change.", de: "Vom ersten zum zweiten Wert zeigen, für eine Veränderung." } },
    dotSize: { type: "number", default: 6, positive: true, description: { en: "Radius of the dots in pixels.", de: "Radius der Punkte in Pixeln." } },
    showLabels: { type: "boolean", default: false, description: { en: "Write both values next to their dots.", de: "Beide Werte neben ihre Punkte schreiben." } },
    showLegend: { type: "boolean", default: true, description: { en: "Show the legend.", de: "Die Legende zeigen." } },
    showGrid,
    showValueAxis: { ...showValueAxis, default: true },
    valueFormatter,
    indexFormatter,
  },
  minRows: 1,
})
