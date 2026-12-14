// "Explain this chart": the text comes from the numbers the chart draws, in English and German; the facts behind it
// feed the automatic insight callouts. Every gallery chart gets an explanation whose numbers are in its data.
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { describe, test as it } from "node:test"

import { pointFixtures, seriesFixtures, sliceFixtures, type FixtureSet } from "@/lib/chart-fixtures"
import { lineContract } from "@/lib/core/contracts/line"
import { CHART_NAMES } from "@/lib/core/define"
import {
  correlation,
  defaultInsights,
  explain,
  insightAnnotations,
  type ExplainFact,
  type ExplainKind,
  type ExplainProps,
} from "@/lib/core/explain"

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]
const visits = months.map((month, i) => ({ month, desktop: [186, 305, 237, 73, 209, 214][i], mobile: [80, 200, 120, 190, 130, 240][i] }))
const config = { desktop: { label: "Desktop" }, mobile: { label: "Mobile" } }
/** Intl writes German percent with a narrow no-break space; compare with plain spaces. */
const plain = (text: string) => text.replace(/[\u202f\u00a0]/g, " ")

describe("explain: lines and areas", () => {
  it("tells the change of one series, with the peak and low in between", () => {
    const { text } = explain(visits, lineContract, { index: "month", series: ["desktop"], config })
    assert.equal(text, "Desktop rose from 186 in Jan to 214 in Jun (+15%). It peaked at 305 in Feb; it was lowest at 73 in Apr.")
    const de = plain(explain(visits, "line", { index: "month", series: ["desktop"], config }, { locale: "de" }).text)
    assert.equal(de, "Desktop stieg von 186 (Jan) auf 214 (Jun), +15 %. Der Höchstwert war 305 (Feb); der Tiefstwert 73 (Apr).")
  })

  it("leaves out extremes at the ends: a steady rise needs no peak", () => {
    const rows = [1, 2, 3, 5, 8].map((value, i) => ({ t: `T${i}`, v: value }))
    assert.equal(explain(rows, "line", { index: "t", series: ["v"] }).text, "v rose from 1 in T0 to 8 in T4 (+700%).")
  })

  it("says level when the change is tiny, and falls back to absolute change from zero or below", () => {
    const level = [100, 120, 90, 101].map((value, i) => ({ t: `T${i}`, v: value }))
    assert.match(explain(level, "line", { index: "t", series: ["v"] }).text, /^v stayed about level at 101 between T0 and T3\./)
    const fromZero = [0, 4, 10].map((value, i) => ({ t: `T${i}`, v: value }))
    assert.match(explain(fromZero, "line", { index: "t", series: ["v"] }).text, /\(\+10\)/)
    const negative = [-5, -2, -8].map((value, i) => ({ t: `T${i}`, v: value }))
    assert.match(explain(negative, "line", { index: "t", series: ["v"] }).text, /fell from -5 in T0 to -8 in T2 \(−3\)/)
  })

  it("skips gaps as the chart does", () => {
    const rows = [{ t: "A", v: null }, { t: "B", v: 10 }, { t: "C", v: Number.NaN }, { t: "D", v: 20 }, { t: "E", v: null }]
    assert.equal(explain(rows, "line", { index: "t", series: ["v"] }).text, "v rose from 10 in B to 20 in D (+100%).")
  })

  it("compares several series: who ends highest, who overtook whom", () => {
    const rows = [
      { m: "Jan", a: 10, b: 5 },
      { m: "Feb", a: 9, b: 8 },
      { m: "Mar", a: 8, b: 11 },
    ]
    const result = explain(rows, "line", { index: "m", config: { a: { label: "Desktop" }, b: { label: "Mobile" } } })
    assert.equal(
      result.text,
      "Between Jan and Mar, Desktop fell from 10 to 8 (−20%), Mobile rose from 5 to 11 (+120%). Mobile ended highest, at 11 in Mar. Mobile overtook Desktop in Mar."
    )
    const cross = result.facts.find((fact) => fact.kind === "cross")
    assert.deepEqual(cross, { kind: "cross", series: "b", other: "a", index: "Mar", value: 11, position: 2 })
  })

  it("summarises many series by the ends and the biggest mover", () => {
    const rows = [
      { t: "2020", a: 10, b: 20, c: 30, d: 40 },
      { t: "2025", a: 30, b: 22, c: 31, d: 35 },
    ]
    assert.equal(explain(rows, "line", { index: "t" }, {}).text, "")
    const text = explain(rows, "line", { index: "t", series: ["a", "b", "c", "d"] }).text
    assert.equal(text, "Of 4 series, d ended highest (35) and b lowest (22). a changed most (+200%).")
  })

  it("leads with the highlighted series", () => {
    const text = explain(visits, "line", { index: "month", config, focus: "mobile" }).text
    assert.match(text, /^Mobile rose from 80 in Jan to 240 in Jun \(\+200%\)\./)
    assert.match(text, /Mobile overtook Desktop in Jun\. Mobile ended highest, at 240 in Jun\.$/)
  })

  it("does not compare series on different axes", () => {
    const rows = [
      { m: "Jan", rain: 48, temp: 1 },
      { m: "Jul", rain: 95, temp: 20 },
    ]
    const series = [
      { key: "rain", type: "bar" },
      { key: "temp", type: "line", axis: "right" },
    ]
    const text = explain(rows, "composed", { index: "m", series }).text
    assert.doesNotMatch(text, /highest|overtook/)
  })

  it("adds the total of a stack and the share of a percent stack", () => {
    const rows = [
      { y: "2019", a: 10, b: 30 },
      { y: "2025", a: 60, b: 40 },
    ]
    assert.match(explain(rows, "area", { index: "y", series: ["a", "b"], stack: "stacked" }).text, /Together they went from 40 to 100 \(\+150%\)\.$/)
    assert.match(explain(rows, "area", { index: "y", series: ["a", "b"], stack: "percent" }).text, /At the end, a makes up 60% of the total \(25% at the start\)\.$/)
  })

  it("formats numbers and labels as the chart does", () => {
    const text = explain(visits, "line", { index: "month", series: ["desktop"], config }, { format: (v) => `${v} k`, formatIndex: (m) => m.toUpperCase() }).text
    assert.match(text, /^Desktop rose from 186 k in JAN to 214 k in JUN/)
  })
})

