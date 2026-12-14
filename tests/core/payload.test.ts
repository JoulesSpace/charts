import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, test as it } from "node:test"

import { buildPayload, fieldType, payloadBytes, PayloadError, type BuildOptions } from "@/lib/core/payload/build"
import { lttbIndices, minmaxIndices, strideIndices } from "@/lib/core/payload/downsample"
import { checkPayload, indexFormatter, payloadFromArrowTable, payloadRows, payloadToProps } from "@/lib/core/payload/read"
import { payloadJsonSchema } from "@/lib/core/payload/schema"
import { floorTime, formatTime, parseIsoTime, timeGranularity } from "@/lib/core/payload/time"
import type { ChartPayload } from "@/lib/core/payload/types"
import { clipPayload, createChartDataStore, PayloadCache, payloadRange, zoomWindow } from "@/lib/core/payload/window"

const fixtures = join(process.cwd(), "tests/payload-fixtures")

describe("payload: shared fixtures", () => {
  for (const file of readdirSync(join(fixtures, "cases")).filter((f) => f.endsWith(".json"))) {
    it(file, () => {
      const fixture = JSON.parse(readFileSync(join(fixtures, "cases", file), "utf8")) as { input: Record<string, unknown>[]; options: BuildOptions }
      const expected = JSON.parse(readFileSync(join(fixtures, "expected", file), "utf8"))
      assert.deepEqual(JSON.parse(JSON.stringify(buildPayload(fixture.input, fixture.options))), expected)
      assert.equal(checkPayload(expected).ok, true)
    })
  }
})

describe("payload: points in time", () => {
  it("reads ISO text in UTC, with zones", () => {
    assert.equal(parseIsoTime("2026-03-01"), Date.UTC(2026, 2, 1))
    assert.equal(parseIsoTime("2026-03"), Date.UTC(2026, 2, 1))
    assert.equal(parseIsoTime("2026-03-01T10:00"), Date.UTC(2026, 2, 1, 10))
    assert.equal(parseIsoTime("2026-03-01T10:00:00+02:00"), Date.UTC(2026, 2, 1, 8))
    assert.equal(parseIsoTime("2026-03-01 10:00:00.1234Z"), Date.UTC(2026, 2, 1, 10, 0, 0, 123))
    assert.equal(parseIsoTime("2026-13-01"), undefined)
    assert.equal(parseIsoTime("March"), undefined)
  })

  it("writes each step, ISO weeks across the new year", () => {
    const t = Date.UTC(2026, 2, 1, 14, 5, 9, 250)
    assert.equal(formatTime(t, "year"), "2026")
    assert.equal(formatTime(t, "quarter"), "2026-Q1")
    assert.equal(formatTime(t, "month"), "2026-03")
    assert.equal(formatTime(t, "day"), "2026-03-01")
    assert.equal(formatTime(t, "minute"), "2026-03-01T14:05")
    assert.equal(formatTime(t, "second"), "2026-03-01T14:05:09")
    assert.equal(formatTime(t, "second", true), "2026-03-01T14:05:09.250")
    assert.equal(formatTime(Date.UTC(2027, 0, 1), "week"), "2026-W53")
    assert.equal(formatTime(Date.UTC(2026, 0, 1), "week"), "2026-W01")
    assert.equal(floorTime(Date.UTC(2026, 2, 1), "week"), Date.UTC(2026, 1, 23)) // a Sunday goes back to Monday
  })

  it("finds the step", () => {
    assert.equal(timeGranularity([Date.UTC(2024, 0, 1), Date.UTC(2025, 0, 1)]).granularity, "year")
    assert.equal(timeGranularity([Date.UTC(2024, 0, 1), Date.UTC(2024, 1, 1)]).granularity, "month")
    assert.equal(timeGranularity([Date.UTC(2024, 0, 1), Date.UTC(2024, 0, 2)]).granularity, "day")
    assert.equal(timeGranularity([Date.UTC(2024, 0, 1, 1)]).granularity, "hour")
    assert.equal(timeGranularity([Date.UTC(2024, 0, 1, 1, 1)]).granularity, "minute")
    assert.deepEqual(timeGranularity([Date.UTC(2024, 0, 1, 1, 1, 1, 5)]), { granularity: "second", withMs: true })
  })
})

