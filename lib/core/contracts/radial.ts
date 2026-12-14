import { defineChart } from "@/lib/core/define"
import { showLabels, showLegend, valueFormatter } from "@/lib/core/contracts/shared"

export const radialContract = defineChart({
  name: "radial",
  component: "RadialChart",
  registry: "radial-chart",
  title: { en: "Radial chart", de: "Radialdiagramm" },
  description: { en: "Progress towards a goal, as rings.", de: "Fortschritt zu einem Ziel, als Ringe." },
  intents: ["progress", "share"],
  useFor: [
    { en: "Progress towards a goal: 72 % of the budget used, 8 of 10 tasks done.", de: "Fortschritt zu einem Ziel: 72 % des Budgets verbraucht, 8 von 10 Aufgaben erledigt." },
    { en: "One to five key figures on the same scale, side by side as rings.", de: "Ein bis fünf Kennzahlen auf derselben Skala, nebeneinander als Ringe." },
    { en: "A compact figure for a dashboard tile, with the value in the middle.", de: "Eine kompakte Grafik für eine Dashboard-Kachel, mit dem Wert in der Mitte." },
  ],
  avoidFor: [
    { when: { en: "Comparing many values: outer rings look larger than inner ones for the same value.", de: "Viele Werte vergleichen: äußere Ringe wirken bei gleichem Wert größer als innere." }, instead: "bar" },
    { when: { en: "Values without a natural maximum (counts, revenue).", de: "Werte ohne natürliches Maximum (Anzahlen, Umsatz)." }, instead: "bar" },
    { when: { en: "Parts of one whole.", de: "Anteile an einem Ganzen." }, instead: "pie" },
    { when: { en: "Change over time.", de: "Veränderung über die Zeit." }, instead: "line" },
  ],
  channels: {
    nameKey: {
      prop: "nameKey",
      label: { en: "the name of each ring", de: "der Name jedes Rings" },
      accepts: ["nominal", "ordinal"],
      required: true,
      unique: true,
      maxCategories: 5,
    },
    valueKey: {
      prop: "valueKey",
      label: { en: "the value of each ring", de: "der Wert jedes Rings" },
      accepts: ["percent", "quantitative", "currency", "duration"],
      required: true,
      nonNegative: true,
      atMostSetting: "max",
    },
  },
  settings: {
    max: { type: "number", default: 100, description: { en: "The value of a full ring.", de: "Der Wert eines vollen Rings." } },
    centerValue: { type: "string", description: { en: "Big text in the middle.", de: "Großer Text in der Mitte." } },
    centerLabel: { type: "string", description: { en: "Small text below the value in the middle.", de: "Kleiner Text unter dem Wert in der Mitte." } },
    showTrack: { type: "boolean", default: true, description: { en: "Draw the empty part of each ring.", de: "Den leeren Teil jedes Rings zeichnen." } },
    showLabels,
    showLegend,
    valueFormatter,
  },
})