describe("explain: bars", () => {
  const teams = [
    { team: "North", orders: 182 },
    { team: "East", orders: 146 },
    { team: "South", orders: 231 },
    { team: "West", orders: 97 },
  ]

  it("names highest and lowest, the ratio and the total", () => {
    assert.equal(
      explain(teams, "bar", { index: "team", series: ["orders"] }).text,
      "South has the highest value (231), West the lowest (97). The highest is 2.4 times the lowest. 4 categories, 656 in total."
    )
    assert.equal(
      explain(teams, "bar", { index: "team", series: ["orders"] }, { locale: "de" }).text,
      "South hat den höchsten Wert (231), West den niedrigsten (97). Der höchste Wert ist 2,4-mal so groß wie der niedrigste. 4 Kategorien, zusammen 656."
    )
  })

  it("says so when all values are equal, or there is one bar", () => {
    const equal = [{ c: "A", v: 5 }, { c: "B", v: 5 }]
    assert.equal(explain(equal, "bar", { index: "c", series: ["v"] }).text, "All 2 have the same value (5).")
    assert.equal(explain([{ c: "A", v: 5 }], "bar", { index: "c", series: ["v"] }).text, "A: 5.")
  })

  it("compares series side by side, and says when two tie", () => {
    assert.equal(
      explain(visits, "bar", { index: "month", config }).text,
      "Desktop is higher than Mobile in 4 of 6 categories. The largest single value is Desktop in Feb (305)."
    )
    const tie = [{ q: "Q1", a: 2, b: 1 }, { q: "Q2", a: 1, b: 2 }]
    assert.match(explain(tie, "bar", { index: "q", series: ["a", "b"] }).text, /^a and b are each highest in 1 of 2 categories\./)
  })

  it("leads with the highlighted series against each other one", () => {
    const rows = [
      { q: "Q1", plan: 120, actual: 112, last: 98 },
      { q: "Q2", plan: 130, actual: 141, last: 105 },
    ]
    assert.equal(
      explain(rows, "bar", { index: "q", series: ["plan", "actual", "last"], focus: "actual" }).text,
      "actual is higher than plan in 1 of 2 categories and last in 2 of 2 categories. The largest single value is actual in Q2 (141)."
    )
  })

  it("explains stacked bars by their totals", () => {
    assert.match(explain(visits, "bar", { index: "month", config, stacked: true }).text, /^Feb has the largest total \(505\), Apr the smallest \(263\)\./)
  })
})

