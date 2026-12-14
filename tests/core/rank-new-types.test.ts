// Auto-select for the pictogram, slope, dumbbell, pyramid and diverging charts: each is suggested on its own
// signals, with reasons, and stays out of the way of the classic charts otherwise.
import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import { detectColumns } from "@/lib/core/detect"
import { suggestCharts } from "@/lib/core/rank"

const rank = (input: Parameters<typeof detectColumns>[0], options = {}) => suggestCharts(detectColumns(input), { limit: 5, ...options })
const charts = (input: Parameters<typeof detectColumns>[0]) => rank(input).suggestions.map((s) => s.chart)

describe("auto-select of the new chart types", () => {
  it("picks a population pyramid for women and men by age band", () => {
    const csv = ["age,women,men", "0-19,7.3,7.7", "20-39,9.6,10.1", "40-59,11.2,11.4", "60-79,9.4,8.3", "80+,3.6,2.3"].join("\n")
    const r = rank(csv)
    assert.equal(r.suggestions[0].chart, "pyramid")
    assert.deepEqual(r.suggestions[0].props, { index: "age", series: ["women", "men"] })
    assert.ok(r.suggestions[0].reasons.some((reason) => reason.includes("women and men are two groups")))
    assert.ok(!charts(csv).includes("dumbbell"), "a clear pyramid is no dumbbell")
  })

  it("picks a slope chart for two years per item, start first, and says why", () => {
    const csv = ["country,2025,2015", "Poland,50,85", "Germany,21,44", "World,33,39", "France,0.3,2.2"].join("\n")
    const r = rank(csv)
    assert.equal(r.suggestions[0].chart, "slope")
    assert.deepEqual(r.suggestions[0].props.series, ["2015", "2025"])
    assert.match(r.suggestions[0].summary, /a start and an end/)
    assert.ok(charts(csv).includes("bar"), "bars stay an alternative")
  })

  it("reads y2000 and before/after as a start and an end too, in German as well", () => {
    assert.equal(charts("country,y2000,y2025\nPoland,94.9,50.4\nGermany,52.1,20.6\nWorld,38,33")[0], "slope")
    const de = suggestCharts(detectColumns("Filiale;vorher;nachher\nA;3;5\nB;4;3\nC;2;6"), { locale: "de" })
    assert.equal(de.suggestions[0].chart, "slope")
    assert.match(de.suggestions[0].summary, /ein Anfang und ein Ende/)
  })

  it("hands many items with two years to the dumbbell and says why the slope was dropped", () => {
    const rows = Array.from({ length: 24 }, (_, i) => ({ district: `District ${i + 1}`, "2015": 20 + i, "2025": 30 + (i % 7) }))
    const r = rank(rows)
    assert.equal(r.suggestions[0].chart, "dumbbell")
    assert.equal(r.suggestions[0].props.arrow, true)
    assert.equal(r.rejected.find((x) => x.chart === "slope")?.reason, "More than about 20 items: the lines and labels tangle.")
  })

  it("offers a dumbbell for two groups over many categories, after the bars", () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ job: `Job ${String.fromCharCode(65 + i)}`, women: 30 + i, men: 34 + ((i * 3) % 9) }))
    const r = rank(rows)
    assert.equal(r.suggestions[0].chart, "bar")
    const dumbbell = r.suggestions.find((s) => s.chart === "dumbbell")
    assert.ok(dumbbell, "dumbbell among the suggestions")
    assert.ok(dumbbell.reasons.some((reason) => reason.includes("12 categories")))
  })

  it("picks a diverging chart for the levels of an answer scale, in either order and in German", () => {
    const en = ["question,Strongly disagree,Disagree,Neutral,Agree,Strongly agree", "Easy to start,3,5,12,45,35", "Good docs,5,10,25,40,20", "Fast enough,12,18,30,28,12"].join("\n")
    const r = rank(en)
    assert.equal(r.suggestions[0].chart, "diverging")
    assert.deepEqual(r.suggestions[0].props.series, ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"])
    const reversed = ["question,Strongly agree,Agree,Neutral,Disagree,Strongly disagree", "Easy,35,45,12,5,3", "Docs,20,40,25,10,5"].join("\n")
    assert.deepEqual(rank(reversed).suggestions[0].props.series, ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"])
    const de = ["Frage;Stimme gar nicht zu;Stimme eher nicht zu;Teils teils;Stimme eher zu;Stimme voll zu", "Einfach;3;5;12;45;35", "Doku;5;10;25;40;20"].join("\n")
    assert.equal(rank(de).suggestions[0].chart, "diverging")
  })

  it("offers a diverging bar for one value with both signs, after the bars", () => {
    const r = rank("team,change\nNorth,12\nSouth,-8\nEast,3\nWest,-2")
    assert.equal(r.suggestions[0].chart, "bar")
    assert.ok(r.suggestions.some((s) => s.chart === "diverging"))
  })

  it("offers a pictogram for a few counts of people, with a unit that keeps the icons countable", () => {
    const r = rank("continent,people\nAfrica,1500000000\nEurope,745000000\nOceania,46000000")
    const pictogram = r.suggestions.find((s) => s.chart === "pictogram")
    assert.ok(pictogram)
    assert.equal(pictogram.props.unit, 50000000)
    assert.ok(pictogram.score > 0.7)
    assert.equal(r.suggestions[0].chart, "bar")
  })

  it("leaves the classic cases alone", () => {
    assert.equal(charts("month,visitors\n2026-01-01,120\n2026-02-01,180\n2026-03-01,150")[0], "line")
    assert.ok(!charts({ channel: ["Mobile", "Desktop", "Tablet"], share: ["55 %", "35 %", "10 %"] }).includes("pictogram"), "shares are no counts")
    const scatter = Array.from({ length: 20 }, (_, i) => ({ height: 150 + i * 2, weight: 50 + i * 1.5 + (i % 3) }))
    assert.equal(charts(scatter)[0], "scatter")
    assert.ok(!charts("region,revenue,cost\nNorth,10,8\nSouth,12,9\nEast,7,6").includes("slope"), "two measures without a time are no slope")
  })
})
