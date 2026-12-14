import { defineChart } from "@/lib/core/define"
import { indexChannel, indexFormatter, seriesChannel, showDots, strokeWidth, valueFormatter } from "@/lib/core/contracts/shared"

export const slopeContract = defineChart({
  name: "slope",
  component: "SlopeChart",
  registry: "slope-chart",
  title: { en: "Slope chart", de: "Steigungsdiagramm" },
  description: { en: "The change between two points for many items, one line each.", de: "Die Veränderung zwischen zwei Zeitpunkten für viele Elemente, je eine Linie." },
  intents: ["compare", "trend", "ranking"],
  useFor: [
    { en: "Then and now for each item: two years, two surveys, before and after a change.", de: "Damals und heute je Element: zwei Jahre, zwei Umfragen, vor und nach einer Änderung." },
    { en: "Seeing which items rose and which fell: the lines are coloured by direction.", de: "Sehen, welche Elemente gestiegen und welche gefallen sind: die Linien sind nach Richtung gefärbt." },
    { en: "Rank swaps: crossing lines show where one item overtook another.", de: "Platztausch: sich kreuzende Linien zeigen, wo ein Element ein anderes überholt hat." },
  ],
  avoidFor: [
    { when: { en: "More than two points in time: the path in between gets lost.", de: "Mehr als zwei Zeitpunkte: der Verlauf dazwischen geht verloren." }, instead: "line" },
    { when: { en: "More than about 20 items: the lines and labels tangle.", de: "Mehr als etwa 20 Elemente: Linien und Beschriftungen verknäueln sich." }, instead: "dumbbell", hint: { en: "highlight a few with `highlight` and grey the rest, or use a dumbbell chart", de: "einige mit `highlight` hervorheben und den Rest grau lassen, oder ein Hanteldiagramm" } },
    { when: { en: "The gap between two groups at one moment, not a change.", de: "Der Abstand zweier Gruppen zu einem Zeitpunkt, keine Veränderung." }, instead: "dumbbell" },
    { when: { en: "Items on very different scales: small ones look flat.", de: "Elemente auf ganz verschiedenen Skalen: kleine wirken flach." }, hint: { en: "index both points to 100 at the start, or show the change in percent as bars", de: "beide Zeitpunkte auf 100 am Anfang indexieren, oder die Veränderung in Prozent als Balken zeigen" } },
  ],
  channels: {
    index: indexChannel(["nominal", "ordinal", "boolean"], { maxCategories: 20, label: { en: "the items, one line each", de: "die Elemente, je eine Linie" } }),
    series: seriesChannel(2, { minFields: 2, label: { en: "the two points: start and end, one field each", de: "die zwei Zeitpunkte: Anfang und Ende, je ein Feld" } }),
  },
  settings: {
    colorBy: {
      type: "enum",
      values: ["direction", "item", "none"],
      default: "direction",
      description: { en: "Colour the lines by rise and fall, give every item its own colour, or draw them all alike.", de: "Linien nach Anstieg und Rückgang färben, jedem Element eine eigene Farbe geben, oder alle gleich zeichnen." },
    },
    highlight: { type: "object", description: { en: "Items to stand out; every other line turns grey.", de: "Elemente, die hervortreten; alle anderen Linien werden grau." } },
    showLabels: { type: "boolean", default: true, description: { en: "Write the item and its value at both ends.", de: "Element und Wert an beide Enden schreiben." } },
    showDots: { ...showDots, default: true },
    strokeWidth,
    valueFormatter,
    indexFormatter,
  },
  minRows: 1,
})
