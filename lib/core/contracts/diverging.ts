import { defineChart } from "@/lib/core/define"
import { indexChannel, indexFormatter, seriesChannel, showGrid, showValueAxis, valueFormatter } from "@/lib/core/contracts/shared"

export const divergingContract = defineChart({
  name: "diverging",
  component: "DivergingChart",
  registry: "diverging-chart",
  title: { en: "Diverging bar chart", de: "Divergierendes Balkendiagramm" },
  description: { en: "Bars that grow both ways from a centre line: answers on a scale, or gains and losses.", de: "Balken, die von einer Mittellinie in beide Richtungen wachsen: Antworten auf einer Skala, oder Gewinne und Verluste." },
  intents: ["compare", "share", "ranking"],
  useFor: [
    { en: "Survey answers on an agree-disagree scale (Likert) per question: the negative levels go left, the positive ones right.", de: "Umfrageantworten auf einer Zustimmungsskala (Likert) je Frage: die ablehnenden Stufen gehen nach links, die zustimmenden nach rechts." },
    { en: "Comparing the net mood of many items at a glance: the longer side wins.", de: "Die Grundstimmung vieler Elemente auf einen Blick vergleichen: die längere Seite gewinnt." },
    { en: "One value per item that can lie above or below a reference, such as a change or a deviation, coloured by sign.", de: "Ein Wert je Element, der über oder unter einem Bezug liegen kann, etwa eine Veränderung oder Abweichung, nach Vorzeichen gefärbt." },
  ],
  avoidFor: [
    { when: { en: "Answer options without a natural middle or order (favourite colour).", de: "Antwortmöglichkeiten ohne natürliche Mitte oder Reihenfolge (Lieblingsfarbe)." }, instead: "bar", hint: { en: "stacked bars at 100 %", de: "gestapelte Balken auf 100 %" } },
    { when: { en: "When the exact share of each single level matters: only the outer levels start at a common line.", de: "Wenn der genaue Anteil jeder einzelnen Stufe zählt: nur die äußeren Stufen beginnen an einer gemeinsamen Linie." }, instead: "bar", hint: { en: "grouped bars, one per level", de: "gruppierte Balken, einer je Stufe" } },
    { when: { en: "A trend over time.", de: "Ein Verlauf über die Zeit." }, instead: "line" },
    { when: { en: "More than seven levels.", de: "Mehr als sieben Stufen." }, hint: { en: "merge levels (\"strongly agree\" and \"agree\" into \"agree\")", de: "Stufen zusammenfassen („stimme voll zu“ und „stimme zu“ zu „Zustimmung“)" } },
  ],
  channels: {
    index: indexChannel(["nominal", "ordinal", "boolean"], { maxCategories: 20, label: { en: "the items or questions, one bar each", de: "die Elemente oder Fragen, je ein Balken" } }),
    series: seriesChannel(7, { label: { en: "the levels from most negative to most positive, or one field with signed values", de: "die Stufen von ganz negativ bis ganz positiv, oder ein Feld mit Vorzeichen" } }),
  },
  settings: {
    neutral: { type: "string", description: { en: "The level that sits on the centre line, half on each side; by default the middle one of an odd number of levels.", de: "Die Stufe, die auf der Mittellinie sitzt, je zur Hälfte auf jeder Seite; Standard: die mittlere bei einer ungeraden Zahl von Stufen." } },
    percent: { type: "boolean", description: { en: "Show every row as shares of its total (default with several levels), so questions with different numbers of answers compare.", de: "Jede Zeile als Anteile an ihrer Summe zeigen (Standard bei mehreren Stufen), damit Fragen mit verschieden vielen Antworten vergleichbar sind." } },
    negativeColor: { type: "string", default: "var(--chart-2)", description: { en: "Colour of the bars below zero when there is only one value field.", de: "Farbe der Balken unter null, wenn es nur ein Wertefeld gibt." } },
    showLabels: { type: "boolean", default: false, description: { en: "Write the value inside every segment that is wide enough.", de: "Den Wert in jedes Segment schreiben, das breit genug ist." } },
    showLegend: { type: "boolean", default: true, description: { en: "Show the legend (with several levels).", de: "Die Legende zeigen (bei mehreren Stufen)." } },
    radius: { type: "number", default: 2, description: { en: "Corner radius of the outer ends.", de: "Eckenradius der äußeren Enden." } },
    showGrid,
    showValueAxis: { ...showValueAxis, default: true },
    valueFormatter,
    indexFormatter,
  },
  minRows: 1,
})
