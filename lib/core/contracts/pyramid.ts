import { defineChart } from "@/lib/core/define"
import { indexChannel, indexFormatter, seriesChannel, showGrid, showValueAxis, valueFormatter } from "@/lib/core/contracts/shared"

export const pyramidContract = defineChart({
  name: "pyramid",
  component: "PyramidChart",
  registry: "pyramid-chart",
  title: { en: "Population pyramid", de: "Bevölkerungspyramide" },
  description: { en: "Two groups back to back over ordered bands, such as women and men by age.", de: "Zwei Gruppen Rücken an Rücken über geordnete Stufen, etwa Frauen und Männer nach Alter." },
  intents: ["distribution", "compare"],
  useFor: [
    { en: "The age structure of a population by sex: the shape tells young, stable and ageing societies apart.", de: "Der Altersaufbau einer Bevölkerung nach Geschlecht: die Form unterscheidet junge, stabile und alternde Gesellschaften." },
    { en: "Any two groups across ordered bands: staff by tenure, customers by income band, patients by age.", de: "Zwei beliebige Gruppen über geordnete Stufen: Personal nach Betriebszugehörigkeit, Kundschaft nach Einkommen, Patienten nach Alter." },
    { en: "Where one group outweighs the other in some bands: the two sides share one scale.", de: "Wo eine Gruppe in manchen Stufen überwiegt: beide Seiten teilen eine Skala." },
  ],
  avoidFor: [
    { when: { en: "Categories without an order (countries, products).", de: "Kategorien ohne Reihenfolge (Länder, Produkte)." }, instead: "bar", hint: { en: "grouped bars", de: "gruppierte Balken" } },
    { when: { en: "More than two groups.", de: "Mehr als zwei Gruppen." }, instead: "bar", hint: { en: "stacked bars", de: "gestapelte Balken" } },
    { when: { en: "Change over time.", de: "Veränderung über die Zeit." }, instead: "line", hint: { en: "a line per band, or one pyramid per year side by side", de: "eine Linie je Stufe, oder eine Pyramide je Jahr nebeneinander" } },
    { when: { en: "Gains and losses around zero.", de: "Gewinne und Verluste um null." }, instead: "diverging" },
  ],
  channels: {
    index: indexChannel(["ordinal", "nominal"], { maxCategories: 25, label: { en: "the ordered bands, such as age groups", de: "die geordneten Stufen, etwa Altersgruppen" } }),
    series: seriesChannel(2, { minFields: 2, label: { en: "the two groups: the first grows left, the second right", de: "die zwei Gruppen: die erste wächst nach links, die zweite nach rechts" } }),
  },
  settings: {
    order: {
      type: "enum",
      values: ["bottom-up", "top-down"],
      default: "bottom-up",
      description: { en: "The first row at the bottom (youngest at the base) or at the top.", de: "Die erste Zeile unten (die Jüngsten an der Basis) oder oben." },
    },
    percent: { type: "boolean", default: false, description: { en: "Show every value as a share of the total of both groups, so pyramids of different sizes compare.", de: "Jeden Wert als Anteil an der Summe beider Gruppen zeigen, damit Pyramiden verschiedener Größe vergleichbar sind." } },
    showLabels: { type: "boolean", default: false, description: { en: "Write the value at the end of every bar.", de: "Den Wert ans Ende jedes Balkens schreiben." } },
    showLegend: { type: "boolean", default: true, description: { en: "Show the legend.", de: "Die Legende zeigen." } },
    radius: { type: "number", default: 2, description: { en: "Corner radius of the bars.", de: "Eckenradius der Balken." } },
    showGrid,
    showValueAxis: { ...showValueAxis, default: true },
    valueFormatter,
    indexFormatter,
  },
  minRows: 2,
})
