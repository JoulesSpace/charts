import { defineChart } from "@/lib/core/define"
import { showGrid, showLegend } from "@/lib/core/contracts/shared"

const measures = ["quantitative", "currency", "percent", "duration"] as const

export const scatterContract = defineChart({
  name: "scatter",
  component: "ScatterChart",
  registry: "scatter-chart",
  title: { en: "Scatter chart", de: "Streudiagramm" },
  description: { en: "The relationship between two measures.", de: "Der Zusammenhang zweier Zahlen." },
  intents: ["relationship", "distribution"],
  useFor: [
    { en: "The relationship between two measures: does one rise with the other?", de: "Der Zusammenhang zweier Zahlen: steigt die eine mit der anderen?" },
    { en: "Clusters and outliers in many single cases.", de: "Gruppen und Ausreißer unter vielen Einzelfällen." },
    { en: "A third measure as the size of the points, or groups as colors.", de: "Eine dritte Zahl als Größe der Punkte, oder Gruppen als Farben." },
  ],
  avoidFor: [
    { when: { en: "Change over time.", de: "Veränderung über die Zeit." }, instead: "line" },
    { when: { en: "Comparing totals between categories.", de: "Summen zwischen Kategorien vergleichen." }, instead: "bar" },
    { when: { en: "Only one measure.", de: "Nur eine Zahl." }, hint: { en: "a histogram, or a bar chart per category", de: "ein Histogramm, oder ein Balkendiagramm je Kategorie" } },
    { when: { en: "Many thousands of points that cover each other.", de: "Viele tausend Punkte, die sich überdecken." }, hint: { en: "a heatmap or a density plot", de: "eine Heatmap oder ein Dichteplot" } },
  ],
  channels: {
    x: { prop: "x", label: { en: "the horizontal position", de: "die waagrechte Position" }, accepts: measures, required: true },
    y: { prop: "y", label: { en: "the vertical position", de: "die senkrechte Position" }, accepts: measures, required: true },
    size: { prop: "size", label: { en: "the size of the points", de: "die Größe der Punkte" }, accepts: measures, nonNegative: true },
    group: {
      prop: "group",
      label: { en: "colored groups", de: "farbige Gruppen" },
      accepts: ["nominal", "ordinal", "boolean"],
      maxCategories: 8,
    },
    xError: { prop: "xError", label: { en: "horizontal uncertainty", de: "waagrechte Unsicherheit" }, accepts: measures, uncertainty: true },
    yError: { prop: "yError", label: { en: "vertical uncertainty", de: "senkrechte Unsicherheit" }, accepts: measures, uncertainty: true },
  },
  settings: {
    showGrid,
    showLegend,
    xFormatter: { type: "function", description: { en: "Formats the x values.", de: "Formatiert die x-Werte." } },
    yFormatter: { type: "function", description: { en: "Formats the y values.", de: "Formatiert die y-Werte." } },
  },
  minRows: 3,
})
