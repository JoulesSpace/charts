// German explanations read right for plural labels: a series, row or group label such as "Kosten" or
// "Desktop und Mobil" is never followed by a singular verb ("Kosten stieg", "Desktop und Mobil liegt").
import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import { explain, insightAnnotations, type ExplainKind, type ExplainProps } from "@/lib/core/explain"

/** Intl writes German percent with a narrow no-break space; compare with plain spaces. */
const plain = (text: string) => text.replace(/[  ]/g, " ")
const de = (rows: object[], kind: ExplainKind, props: ExplainProps) => plain(explain(rows, kind, props, { locale: "de" }).text)

// plural labels on purpose
const LABELS = ["Kosten", "Einnahmen", "Ausgaben", "Desktop und Mobil", "Frauen", "Männer"]
const SINGULAR_VERBS = "stieg|fiel|blieb|liegt|hat|ist|macht|führt|bekommt|veränderte|überholte|überholt|endete|zeigt"
const singularAfterLabel = new RegExp(`(?:${LABELS.join("|")}) (?:${SINGULAR_VERBS})\\b`)

const months = ["Jan", "Feb", "Mär", "Apr"]
const trend = months.map((month, i) => ({ month, kosten: [10, 30, 12, 20][i], einnahmen: [15, 12, 25, 18][i], ausgaben: [5, 6, 7, 9][i], mix: [8, 9, 4, 30][i] }))
const trendConfig = { kosten: { label: "Kosten" }, einnahmen: { label: "Einnahmen" }, ausgaben: { label: "Ausgaben" }, mix: { label: "Desktop und Mobil" } }
const categories = [
  { name: "Kosten", a: 40, b: 10, c: 3 },
  { name: "Einnahmen", a: 25, b: 30, c: 5 },
  { name: "Desktop und Mobil", a: 10, b: 20, c: 40 },
]
const pairConfig = { a: { label: "Frauen" }, b: { label: "Männer" } }

const cases: [string, ExplainKind, object[], ExplainProps][] = [
  ["line, one series", "line", trend, { index: "month", series: ["kosten"], config: trendConfig }],
  ["line, two series", "line", trend, { index: "month", series: ["kosten", "einnahmen"], config: trendConfig }],
  ["line, highlighted", "line", trend, { index: "month", series: ["kosten", "einnahmen", "mix"], config: trendConfig, focus: "kosten" }],
  ["line, many series", "line", trend, { index: "month", series: ["kosten", "einnahmen", "ausgaben", "mix"], config: trendConfig }],
  ["area, percent", "area", trend, { index: "month", series: ["kosten", "einnahmen"], config: trendConfig, stack: "percent" }],
  ["bar", "bar", categories, { index: "name", series: ["a"] }],
  ["bar, two series", "bar", categories, { index: "name", series: ["a", "b"], config: pairConfig }],
  ["bar, stacked", "bar", categories, { index: "name", series: ["a", "b"], config: pairConfig, stacked: true }],
  ["bar, many series", "bar", categories, { index: "name", series: ["a", "b", "c"], config: { ...pairConfig, c: { label: "Kosten" } } }],
  ["pie", "pie", categories, { nameKey: "name", valueKey: "a" }],
  ["pie, highlighted", "pie", categories, { nameKey: "name", valueKey: "a", focus: "Kosten" }],
  ["radial", "radial", categories, { nameKey: "name", valueKey: "a", max: 50 }],
  ["radar, one", "radar", categories, { index: "name", series: ["a"], config: { a: { label: "Kosten" } } }],
  ["radar, two", "radar", categories, { index: "name", series: ["a", "b"], config: pairConfig }],
  ["pictogram", "pictogram", categories, { nameKey: "name", valueKey: "a" }],
  ["slope", "slope", categories, { index: "name", series: ["a", "b"] }],
  ["dumbbell", "dumbbell", categories, { index: "name", series: ["a", "b"], config: pairConfig }],
  ["pyramid", "pyramid", categories, { index: "name", series: ["a", "b"], config: pairConfig }],
  ["diverging", "diverging", categories, { index: "name", series: ["a", "b", "c"] }],
  ["bar race", "bar-race", trend, { index: "month", series: ["kosten", "einnahmen"], config: trendConfig }],
  ["tile map", "tile-map", trend, { index: "month", series: ["kosten", "einnahmen"], config: trendConfig }],
]