describe("explain: shares, profiles, relationships, motion", () => {
  const channels = [
    { channel: "search", visits: 4200 },
    { channel: "social", visits: 2600 },
    { channel: "email", visits: 800 },
    { channel: "broken", visits: -5 },
  ]

  it("pie: largest share, the next, the smallest and the total; slices below zero are left out like in the chart", () => {
    const result = explain(channels, "pie", { nameKey: "channel", valueKey: "visits" })
    assert.equal(result.text, "search is the largest share at 55% (4,200), followed by social at 34%. The smallest of 3 slices is email at 11%; 7,600 in total.")
    const shares = result.facts.filter((fact): fact is Extract<ExplainFact, { kind: "share" }> => fact.kind === "share")
    assert.ok(Math.abs(shares.reduce((sum, fact) => sum + fact.share, 0) - 1) < 1e-9)
    assert.equal(explain([{ n: "All", v: 3 }], "pie", { nameKey: "n", valueKey: "v" }).text, "All makes up the whole (3).")
  })

  it("pie: leads with the highlighted slice", () => {
    assert.equal(
      explain(channels, "pie", { nameKey: "channel", valueKey: "visits", focus: "email" }).text,
      "email makes up 11% (800) of 7,600. It ranks 3 of 3 by size. search is the largest share at 55% (4,200)."
    )
  })

  it("radial: highest and lowest ring, against the goal", () => {
    const rows = [{ goal: "Stand", value: 92 }, { goal: "Move", value: 64 }]
    assert.equal(
      plain(explain(rows, "radial", { nameKey: "goal", valueKey: "value", max: 100 }, { locale: "de" }).text),
      "Stand ist am höchsten mit 92 von 100 (92 %), Move am niedrigsten mit 64 von 100 (64 %)."
    )
  })

  it("radar: strongest and weakest axis, and who scores higher how often", () => {
    const rows = [
      { skill: "Speed", ours: 8, theirs: 6 },
      { skill: "Price", ours: 5, theirs: 8 },
      { skill: "Support", ours: 9, theirs: 5 },
    ]
    assert.equal(explain(rows, "radar", { index: "skill", series: ["ours"] }).text, "ours is strongest on Support (9) and weakest on Price (5).")
    assert.match(explain(rows, "radar", { index: "skill", series: ["ours", "theirs"] }).text, /^ours scores higher than theirs on 2 of 3 axes\./)
  })

  it("scatter: direction and strength from Pearson's r", () => {
    assert.equal(correlation([1, 2, 3, 4], [2, 4, 6, 8]), 1)
    assert.equal(correlation([1, 2, 3, 4], [8, 6, 4, 2]), -1)
    assert.equal(correlation([1, 1, 1], [1, 2, 3]), undefined)
    const rising = pointFixtures.regular
    assert.match(explain(rising, "scatter", { x: "x", y: "y" }).text, /^The higher x, the higher y \(strong positive relationship, r = 0\.\d\d, \d+ points\)\./)
    const flat = [{ x: 1, y: 5 }, { x: 2, y: 1 }, { x: 3, y: 5 }, { x: 4, y: 1 }, { x: 5, y: 5 }]
    assert.match(explain(flat, "scatter", { x: "x", y: "y" }, { locale: "de" }).text, /^x und y zeigen keinen klaren Zusammenhang/)
  })

  it("races: who leads at the start and the end, how often the lead changed", () => {
    const rows = [
      { year: "2000", a: 5, b: 3 },
      { year: "2010", a: 4, b: 6 },
      { year: "2020", a: 7, b: 6 },
      { year: "2030", a: 7, b: 9 },
    ]
    assert.equal(
      explain(rows, "bar-race", { index: "year", series: ["a", "b"] }).text,
      "a leads at the start (2000, 5); at the end (2030) b leads with 9. The lead changes 3 times."
    )
    assert.equal(explain(rows.slice(0, 1), "line-race", { index: "year", series: ["a", "b"] }).text, "a leads from 2000 to 2000, from 5 to 5.")
  })

  it("tile map: highest and lowest region at the last point in time", () => {
    const rows = [{ year: "2020", BY: 3, BE: 5 }, { year: "2025", BY: 9, BE: 4 }]
    assert.equal(explain(rows, "tile-map", { index: "year" }, { labels: { BY: "Bayern", BE: "Berlin" } }).text, "In 2025, Bayern has the highest value (9) and Berlin the lowest (4).")
  })

  it("returns an empty text for nothing to explain or an unknown chart", () => {
    assert.equal(explain([], "line", { index: "t", series: ["v"] }).text, "")
    assert.equal(explain(null, "bar", { index: "t", series: ["v"] }).text, "")
    assert.equal(explain(visits, "sankey" as ExplainKind, { index: "month" }).text, "")
  })
})