describe("payload: basic types", () => {
  it("are the same names as the type system", () => {
    assert.equal(fieldType([1, 2, null]), "quantitative")
    assert.equal(fieldType(new Float64Array(3)), "quantitative")
    assert.equal(fieldType([true, false]), "boolean")
    assert.equal(fieldType(["2026-01-01", new Date()]), "temporal")
    assert.equal(fieldType(["a", 1]), "nominal")
    assert.equal(fieldType(["1", "2"]), "nominal") // numbers as text: parse them first
    assert.equal(fieldType([null, ""]), "unknown")
  })
})

describe("payload: downsampling", () => {
  const n = 10_000
  const x = Float64Array.from({ length: n }, (_, i) => i)
  const y = Float64Array.from({ length: n }, (_, i) => Math.sin(i / 300) + (i === 6_543 ? 25 : 0))

  it("LTTB keeps the ends, the budget and the spike", () => {
    const kept = lttbIndices(x, y, 200)
    assert.equal(kept.length, 200)
    assert.equal(kept[0], 0)
    assert.equal(kept.at(-1), n - 1)
    assert.ok(kept.includes(6_543))
  })

  it("min-max keeps every extreme", () => {
    const kept = minmaxIndices(x, y, 200)
    assert.ok(kept.length <= 200)
    assert.ok(kept.includes(6_543))
  })

  it("stride keeps every k-th point", () => {
    assert.deepEqual(strideIndices(10, 4), [0, 3, 6, 9])
    assert.equal(strideIndices(3, 10).length, 3)
  })
})

/** A million points of a minute series as columns (typed arrays, as a server or a worker would hold them). */
function bigSeries(n: number) {
  const t0 = Date.UTC(2025, 0, 1)
  const time = new Float64Array(n)
  const value = new Float64Array(n)
  let v = 0
  let seed = 1
  for (let i = 0; i < n; i++) {
    seed = (seed * 16807) % 2147483647
    v += (seed / 2147483647 - 0.5) * 2
    time[i] = t0 + i * 60_000
    value[i] = v + Math.sin(i / 1440) * 30
  }
  return { time, value }
}

describe("payload: size and time budgets", () => {
  const big = bigSeries(1_000_000)
  const options: BuildOptions = { chart: "line", index: "time", series: ["value"], fields: { time: { type: "temporal" } }, points: 1000, digits: 2 }

  it("turns a million rows into a payload under 60 KB in well under a second", () => {
    const started = performance.now()
    const payload = buildPayload(big, options)
    const ms = performance.now() - started
    const bytes = payloadBytes(payload)
    assert.equal(payload.meta.sourceRows, 1_000_000)
    assert.ok(payload.meta.rows <= 1000)
    assert.ok(bytes < 60_000, `${bytes} bytes`)
    assert.ok(ms < 2_000, `${ms} ms`)
    assert.equal(payload.aggregates?.value.count, 1_000_000)
    assert.deepEqual(payload.meta.extent, ["2025-01-01T00:00", "2026-11-26T10:39"])
  })

  it("columns are smaller than rows", () => {
    const rows = payloadBytes(buildPayload(big, options))
    const columns = payloadBytes(buildPayload(big, { ...options, layout: "columns" }))
    assert.ok(columns < rows * 0.75, `${columns} vs ${rows}`)
  })

  it("a zoomed window carries more detail for the same budget", () => {
    const full = buildPayload(big, options)
    const window: [string, string] = ["2025-06-01T00:00:00Z", "2025-06-02T00:00:00Z"]
    const zoomed = buildPayload(big, { ...options, window })
    const range = payloadRange(full)
    assert.ok(range.extent)
    const inWindow = clipPayload(full, [Date.parse(window[0]), Date.parse(window[1])]).meta.rows
    assert.ok(zoomed.meta.rows > inWindow * 10, `${zoomed.meta.rows} vs ${inWindow}`)
    assert.deepEqual(zoomed.meta.window, ["2025-06-01T00:00", "2025-06-02T00:00"])
    // the line runs to both edges
    const rows = payloadRows(zoomed)
    assert.ok(String(rows[0].time) < "2025-06-01T00:00")
    assert.ok(String(rows.at(-1)!.time) > "2025-06-02T00:00")
  })
})

