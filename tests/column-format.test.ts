// The data editor under an example: years, ids and codes show as written ("1958"), amounts keep the grouping of the
// language ("3.685.265").
import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { numberFormatFor, numberFormats, plainDigits } from "@/lib/column-format"

describe("numbers in the data editor", () => {
  test("years, ids and codes are written without grouping, amounts keep it", () => {
    const rows = Array.from({ length: 30 }, (_, index) => ({
      year: 1958 + index,
      id: 100000 + index * 7,
      people: 3685265 + index * 1234,
    }))
    const formats = numberFormats(rows)
    assert.equal(formats.year, plainDigits)
    assert.equal(formats.id, plainDigits)
    assert.equal(formats.people, undefined)
    assert.equal(new Intl.NumberFormat("de-DE", formats.year).format(1958), "1958")
    assert.equal(new Intl.NumberFormat("de-DE", formats.people).format(3685265), "3.685.265")
    assert.equal(numberFormatFor("quantitative"), undefined)
    assert.deepEqual(numberFormats([]), {})
  })

  test("the year column of the map example shows 1958, not 1.958", () => {
    const rows = Array.from({ length: 68 }, (_, index) => ({ year: 1958 + index, DE: index + 1 }))
    assert.equal(new Intl.NumberFormat("de-DE", numberFormats(rows).year).format(1958), "1958")
  })
})
