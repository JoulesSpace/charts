import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import { coerceRows, detectColumns, describeColumn } from "@/lib/core/detect"

const typeOf = (values: unknown[], key = "value", options = {}) => {
  const column = detectColumns({ [key]: values }, options).columns[0]
  return { type: column.type, facets: column.facets, confidence: column.confidence, reasons: column.reasons.map((r) => r.code) }
}

describe("detectColumns: numbers", () => {
  it("reads JS numbers as quantitative", () => {
    assert.equal(typeOf([1.5, 2, 3.25]).type, "quantitative")
  })
  it("reads German numbers as text with the decimal comma", () => {
    const t = typeOf(["1.234,5", "980,25", "12.000,00"])
    assert.equal(t.type, "quantitative")
    assert.equal(t.facets.decimal, ",")
    assert.ok(t.reasons.includes("numbersAsText"))
  })
  it("reads English numbers with thousands commas", () => {
    assert.equal(typeOf(["1,234.5", "980.25", "12,000"]).facets.decimal, ".")
  })
  it("flags an ambiguous 1.250 and lowers the confidence", () => {
    const t = typeOf(["1.250", "2.500", "3.750"])
    assert.ok(t.reasons.includes("decimalAmbiguous"))
    assert.ok(t.confidence < 0.9)
  })
  it("finds currencies by sign and by code, before or after", () => {
    assert.equal(typeOf(["€ 1.200,00", "€ 80,50"]).facets.currency, "EUR")
    assert.equal(typeOf(["$1,200", "$80"]).facets.currency, "USD")
    assert.equal(typeOf(["1200 CHF", "80 CHF"]).facets.currency, "CHF")
  })
  it("finds money by the column name", () => {
    const column = detectColumns({ "Umsatz (EUR)": [1200, 980] }).columns[0]
    assert.equal(column.type, "currency")
    assert.equal(column.facets.currency, "EUR")
  })
  it("finds percent by sign and shares by name", () => {
    assert.equal(typeOf(["12 %", "40,5%", "7%"]).type, "percent")
    assert.equal(detectColumns({ share: [0.2, 0.3, 0.5] }).columns[0].facets.percentScale, "unit")
  })
  it("finds durations in clock text, ISO and units", () => {
    assert.equal(typeOf(["1:30", "2:45", "125:10"], "dauer").type, "duration")
    assert.equal(typeOf(["PT1H30M", "PT45M"]).type, "duration")
    assert.equal(typeOf(["250 ms", "120 ms"]).facets.unit, "ms")
  })
  it("reads numbers with units and notes mixed units", () => {
    assert.equal(typeOf(["12 kg", "8 kg"]).facets.unit, "kg")
    assert.ok(typeOf(["12 kg", "8 g", "3 kg"]).reasons.includes("mixedUnits"))
  })
  it("keeps accounting negatives and censored lab values", () => {
    const rows = coerceRows({ v: ["(12)", "8"] }, detectColumns({ v: ["(12)", "8"] }))
    assert.equal(rows[0].v, -12)
    assert.ok(typeOf(["<0,5", "1,2", "3,4"]).reasons.includes("censoredValues"))
  })
})

describe("detectColumns: time", () => {
  it("reads ISO, German and US dates", () => {
    assert.equal(typeOf(["2026-01-31", "2026-02-28"]).facets.temporalFormat, "iso")
    assert.equal(typeOf(["31.01.2026", "28.02.2026"]).facets.temporalFormat, "de")
    assert.equal(typeOf(["01/31/2026", "02/28/2026"]).facets.temporalFormat, "us")
  })
  it("decides day-first slash dates from a value over 12", () => {
    assert.equal(typeOf(["13/01/2026", "02/03/2026"]).facets.temporalFormat, "dmy-slash")
  })
  it("says when day and month cannot be told apart", () => {
    assert.ok(typeOf(["03/04/2026", "05/06/2026"]).reasons.includes("dateOrderAmbiguous"))
  })
  it("finds the granularity: month, quarter, week, year", () => {
    assert.equal(typeOf(["2026-01-01", "2026-02-01", "2026-03-01"]).facets.granularity, "month")
    assert.equal(typeOf(["2026-Q1", "2026-Q2"]).facets.granularity, "quarter")
    assert.equal(typeOf(["KW 1/2026", "KW 2/2026"]).facets.granularity, "week")
    assert.equal(typeOf([2021, 2022, 2023], "Jahr").facets.granularity, "year")
  })
  it("reads German and English month names", () => {
    assert.equal(typeOf(["März 2026", "April 2026"]).type, "temporal")
    assert.equal(typeOf(["Mar 3, 2026", "Apr 9, 2026"]).type, "temporal")
  })
  it("reads Unix timestamps and YYYYMMDD", () => {
    assert.equal(typeOf([1767225600000, 1767312000000], "created").facets.temporalFormat, "unix-ms")
    assert.equal(typeOf([20260131, 20260228], "day").facets.temporalFormat, "yyyymmdd")
  })
  it("reads times of day", () => {
    assert.equal(typeOf(["08:30", "14:15", "17:45"], "uhrzeit").facets.temporalFormat, "time")
  })
  it("does not take amounts in the year range for years", () => {
    assert.notEqual(typeOf([1999, 2004, 2017], "revenue").type, "temporal")
  })
})