describe("explain survives the awkward data of every chart", () => {
  const sets = Object.keys(seriesFixtures) as FixtureSet[]
  const propsFor = (chart: string): ExplainProps =>
    chart === "pie" || chart === "radial"
      ? { nameKey: "name", valueKey: "value" }
      : chart === "scatter"
        ? { x: "x", y: "y" }
        : { index: "label", series: ["a", "b"] }
  for (const chart of CHART_NAMES) {
    it(chart, () => {
      for (const set of sets) {
        const rows = chart === "pie" || chart === "radial" ? sliceFixtures[set] : chart === "scatter" ? pointFixtures[set] : seriesFixtures[set]
        const { text } = explain(rows, chart, propsFor(chart))
        assert.doesNotMatch(text, /NaN|undefined|Infinity|null/, `${chart} ${set}: ${text}`)
        if (set === "empty") assert.equal(text, "", `${chart} empty`)
        else assert.ok(text.length > 5, `${chart} ${set} explains something`)
      }
    })
  }
})

describe("insight annotations", () => {
  it("points at the peak, the biggest step and the crossing of a line chart", () => {
    const explanation = explain(visits, "line", { index: "month", config })
    const notes = insightAnnotations(explanation, "line", defaultInsights("line"), { config })
    assert.deepEqual(
      notes.map(({ x, series, label, insight }) => ({ x, series, label, insight })),
      [
        { x: "Feb", series: "desktop", label: "Desktop: Peak 305", insight: "max" },
        { x: "Apr", series: "desktop", label: "Desktop: −164, biggest drop", insight: "change" },
        { x: "Jun", series: "mobile", label: "Mobile passes Desktop", insight: "cross" },
      ]
    )
  })

  it("speaks German and says highest instead of peak across categories", () => {
    const rows = [{ c: "A", v: 3 }, { c: "B", v: 9 }, { c: "C", v: 1 }]
    const notes = insightAnnotations(explain(rows, "bar", { index: "c", series: ["v"] }), "bar", ["max", "min"], { locale: "de" })
    assert.deepEqual(notes.map((note) => note.label), ["Höchster Wert 9", "Niedrigster Wert 1"])
    assert.equal(notes[0].y, undefined, "the chart places it on its own bar")
  })

  it("keeps to the highlighted series", () => {
    const explanation = explain(visits, "line", { index: "month", config, focus: "mobile" })
    const [max] = insightAnnotations(explanation, "line", ["max"], { config, focus: "mobile" })
    assert.deepEqual([max.series, max.label], ["mobile", "Mobile: Peak 240"])
  })

  it("gives scatter points their own y and pies the share of the largest slice", () => {
    const [top] = insightAnnotations(explain(pointFixtures.regular, "scatter", { x: "x", y: "y" }), "scatter", ["max"])
    assert.equal(typeof top.x, "number")
    assert.equal(typeof top.y, "number")
    const [slice] = insightAnnotations(explain(sliceFixtures.regular, "pie", { nameKey: "name", valueKey: "value" }), "pie", ["max"])
    assert.deepEqual([slice.x, slice.label], ["North", "Largest 38%"])
  })
})