describe("German explanations with plural labels", () => {
  for (const [name, kind, rows, props] of cases) {
    it(name, () => {
      const text = de(rows, kind, props)
      assert.ok(text.length > 10, `${name}: "${text}"`)
      assert.doesNotMatch(text, singularAfterLabel, `${name}: "${text}"`)
    })
  }

  it("trends: the label leads, the change is a noun", () => {
    assert.equal(
      de(trend, "line", { index: "month", series: ["kosten"], config: trendConfig }),
      "Kosten: Anstieg von 10 (Jan) auf 20 (Apr), +100 %. Der Höchstwert war 30 (Feb)."
    )
    assert.equal(
      de(trend, "line", { index: "month", series: ["kosten", "einnahmen"], config: trendConfig }),
      "Zwischen Jan und Apr: Anstieg bei Kosten von 10 auf 20 (+100 %); Anstieg bei Einnahmen von 15 auf 18 (+20 %). Am Ende (Apr) vorn: Kosten mit 20. Kosten und Einnahmen tauschten 3-mal die Plätze."
    )
    const once = months.map((month, i) => ({ month, kosten: [10, 12, 20, 25][i], einnahmen: [15, 16, 17, 18][i] }))
    assert.match(de(once, "line", { index: "month", series: ["kosten", "einnahmen"], config: trendConfig }), /Überholt \(Mär\): Kosten jetzt vor Einnahmen\.$/)
  })

  it("bars, pies, pairs and scales of answers name the label after a noun", () => {
    assert.equal(de(categories, "bar", { index: "name", series: ["a"] }), "Höchster Wert: Kosten (40), niedrigster: Desktop und Mobil (10). Der höchste Wert ist 4-mal so groß wie der niedrigste. 3 Kategorien, zusammen 75.")
    assert.match(de(categories, "pie", { nameKey: "name", valueKey: "a" }), /^Größter Anteil: Kosten mit 53 % \(40\), gefolgt von Einnahmen mit 33 %\./)
    assert.match(de(categories, "slope", { index: "name", series: ["a", "b"] }), /^2 von 3 stiegen von a bis b\. Am stärksten gestiegen: Desktop und Mobil, von 10 auf 20 \(\+100 %\)\. Am stärksten gefallen: Kosten/)
    assert.match(de(categories, "pyramid", { index: "name", series: ["a", "b"], config: pairConfig }), /Männer: in 2 von 3 Stufen über Frauen\.$/)
    assert.match(de(categories, "diverging", { index: "name", series: ["a", "b", "c"] }), /^Am meisten Zustimmung: Desktop und Mobil \(57 %\), am meisten Ablehnung: Kosten \(75 %\)\./)
  })

  it("one of several rose: singular verb for one, plural for more", () => {
    const rows = [{ n: "A", a: 1, b: 2 }, { n: "B", a: 3, b: 2 }, { n: "C", a: 5, b: 4 }]
    assert.match(de(rows, "slope", { index: "n", series: ["a", "b"] }), /^1 von 3 stieg von a bis b\./)
  })

  it("the crossing callout needs no verb", () => {
    const explanation = explain(trend, "line", { index: "month", series: ["kosten", "einnahmen"], config: trendConfig }, { locale: "de" })
    const notes = insightAnnotations(explanation, "line", ["cross"], { config: trendConfig, locale: "de" })
    assert.equal(notes[0]?.label, "Kosten jetzt vor Einnahmen")
  })
})