describe("detectColumns: categories, ids and places", () => {
  it("reads German and English yes/no, and checkboxes", () => {
    assert.equal(typeOf(["ja", "nein", "ja"]).type, "boolean")
    assert.equal(typeOf(["true", "false"]).type, "boolean")
    assert.equal(detectColumns({ done: ["x", "", "x"] }).columns[0].facets.checkbox, true)
  })
  it("finds ordinal scales and their order", () => {
    assert.deepEqual(typeOf(["M", "S", "L", "XL"]).facets.order, ["S", "M", "L", "XL"])
    assert.deepEqual(typeOf(["hoch", "niedrig", "mittel"]).facets.order, ["niedrig", "mittel", "hoch"])
    assert.deepEqual(typeOf(["18-29", "65+", "30-49", "50-64"]).facets.order, ["18-29", "30-49", "50-64", "65+"])
    assert.equal(typeOf([1, 5, 3, 4], "rating").type, "ordinal")
  })
  it("finds ids: uuids, running numbers, codes by name", () => {
    assert.equal(typeOf(["3f2b8c1e-1d2a-4c3b-9e8f-0a1b2c3d4e5f", "7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d"]).type, "id")
    assert.equal(typeOf([1, 2, 3, 4, 5, 6], "row").type, "id")
    assert.equal(typeOf(["A-1", "A-2", "B-7"], "order_id").type, "id")
  })
  it("reads postal codes with leading zeros as places, not amounts", () => {
    const t = typeOf(["01067", "80331", "20095"], "PLZ")
    assert.equal(t.type, "geo")
    assert.equal(t.facets.geo, "postal")
  })
  it("finds coordinates by name and range", () => {
    assert.equal(typeOf([48.137, 52.52], "lat").facets.geo, "lat")
    assert.equal(typeOf([11.575, 13.405], "lng").facets.geo, "lon")
  })
  it("finds countries in German, English and ISO codes", () => {
    assert.equal(typeOf(["Deutschland", "Frankreich", "Italien"]).facets.geo, "country")
    assert.equal(typeOf(["Germany", "France", "Spain"]).facets.geo, "country")
    assert.equal(typeOf(["DEU", "FRA", "ITA"]).facets.geo, "country")
  })
  it("finds German states by name and code", () => {
    assert.equal(typeOf(["Bayern", "Hessen", "Sachsen", "Berlin"]).facets.geo, "region")
    assert.equal(typeOf(["BY", "HE", "SN"], "Bundesland").facets.geo, "region")
    assert.equal(typeOf(["DE-BY", "DE-HE"]).facets.geo, "region")
  })
  it("reads few distinct words as nominal and long texts as text", () => {
    assert.equal(typeOf(["North", "South", "North", "East"]).type, "nominal")
    assert.equal(typeOf(["The delivery was late but the driver was friendly.", "Good product, would buy again any time."]).type, "text")
  })
})

describe("detectColumns: input forms, empties and schema", () => {
  it("takes rows, columns and CSV text", () => {
    assert.equal(detectColumns([{ a: 1 }, { a: 2 }]).rows, 2)
    assert.equal(detectColumns({ a: [1, 2, 3] }).rows, 3)
    const csv = detectColumns("Monat;Umsatz\n01.01.2026;1.200,50\n01.02.2026;980,00")
    assert.deepEqual(csv.columns.map((c) => c.type), ["temporal", "currency"])
    assert.equal(csv.csv?.delimiter, ";")
  })
  it("passes CSV issues through", () => {
    assert.equal(detectColumns("a,b\n1\n2,3").csv?.issues[0].code, "DATA_W_CSV_FIELD_COUNT")
  })
  it("treats placeholders as empty and counts them", () => {
    const column = detectColumns({ v: [1, "n/a", "", "k.A.", 5] }).columns[0]
    assert.equal(column.type, "quantitative")
    assert.equal(column.nulls, 3)
  })
  it("overrides with a one-line schema and keeps what was detected", () => {
    const d = detectColumns({ code: [1, 2, 3] }, { schema: '{ code: "nominal" }' })
    assert.equal(d.columns[0].type, "nominal")
    assert.equal(d.columns[0].detected?.type, "id")
  })
  it("reports schema mistakes with catalogue codes and did-you-mean", () => {
    const d = detectColumns({ month: ["Jan"] }, { schema: { monht: "temporal", month: "temporl" } })
    assert.deepEqual(d.schemaErrors.map((e) => e.code), ["DATA_E_SCHEMA_COLUMN", "DATA_E_SCHEMA_TYPE"])
    assert.ok(d.schemaErrors[0].text.includes('Did you mean "month"?'))
  })
  it("writes reasons in German", () => {
    const column = detectColumns({ Umsatz: ["1.200,50 €"] }, { locale: "de" }).columns[0]
    assert.ok(column.reasons[0].text.includes("Währungszeichen"))
    assert.equal(describeColumn(column, "de"), "Geldbetrag EUR")
  })
  it("coerces values into chart-ready rows", () => {
    const input = "Monat;Umsatz;Aktiv\n01.03.2026;1.200,50 €;ja\n01.04.2026;980,00 €;nein"
    assert.deepEqual(coerceRows(input, detectColumns(input)), [
      { Monat: "2026-03-01", Umsatz: 1200.5, Aktiv: true },
      { Monat: "2026-04-01", Umsatz: 980, Aktiv: false },
    ])
  })
})

