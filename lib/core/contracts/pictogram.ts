import { defineChart } from "@/lib/core/define"
import { MEASURE_TYPES } from "@/lib/core/data-types"
import { valueFormatter } from "@/lib/core/contracts/shared"

export const pictogramContract = defineChart({
  name: "pictogram",
  component: "PictogramChart",
  registry: "pictogram-chart",
  title: { en: "Pictogram chart", de: "Piktogrammdiagramm" },
  description: { en: "Counts as rows of icons, one icon per unit.", de: "Anzahlen als Reihen von Symbolen, ein Symbol je Einheit." },
  intents: ["compare", "share", "ranking"],
  useFor: [
    { en: "Counts of people or things that should feel tangible: every icon stands for the same fixed number.", de: "Anzahlen von Menschen oder Dingen, die greifbar wirken sollen: jedes Symbol steht für dieselbe feste Zahl." },
    { en: "A handful of categories (up to about eight) where the rough size matters more than the exact value.", de: "Wenige Kategorien (bis etwa acht), bei denen die ungefähre Größe mehr zählt als der genaue Wert." },
    { en: "Shares told as \"3 in 10\" for a general audience: stack the categories into one block of 10 or 100 icons.", de: "Anteile als „3 von 10“ für ein breites Publikum: die Kategorien zu einem Block aus 10 oder 100 Symbolen stapeln." },
  ],
  avoidFor: [
    { when: { en: "Close values that must be compared precisely: icons round to the unit.", de: "Nahe beieinander liegende Werte, die genau verglichen werden müssen: Symbole runden auf die Einheit." }, instead: "bar" },
    { when: { en: "Many categories, or values that would need hundreds of icons.", de: "Viele Kategorien, oder Werte, die Hunderte Symbole bräuchten." }, instead: "bar", hint: { en: "a bar chart, or a larger unit per icon", de: "ein Balkendiagramm, oder eine größere Einheit je Symbol" } },
    { when: { en: "Change over time.", de: "Veränderung über die Zeit." }, instead: "line" },
    { when: { en: "Values below zero or values that are no counts (temperatures, rates, indices).", de: "Werte unter null oder Werte, die keine Anzahlen sind (Temperaturen, Raten, Indizes)." }, instead: "bar" },
  ],
  channels: {
    nameKey: {
      prop: "nameKey",
      label: { en: "the categories, one row of icons each", de: "die Kategorien, je eine Reihe Symbole" },
      accepts: ["nominal", "ordinal", "boolean"],
      required: true,
      unique: true,
      maxCategories: 8,
    },
    valueKey: {
      prop: "valueKey",
      label: { en: "the count of each category", de: "die Anzahl jeder Kategorie" },
      accepts: MEASURE_TYPES,
      required: true,
      nonNegative: true,
    },
  },
  settings: {
    unit: { type: "number", default: 1, positive: true, description: { en: "How much one icon stands for (1 icon = unit).", de: "Wofür ein Symbol steht (1 Symbol = unit)." } },
    icon: {
      type: "enum",
      values: ["person", "circle", "square"],
      default: "person",
      description: { en: "The built-in icon; a category's `icon` in `config` (any lucide icon) replaces it.", de: "Das eingebaute Symbol; ein `icon` der Kategorie in `config` (jedes Lucide-Symbol) ersetzt es." },
    },
    layout: {
      type: "enum",
      values: ["rows", "stack"],
      default: "rows",
      description: { en: "One row of icons per category, or all categories in one block (for \"3 in 10\").", de: "Eine Reihe Symbole je Kategorie, oder alle Kategorien in einem Block (für „3 von 10“)." },
    },
    columns: { type: "number", default: 10, positive: true, description: { en: "Icons per line before they wrap; a narrow chart puts fewer on a line so icons stay readable.", de: "Symbole je Zeile, bevor sie umbrechen; ein schmales Diagramm setzt weniger in eine Zeile, damit sie lesbar bleiben." } },
    unitLabel: { type: "string", description: { en: "What one icon stands for, in the key: \"1 million people\". Defaults to the unit.", de: "Wofür ein Symbol steht, im Schlüssel: „1 Million Menschen“. Standard: die Einheit." } },
    showLabels: { type: "boolean", default: true, description: { en: "Write the value at the end of every row.", de: "Den Wert ans Ende jeder Reihe schreiben." } },
    showLegend: { type: "boolean", default: true, description: { en: "Show the key (what one icon stands for) and, when stacked, the categories.", de: "Den Schlüssel zeigen (wofür ein Symbol steht) und, wenn gestapelt, die Kategorien." } },
    valueFormatter,
  },
  minRows: 1,
  maxUnits: { value: "valueKey", unit: "unit", max: 200 },
})
