// The data editor under an example: years, ids and codes show as written ("1958"), amounts keep the grouping of the
// language ("3.685.265").
import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { formatCellValue, numberFormatFor, numberFormats, plainDigits } from "@/lib/column-format"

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

  test("the chart card's data view: a year column stays 1958 in German, amounts are grouped", () => {
    const rows = [
      { year: 1958, members: 6, people: 167000000 },
      { year: 1973, members: 9, people: 255000000 },
      { year: 1981, members: 10, people: 273000000 },
      { year: 1986, members: 12, people: 322000000 },
      { year: 1995, members: 15, people: 372000000 },
    ]
    const formats = numberFormats(rows)
    assert.equal(formatCellValue(1958, formats.year, "de-DE"), "1958")
    assert.equal(formatCellValue(167000000, formats.people, "de-DE"), "167.000.000")
    assert.equal(formatCellValue(null, formats.year, "de-DE"), "-")
    assert.equal(formatCellValue(Number.NaN, undefined, "de-DE"), "-")
    assert.equal(formatCellValue([1.5, 2], undefined, "de-DE"), "1,5 / 2")
    assert.equal(formatCellValue("Jan", undefined, "de-DE"), "Jan")
  })
})