// found on real open-data files (tests/real-csv/)
describe("detectColumns: real-file quirks", () => {
  it("treats Not Available and Eurostat's ':' as empty", () => {
    const t = typeOf(["$28,502", "Not Available", "$20,602", "$22,404", "not applicable"])
    assert.equal(t.type, "currency")
    assert.equal(typeOf(["8", "Not Available", "6", "4", "5", "2", "9", "12", "14", "3", "1", "7", "15"], "Count of Measures").type, "quantitative")
    assert.equal(typeOf(["123.4", ": c", "130.2", ":", "128.9"]).type, "quantitative")
  })

  it("reads numbers with a statistics flag after a space", () => {
    const t = typeOf(["123560.0", "1087616.0 p", "392280.0 p", "728356.8", "98613.9 e"])
    assert.equal(t.type, "quantitative")
  })

  it("reads YYYYMM in a month column as months", () => {
    const t = typeOf(["202601", "202602", "202603", "Summe", "202604"], "MONAT")
    assert.equal(t.type, "temporal")
    assert.equal(t.facets.granularity, "month")
    assert.ok(t.reasons.includes("yyyymm"))
    const rows = coerceRows({ MONAT: ["202601", "202612"] }, detectColumns({ MONAT: ["202601", "202612"] }))
    assert.equal(rows[1].MONAT, "2026-12-01")
  })

  it("does not read pirate or corporate as a rate, but Geburtenrate", () => {
    assert.equal(typeOf(["1", "2", "3", "0", "6"], "PARTI PIRATE").type, "quantitative")
    assert.equal(typeOf(["1", "2", "3", "0", "6"], "corporate").type, "quantitative")
    assert.equal(typeOf(["1.2", "1.4", "1.5"], "Geburtenrate").type, "percent")
  })

  it("reads a change in percent as percent, also below zero", () => {
    const t = typeOf(["17.24", "-29.41", "16.67", "-7.14", "65.38"], "VERAEND_VORMONAT_PROZENT")
    assert.equal(t.type, "percent")
    assert.equal(typeOf(["-1,08", "6,89", "-13,35"], "DiffProzent").type, "percent")
  })

  it("reads pence per litre as money, not as a rate", () => {
    assert.equal(typeOf(["57.95", "57.95", "52.95"], "Duty rate in pence/litre").type, "currency")
  })

  it("reads footnote numbers as codes", () => {
    assert.equal(typeOf(["29", "16", "19", "5", "22"], "Hospital overall rating footnote").type, "nominal")
  })
})

describe("detectColumns: German thousands and decades", () => {
  it("reads German thousands with two or more dots as numbers, not version numbers", () => {
    const t = typeOf(["3.685.265", "1.892.122", "1.512.491"])
    assert.equal(t.type, "quantitative")
    assert.equal(t.facets.decimal, ",")
    const rows = coerceRows({ value: ["3.685.265", "1.892.122"] }, detectColumns({ value: ["3.685.265", "1.892.122"] }))
    assert.equal(rows[0].value, 3685265)
    assert.equal(typeOf(["3.685.265"]).type, "quantitative")
  })
  it("reads German numbers with thousands dots and a decimal comma", () => {
    const t = typeOf(["1.234.567,89", "2.345.678,10", "3.456.789,00"])
    assert.equal(t.type, "quantitative")
    const rows = coerceRows({ value: ["1.234.567,89"] }, detectColumns({ value: ["1.234.567,89"] }))
    assert.equal(rows[0].value, 1234567.89)
  })
  it("keeps real version numbers ordinal", () => {
    assert.equal(typeOf(["1.2.0", "1.10.3", "2.0.1"]).type, "ordinal")
  })
  it("reads English decades as ordered decades, not durations", () => {
    const t = typeOf(["1890s", "1880s", "1900s", "1910s"], "Decade")
    assert.equal(t.type, "ordinal")
    assert.deepEqual(t.facets.order, ["1880s", "1890s", "1900s", "1910s"])
    assert.ok(t.reasons.includes("decades"))
  })
  it("reads German decades (1990er, 1990er Jahre) as ordered decades", () => {
    const t = typeOf(["2000er", "1990er Jahre", "2010er"], "Jahrzehnt")
    assert.equal(t.type, "ordinal")
    assert.deepEqual(t.facets.order, ["1990er Jahre", "2000er", "2010er"])
  })
  it("still reads seconds as durations", () => {
    assert.equal(typeOf(["12 s", "30 s", "45 s"]).type, "duration")
  })
})
