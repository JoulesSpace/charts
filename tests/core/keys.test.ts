import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import { isSafeKey, safeFields, safeKey } from "@/lib/core/keys"

describe("safe field keys", () => {
  it("keeps safe names and renames the rest to CSS-variable-safe keys", () => {
    assert.equal(safeKey("revenue"), "revenue")
    assert.equal(safeKey("Einwohner in Tsd."), "einwohner_in_tsd")
    assert.equal(safeKey("Größe (cm)"), "grosse_cm")
    assert.equal(safeKey("2024"), "field_2024")
    assert.equal(safeKey("€"), "field_")
    for (const name of ["Einwohner in Tsd.", "Größe (cm)", "2024", "a;b}c"]) assert.ok(isSafeKey(safeKey(name)), name)
  })

  it("keeps keys unique", () => {
    const taken = new Set<string>()
    assert.equal(safeKey("a b", taken), "a_b")
    assert.equal(safeKey("a.b", taken), "a_b_2")
  })

  it("renames rows and field props and keeps the names as labels", () => {
    const rows = [{ Monat: "Jan", "Umsatz €": 12, "Kosten (netto)": 4, a_b: 1, "a b": 2 }]
    const { rows: out, props, labels } = safeFields(rows, { index: "Monat", series: ["Umsatz €", { key: "Kosten (netto)" }], valueFormatter: "x" })
    assert.deepEqual(Object.keys(out[0]), ["Monat", "umsatz", "kosten_netto", "a_b", "a_b_2"])
    assert.equal(props.index, "Monat")
    assert.deepEqual(props.series, ["umsatz", { key: "kosten_netto" }])
    assert.equal(props.valueFormatter, "x")
    assert.equal(labels.umsatz, "Umsatz €")
    assert.equal(labels.a_b_2, "a b")
  })
})