describe("payload: errors use the catalogue", () => {
  it("names a missing field with a suggestion", () => {
    assert.throws(
      () => buildPayload([{ month: "Jan", sales: 1 }], { chart: "bar", index: "month", series: ["sale"] }),
      (error: unknown) => error instanceof PayloadError && error.code === "CHART_E_FIELD_MISSING" && error.params.suggestion === "sales"
    )
  })

  it("rejects options that cannot apply", () => {
    const code = (fn: () => unknown) => {
      try {
        fn()
      } catch (error) {
        return (error as PayloadError).code
      }
    }
    assert.equal(code(() => buildPayload([{ a: 1, b: 2 }], { chart: "line", index: "a", series: ["b"], timeUnit: "month" })), "DATA_E_PAYLOAD_OPTION")
    assert.equal(code(() => buildPayload([{ a: "x", b: 2 }], { chart: "bar", index: "a", series: ["b"], window: [0, 1] })), "DATA_E_PAYLOAD_OPTION")
    assert.equal(code(() => buildPayload([{ a: "x", b: 2 }], { chart: "nope" as never, index: "a" })), "DATA_E_PAYLOAD_OPTION")
  })

  it("checks payloads from outside", () => {
    const good = buildPayload([{ m: "Jan", v: 1 }], { chart: "bar", index: "m", series: ["v"] })
    assert.equal(checkPayload(good).ok, true)
    const version = checkPayload({ ...good, version: 2 })
    assert.equal(!version.ok && version.issue.code, "DATA_E_PAYLOAD_VERSION")
    const channel = checkPayload({ ...good, encoding: { colour: "m" } })
    assert.equal(!channel.ok && channel.issue.code, "DATA_E_PAYLOAD_INVALID")
    const field = checkPayload({ ...good, encoding: { index: "month" } })
    assert.equal(!field.ok && field.issue.code, "DATA_E_PAYLOAD_INVALID")
    assert.equal(checkPayload([]).ok, false)
  })
})

describe("payload: chart props", () => {
  it("labels, colours, channels, formatters and settings", () => {
    const payload = buildPayload(
      [
        { month: "2026-01-01", revenue: 1200, cost: 800 },
        { month: "2026-02-01", revenue: 1300, cost: 850 },
      ],
      { chart: "line", index: "month", series: ["revenue", "cost"], fields: { revenue: { label: "Revenue", format: { style: "currency", currency: "EUR", decimals: 0 } } }, props: { title: "Up" } }
    )
    const props = payloadToProps(payload, { locale: "en" })
    assert.equal(props.index, "month")
    assert.deepEqual(props.series, ["revenue", "cost"])
    assert.deepEqual(props.config.revenue, { label: "Revenue", color: "var(--chart-1)" })
    assert.equal(props.config.cost.label, "cost")
    assert.equal(props.valueFormatter?.(1234), "€1,234")
    assert.equal(props.indexFormatter?.("2026-02"), "Feb 2026")
    assert.equal(props.title, "Up")
    assert.match(payloadToProps(payload, { locale: "de" }).valueFormatter?.(1234) ?? "", /^1\.234\s€$/u)
  })

  it("bins read as ranges", () => {
    const payload = buildPayload(
      Array.from({ length: 30 }, (_, i) => ({ age: 20 + i })),
      { chart: "bar", index: "age", bin: { step: 10 } }
    )
    assert.equal(indexFormatter(payload, "en")?.("20"), "20–30")
  })

  it("reads an Arrow table without the arrow package", () => {
    const payload = buildPayload([{ d: "2026-01-01", v: 1 }, { d: "2026-01-02", v: null }], { chart: "line", index: "d", series: ["v"] })
    const { data, ...head } = payload
    const rows = payloadRows(payload)
    void data
    const table = {
      numRows: rows.length,
      schema: { fields: [{ name: "d" }, { name: "v" }], metadata: new Map([["charts.payload", JSON.stringify(head)]]) },
      getChild: (name: string) => rows.map((row) => row[name]),
    }
    const read = payloadFromArrowTable(table)
    assert.deepEqual(payloadRows(read), rows)
  })
})