describe("every gallery chart has an explanation that matches its data", () => {
  const dir = "components/gallery"
  const files = readdirSync(dir).filter((file) => file.endsWith(".tsx"))

  /** The rows, chart and data props of a gallery file, read from its source. */
  function readGallery(file: string) {
    const code = readFileSync(`${dir}/${file}`, "utf8").replace(/\r\n/g, "\n")
    const start = code.indexOf("export const sample = ") + "export const sample = ".length
    const end = code.indexOf("]\n\n", start) + 1
    const rows = new Function(`return ${code.slice(start, end)}`)() as Record<string, unknown>[]
    const chart = file.slice(0, file.indexOf("-chart-")) as ExplainKind
    const attr = (name: string) => code.match(new RegExp(`\\s${name}="([^"]+)"`))?.[1]
    const configBlock = code.match(/const config = \{\n([\s\S]*?)\n\}/)?.[1] ?? ""
    const configKeys = [...configBlock.matchAll(/^ {2}(?:"([^"]+)"|(\w+)):/gm)].map((match) => match[1] ?? match[2])
    const seriesList = code.match(/\sseries=\{\[([^\]]*)\]\}/)?.[1]
    const series = seriesList
      ? [...seriesList.matchAll(/(?:key:\s*)?"([^"]+)"/g)].map((match) => match[1]).filter((key) => configKeys.includes(key) || rows.some((row) => key in row))
      : undefined
    const props: ExplainProps = {
      index: attr("index"),
      nameKey: attr("nameKey"),
      valueKey: attr("valueKey"),
      x: attr("x"),
      y: attr("y"),
      group: attr("group"),
      stack: attr("stack") as ExplainProps["stack"],
      stacked: /\sstacked[\s>]/.test(code),
      max: Number(code.match(/\smax=\{(\d+)\}/)?.[1]) || undefined,
      series: series ?? configKeys.filter((key) => rows.some((row) => typeof row[key] === "number")),
    }
    return { rows, chart, props }
  }

  for (const file of files) {
    it(file, () => {
      const { rows, chart, props } = readGallery(file)
      for (const locale of ["en", "de"] as const) {
        const { text, facts } = explain(rows, chart, props, { locale })
        assert.ok(text.length > 20, `${file} ${locale}: "${text}"`)
        assert.doesNotMatch(text, /NaN|undefined|Infinity|null/, `${file}: ${text}`)
        // every extreme the text is built on is a value of the data
        const cells = new Set(rows.flatMap((row) => Object.values(row)).filter((value) => typeof value === "number"))
        for (const fact of facts) {
          if (fact.kind === "max" || fact.kind === "min") assert.ok(cells.has(fact.value), `${file}: ${fact.kind} ${fact.value} is in the data`)
        }
      }
    })
  }
})
