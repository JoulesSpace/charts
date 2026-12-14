import { defineChart } from "@/lib/core/define"
import { showLabels, showLegend, valueFormatter } from "@/lib/core/contracts/shared"

export const pieContract = defineChart({
  name: "pie",
  component: "PieChart",
  registry: "pie-chart",
  title: { en: "Pie chart", de: "Kreisdiagramm" },
  description: { en: "Parts of a whole.", de: "Anteile an einem Ganzen." },
  intents: ["share"],
  useFor: [
    { en: "Parts of one whole with two to six parts that add up to 100 %.", de: "Anteile an einem Ganzen mit zwei bis sechs Teilen, die zusammen 100 % ergeben." },
    { en: "One clear message such as \"half of all orders come from mobile\".", de: "Eine klare Aussage wie „die Hälfte aller Bestellungen kommt vom Handy“." },
    { en: "A donut with the total or the key share in the middle.", de: "Ein Ring mit der Summe oder dem wichtigsten Anteil in der Mitte." },
  ],
  avoidFor: [
    { when: { en: "Comparing parts of similar size: angles are hard to tell apart.", de: "Teile ähnlicher Größe vergleichen: Winkel lassen sich schwer unterscheiden." }, instead: "bar" },
    { when: { en: "More than six parts.", de: "Mehr als sechs Teile." }, instead: "bar", hint: { en: "a bar chart, or group the small parts as \"Other\"", de: "ein Balkendiagramm, oder die kleinen Teile als „Andere“ zusammenfassen" } },
    { when: { en: "Change over time.", de: "Veränderung über die Zeit." }, instead: "area", hint: { en: "a stacked area or a stacked bar chart", de: "ein gestapeltes Flächen- oder Balkendiagramm" } },
    { when: { en: "Values below zero, or values that do not add up to a whole (averages, rates).", de: "Werte unter null, oder Werte, die kein Ganzes ergeben (Mittelwerte, Raten)." }, instead: "bar" },
  ],
  channels: {
    nameKey: {
      prop: "nameKey",
      label: { en: "the name of each part", de: "der Name jedes Teils" },
      accepts: ["nominal", "ordinal", "boolean"],
      required: true,
      unique: true,
      maxCategories: 6,
      minCategories: 2,
    },
    valueKey: {
      prop: "valueKey",
      label: { en: "the size of each part", de: "die Größe jedes Teils" },
      accepts: ["quantitative", "currency", "percent", "duration"],
      required: true,
      nonNegative: true,
    },
  },
  settings: {
    donut: { type: "boolean", default: false, description: { en: "Cut a hole in the middle.", de: "Ein Loch in die Mitte schneiden." } },
    centerLabel: { type: "string", description: { en: "Text in the middle of the donut.", de: "Text in der Mitte des Rings." } },
    showLabels,
    showLegend,
    valueFormatter,
  },
  minRows: 2,
})
