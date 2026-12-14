// The plain-language explanation of the pictogram, slope, dumbbell, pyramid and diverging charts.
import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import { explain } from "@/lib/core/explain"

const stores = [
  { store: "Berlin", y2025: 42, y2026: 51 },
  { store: "Hamburg", y2025: 38, y2026: 35 },
  { store: "Munich", y2025: 30, y2026: 44 },
]
const pairProps = { index: "store", series: ["y2025", "y2026"], config: { y2025: { label: "2025" }, y2026: { label: "2026" } } }

describe("explain the new chart types", () => {
  it("slope: how many rose, who rose and who fell most", () => {
    assert.equal(explain(stores, "slope", pairProps).text, "2 of 3 rose from 2025 to 2026. Munich rose most, from 30 to 44 (+47%). Hamburg fell most, from 38 to 35 (−7.9%).")
    assert.match(explain(stores, "slope", pairProps, { locale: "de" }).text, /^2 von 3 stiegen von 2025 bis 2026\. Am stärksten gestiegen: Munich/)
  })

  it("dumbbell: the largest and the smallest gap, and which value is mostly higher", () => {
    assert.equal(explain(stores, "dumbbell", pairProps).text, "The gap is largest for Munich (30 against 44), smallest for Hamburg (38 against 35). 2026 is above 2025 in 2 of 3 rows.")
  })

  it("pyramid: totals, the largest band and who outnumbers whom, also with a negative left side", () => {
    const rows = [
      { age: "0-19", women: -18, men: 19 },
      { age: "20-59", women: -50, men: 51 },
      { age: "60+", women: -31, men: 24 },
    ]
    const text = explain(rows, "pyramid", { index: "age", series: ["women", "men"], config: { women: { label: "Women" }, men: { label: "Men" } } }).text
    assert.equal(text, "Women: 99 in all, Men: 94. The largest band is 20-59 (Women 50, Men 51). Men outnumber Women in 2 of 3 bands.")
  })

  it("diverging: the item with the most positive and the most negative answers; one field reads like bars", () => {
    const rows = [
      { q: "Easy", no: 10, maybe: 10, yes: 80 },
      { q: "Fast", no: 40, maybe: 20, yes: 40 },
    ]
    assert.equal(explain(rows, "diverging", { index: "q", series: ["no", "maybe", "yes"] }).text, "Easy gets the most positive answers (80%), Fast the most negative (40%).")
    assert.match(explain([{ t: "A", c: 5 }, { t: "B", c: -3 }], "diverging", { index: "t", series: ["c"] }).text, /A has the highest value \(5\), B the lowest \(-3\)/)
  })

  it("pictogram: the largest and smallest count and the total", () => {
    const rows = [
      { role: "Engineers", answers: 120 },
      { role: "Managers", answers: 40 },
    ]
    assert.equal(explain(rows, "pictogram", { nameKey: "role", valueKey: "answers" }).text, "Engineers has the highest value (120), Managers the lowest (40). The highest is 3 times the lowest. 2 categories, 160 in total.")
  })
})
