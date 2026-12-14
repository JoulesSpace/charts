import assert from "node:assert/strict"
import { describe, test as it } from "node:test"

import { CATALOGUE, checkCode, ERROR_CODES, errorsFor, formatIssue, issueText, type ErrorCode } from "@/lib/core/catalogue"
import { CHART_NAMES } from "@/lib/core/define"

describe("error catalogue", () => {
  it("has a severity letter in every code that matches the severity", () => {
    for (const code of ERROR_CODES) {
      const letter = code.split("_")[1]
      assert.deepEqual({ code, letter }, { code, letter: { error: "E", warning: "W", info: "I" }[CATALOGUE[code].severity] })
    }
  })

  it("has every text in English and German, and uses only declared placeholders", () => {
    for (const code of ERROR_CODES) {
      const entry = CATALOGUE[code]
      for (const kind of ["user", "dev", "fix"] as const) {
        for (const locale of ["en", "de"] as const) {
          const text = entry[kind][locale]
          assert.ok(text.length > 5, `${code}.${kind}.${locale}`)
          for (const [, name] of text.matchAll(/\{(\w+)\}/g)) {
            assert.ok((entry.params as readonly string[]).includes(name), `${code}.${kind}.${locale} uses {${name}}`)
          }
        }
      }
      assert.notDeepEqual(entry.user.en, entry.user.de)
    }
  })

  it("keeps jargon out of user messages", () => {
    for (const code of ERROR_CODES) {
      for (const locale of ["en", "de"] as const) {
        assert.doesNotMatch(CATALOGUE[code].user[locale], /`|\bprop\b|config|array|undefined/)
      }
    }
  })

  it("filters codes per chart", () => {
    assert.ok(errorsFor("pie").includes("CHART_W_NEGATIVE_SHARE"))
    assert.ok(!errorsFor("line").includes("CHART_W_NEGATIVE_SHARE"))
    assert.ok(errorsFor("line").includes("CHART_E_FIELD_MISSING"))
    for (const chart of CHART_NAMES) assert.equal(errorsFor(chart).every((code) => code.startsWith("CHART_")), true)
  })

  it("formats messages with params, did-you-mean and the docs link", () => {
    const f = formatIssue({ code: "CHART_E_FIELD_MISSING", severity: "error", params: { chart: "line", prop: "index", field: "montth", fields: "month, sales", suggestion: "month" } })
    assert.equal(f.dev, '`index` of the line chart is "montth", but no row has a field "montth". Fields in the data: month, sales. Did you mean "month"?')
    assert.equal(f.docs, "https://joulesspace.github.io/charts/docs/data/errors#chart-e-field-missing")
  })

  it("applies overrides by code, as one string or per language", () => {
    const item = { code: "CHART_I_NO_ROWS" as ErrorCode, severity: "info" as const, params: { chart: "bar" } }
    assert.equal(formatIssue(item, { overrides: { CHART_I_NO_ROWS: { user: "Nothing sold yet" } } }).user, "Nothing sold yet")
    assert.equal(formatIssue(item, { locale: "de", overrides: { CHART_I_NO_ROWS: { user: { en: "Nothing yet" } } } }).user, "Keine Daten zum Anzeigen")
  })

  it("writes one line for the console in German too", () => {
    assert.match(issueText({ code: "CHART_E_NO_SERIES", severity: "error", params: { chart: "bar" } }, { locale: "de" }), /^CHART_E_NO_SERIES: .* Lösung: /)
  })

  it("suggests the closest code for a typo", () => {
    assert.deepEqual(checkCode("CHART_E_FIELD_MISING"), { ok: false, suggestion: "CHART_E_FIELD_MISSING" })
  })
})
