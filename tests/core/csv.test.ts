import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import { parseCsv } from "@/lib/core/csv"

describe("parseCsv", () => {
  it("reads comma CSV with quotes, escapes and line breaks inside quotes", () => {
    const r = parseCsv('name,comment\nAda,"says ""hi"""\nBo,"two\nlines"\n')
    assert.deepEqual(r.header, ["name", "comment"])
    assert.deepEqual(r.records, [
      { name: "Ada", comment: 'says "hi"' },
      { name: "Bo", comment: "two\nlines" },
    ])
    assert.deepEqual(r.issues, [])
  })

  it("detects a semicolon delimiter and hints a decimal comma", () => {
    const r = parseCsv("Monat;Umsatz\nJan;1.234,5\nFeb;980,25")
    assert.equal(r.delimiter, ";")
    assert.equal(r.decimalHint, ",")
    assert.deepEqual(r.records[0], { Monat: "Jan", Umsatz: "1.234,5" })
  })

  it("detects tabs and pipes, strips a BOM and handles CRLF", () => {
    assert.deepEqual(parseCsv("﻿a\tb\r\n1\t2\r\n").records, [{ a: "1", b: "2" }])
    assert.equal(parseCsv("a|b\n1|2").delimiter, "|")
  })

  it("names the line with a wrong number of fields", () => {
    const r = parseCsv("a,b,c\n1,2,3\n4,5\n6,7,8,9")
    const counts = r.issues.filter((i) => i.code === "DATA_W_CSV_FIELD_COUNT")
    assert.deepEqual(counts.map((i) => i.line), [3, 4])
    assert.partialDeepStrictEqual(counts[0].params, { found: 2, expected: 3 })
    assert.deepEqual(r.records[1], { a: "4", b: "5", c: "" })
  })

  it("counts lines inside quoted fields, so later line numbers stay right", () => {
    const r = parseCsv('a,b\n"x\ny",1\nonly-one')
    assert.partialDeepStrictEqual(r.issues[0], { code: "DATA_W_CSV_FIELD_COUNT", line: 4 })
    assert.deepEqual(r.lines, [2, 4])
  })

  it("reports an unclosed quote with the line it starts on", () => {
    const r = parseCsv('a,b\n1,2\n3,"open\n4,5')
    assert.ok(r.issues.some((item) => { try { assert.partialDeepStrictEqual(item, { code: "DATA_E_CSV_UNCLOSED_QUOTE", line: 3 }); return true } catch { return false } }))
  })

  it("renames empty and repeated header cells", () => {
    const r = parseCsv("x,,x\n1,2,3")
    assert.deepEqual(r.header, ["x", "column2", "x_2"])
    assert.equal(r.issues.filter((i) => i.code === "DATA_W_CSV_HEADER_RENAMED").length, 2)
  })

  it("accepts a trailing delimiter without complaint", () => {
    assert.deepEqual(parseCsv("a,b,\n1,2,\n").issues, [])
  })

  it("keeps a stray quote as text and says so", () => {
    const r = parseCsv('size,label\n5"3,a')
    assert.equal(r.records[0].size, '5"3')
    assert.partialDeepStrictEqual(r.issues[0], { code: "DATA_W_CSV_STRAY_QUOTE", line: 2 })
  })

  it("reports empty input instead of throwing", () => {
    assert.equal(parseCsv("").issues[0].code, "DATA_E_CSV_EMPTY")
    assert.equal(parseCsv("\n\n").issues[0].code, "DATA_E_CSV_EMPTY")
  })

  it("caps a flood of issues and counts the rest", () => {
    const body = Array.from({ length: 30 }, () => "1").join("\n")
    const r = parseCsv(`a,b\n${body}`, { maxIssues: 5 })
    const counts = r.issues.filter((i) => i.code === "DATA_W_CSV_FIELD_COUNT")
    assert.equal(counts.length, 5)
    assert.equal(counts[4].params.more, 25)
  })
})

// found on real open-data files (tests/real-csv/)
describe("parseCsv: notes above the table", () => {
  it("skips title and licence lines of a statistics office export and says so", () => {
    const text = "(c) Office 2025;;;\nLicence: dl-de/by-2-0;;;\n;;;\nStatus:;final;;\nregion;party;votes;share\nNorth;A;120;40,0\nSouth;B;180;60,0\n"
    const r = parseCsv(text)
    assert.deepEqual(r.header, ["region", "party", "votes", "share"])
    assert.equal(r.records.length, 2)
    assert.partialDeepStrictEqual(r.issues[0], { code: "DATA_I_CSV_LINES_SKIPPED", line: 5, params: { count: 4, line: 5 } })
  })

  it("skips a block of # comments, empty comment lines included", () => {
    const r = parseCsv("# ----\n# Source: a lab\n#\n# Note, with a comma\n#\nyear,month,average\n1975,1,330.7\n1975,2,331.5\n")
    assert.deepEqual(r.header, ["year", "month", "average"])
    assert.equal(r.records.length, 2)
  })

  it("keeps a lone # as a header cell and a header with one empty name", () => {
    assert.deepEqual(parseCsv("#,name,score\n1,Ada,9\n2,Bo,7\n").header, ["#", "name", "score"])
    assert.equal(parseCsv(",a,b\n1,2,3\n4,5,6\n").header[1], "a")
    assert.ok(!parseCsv("a,b,c\n1,2,3\n").issues.some((issue) => issue.code === "DATA_I_CSV_LINES_SKIPPED"))
  })
})