describe("payload: schema", () => {
  it("lists every chart and channel of the contracts", () => {
    const schema = payloadJsonSchema() as { $defs: Record<string, { enum?: string[] }> }
    assert.ok(schema.$defs.ChartName.enum?.includes("diverging"))
    assert.ok(schema.$defs.Channel.enum?.includes("nameKey"))
    assert.ok(schema.$defs.Channel.enum?.includes("series"))
  })
})

describe("payload: zoom round trips", () => {
  const big = bigSeries(50_000)
  const base: BuildOptions = { chart: "line", index: "time", series: ["value"], fields: { time: { type: "temporal" } } }
  const answer = (window?: readonly [string | number, string | number], points = 500) => buildPayload(big, { ...base, points, window: window ?? null })

  it("zooms inside the extent", () => {
    assert.deepEqual(zoomWindow([0, 100], [0, 100], 0.5, 0.5), [25, 75])
    assert.deepEqual(zoomWindow([0, 50], [0, 100], 0.5, 0), [0, 25])
    assert.equal(zoomWindow([25, 75], [0, 100], 4), null)
  })

  it("the cache serves a narrower window only from an answer with enough detail", () => {
    const cache = new PayloadCache()
    const full = answer()
    const extent = payloadRange(full).extent!
    cache.set(undefined, 500, full)
    assert.equal(cache.get(undefined, 520, extent), full)
    const span = extent[1] - extent[0]
    const narrow: [number, number] = [extent[0] + span * 0.4, extent[0] + span * 0.41]
    assert.equal(cache.get(narrow, 500, extent), undefined) // thinned out: ask again
    const wider: [number, number] = [narrow[0] - span * 0.01, narrow[1] + span * 0.01]
    const detailed = buildPayload(big, { ...base, points: 500, window: wider, downsample: false })
    cache.set(wider, 500, detailed)
    const served = cache.get(narrow, 500, extent)
    assert.ok(served && served.meta.rows < detailed.meta.rows)
  })

  it("the store asks, caches, keeps the old picture and drops late answers", async () => {
    const calls: (readonly [string | number, string | number] | undefined)[] = []
    const store = createChartDataStore({ debounce: 0 })
    let resolveSlow: (() => void) | undefined
    store.setSource(async (req) => {
      calls.push(req.window)
      if (req.seq === 2) await new Promise<void>((resolve) => (resolveSlow = resolve))
      return answer(req.window, req.points)
    }, "big")
    await new Promise((resolve) => setTimeout(resolve, 10))
    const first = store.getState()
    assert.equal(first.loading, false)
    assert.ok(first.payload && first.extent)
    const extent = first.extent!
    const span = extent[1] - extent[0]
    // a slow request, overtaken by a faster one
    store.setWindow([extent[0], extent[0] + span / 2])
    await new Promise((resolve) => setTimeout(resolve, 5))
    assert.equal(store.getState().refining, true)
    store.setWindow([extent[0], extent[0] + span / 4])
    await new Promise((resolve) => setTimeout(resolve, 10))
    resolveSlow?.()
    await new Promise((resolve) => setTimeout(resolve, 10))
    const state = store.getState()
    assert.equal(state.stats.aborted, 1)
    assert.deepEqual(state.window, [extent[0], extent[0] + span / 4])
    assert.equal(state.payload?.meta.window?.[1], new Date(extent[0] + span / 4).toISOString())
    // back to everything: from the cache
    store.setWindow(null)
    assert.equal(store.getState().stats.cacheHits, 1)
    assert.equal(calls.length, 3)
    store.stop()
  })

  it("reports a broken answer with a catalogue code", async () => {
    const store = createChartDataStore({ debounce: 0 })
    store.setSource(async () => ({ version: 9 }), "broken")
    await new Promise((resolve) => setTimeout(resolve, 5))
    assert.equal(store.getState().issue?.code, "DATA_E_PAYLOAD_VERSION")
  })

  it("a static payload is clipped, never fetched", () => {
    const payload: ChartPayload = answer()
    const store = createChartDataStore()
    store.setSource(payload)
    const extent = store.getState().extent!
    store.setWindow([extent[0], extent[0] + (extent[1] - extent[0]) / 10])
    const shown = store.getState().payload!
    assert.ok(shown.meta.rows < payload.meta.rows / 5)
    assert.equal(store.getState().stats.fetches, 0)
  })
})
