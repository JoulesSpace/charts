// Highlight and automatic insights of the pictogram, slope, dumbbell, pyramid and diverging charts.
import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import { defaultInsights, explain, insightAnnotations } from "@/lib/core/explain"

const stores = [
  { store: "Berlin", y2025: 42, y2026: 51 },
  { store: "Hamburg", y2025: 38, y2026: 35 },
  { store: "Munich", y2025: 30, y2026: 44 },
]
const pairProps = { index: "store", series: ["y2025", "y2026"], config: { y2025: { label: "2025" }, y2026: { label: "2026" } } }
const answers = [
  { q: "Easy", no: 10, maybe: 10, yes: 80 },
  { q: "Fast", no: 40, maybe: 20, yes: 40 },
]

describe("a highlighted row leads the explanation", () => {
  it("slope and dumbbell: the row's two values first", () => {
    const slope = explain(stores, "slope", { ...pairProps, focus: "Hamburg" })
    assert.equal(slope.sentences[0], "Hamburg: 38 in 2025, 35 in 2026 (−7.9%).")
    assert.ok(slope.sentences.length <= 3)
    const dumbbell = explain(stores, "dumbbell", { ...pairProps, focus: ["Berlin"] }, { locale: "de" })
    assert.equal(dumbbell.sentences[0], "Berlin: 42 (2025), 51 (2026), Abstand 9.")
  })

  it("pictogram: the category's count and rank", () => {
    const rows = [
      { role: "Engineers", answers: 120 },
      { role: "Managers", answers: 40 },
      { role: "Designers", answers: 60 },
    ]
    assert.equal(explain(rows, "pictogram", { nameKey: "role", valueKey: "answers", focus: "Designers" }).sentences[0], "Designers: 60, 2 of 3 by size.")
  })

  it("diverging: the question's positive and negative shares", () => {
    assert.equal(explain(answers, "diverging", { index: "q", series: ["no", "maybe", "yes"], focus: "Fast" }).sentences[0], "Fast: 40% positive, 40% negative.")
  })

  it("two highlighted rows, or a name that is not there, change nothing", () => {
    const plain = explain(stores, "slope", pairProps).text
    assert.equal(explain(stores, "slope", { ...pairProps, focus: ["Berlin", "Munich"] }).text, plain)
    assert.equal(explain(stores, "slope", { ...pairProps, focus: "Cologne" }).text, plain)
  })
})

describe("automatic insights of the new chart types", () => {
  it("defaults: the biggest move for slope and dumbbell, both ends for diverging", () => {
    assert.deepEqual(defaultInsights("slope"), ["change"])
    assert.deepEqual(defaultInsights("dumbbell"), ["change"])
    assert.deepEqual(defaultInsights("diverging"), ["max", "min"])
    assert.deepEqual(defaultInsights("pictogram"), ["max"])
    assert.deepEqual(defaultInsights("pyramid"), ["max"])
  })

  it("slope: the row that moved most, at its end, without a series prefix", () => {
    const notes = insightAnnotations(explain(stores, "slope", pairProps), "slope", ["change", "max", "min"], pairProps)
    assert.deepEqual(
      notes.map(({ x, series, label, insight }) => ({ x, series, label, insight })),
      [
        { x: "Berlin", series: "y2026", label: "Highest 51", insight: "max" },
        { x: "Hamburg", series: "y2026", label: "Lowest 35", insight: "min" },
        { x: "Munich", series: "y2026", label: "+14, biggest rise", insight: "change" },
      ]
    )
  })

  it("dumbbell: the widest gap, in German", () => {
    const notes = insightAnnotations(explain(stores, "dumbbell", pairProps), "dumbbell", undefined, { ...pairProps, locale: "de" })
    assert.deepEqual(notes.map(({ x, label }) => ({ x, label })), [{ x: "Munich", label: "Größter Abstand 14" }])
  })

  it("diverging: the most positive and the most negative question", () => {
    const props = { index: "q", series: ["no", "maybe", "yes"] }
    const notes = insightAnnotations(explain(answers, "diverging", props), "diverging", undefined, props)
    assert.deepEqual(
      notes.map(({ x, series, label }) => ({ x, series, label })),
      [
        { x: "Easy", series: "positive", label: "Most positive 80%" },
        { x: "Fast", series: "negative", label: "Most negative 40%" },
      ]
    )
    // one signed field reads like bars
    const signed = { index: "t", series: ["c"] }
    const rows = [{ t: "A", c: 5 }, { t: "B", c: -3 }]
    assert.deepEqual(insightAnnotations(explain(rows, "diverging", signed), "diverging", undefined, signed).map((note) => note.label), ["Highest 5", "Lowest -3"])
  })

  it("pictogram and pyramid: the largest", () => {
    const rows = [
      { role: "Engineers", answers: 120 },
      { role: "Managers", answers: 40 },
    ]
    const props = { nameKey: "role", valueKey: "answers" }
    assert.deepEqual(insightAnnotations(explain(rows, "pictogram", props), "pictogram", undefined, props).map(({ x, label }) => ({ x, label })), [{ x: "Engineers", label: "Highest 120" }])
    const bands = [
      { age: "0-19", women: 18, men: 19 },
      { age: "20-59", women: 50, men: 51 },
    ]
    const pyramid = { index: "age", series: ["women", "men"] }
    assert.deepEqual(insightAnnotations(explain(bands, "pyramid", pyramid), "pyramid", undefined, pyramid).map(({ x, series }) => ({ x, series })), [{ x: "20-59", series: "women" }])
  })
})
