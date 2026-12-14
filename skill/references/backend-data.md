# Backend data: chart payloads built on a server

A chart should not get a million rows. Build a **chart payload** where the data lives (an API route, a worker, a
notebook, a nightly job) and send the browser a few thousand prepared points. The payload (version 1) names the
chart, says which field feeds which channel (`encoding`: the chart's own props), carries the data as rows or
columns, describes every field (type, label, unit, number format, time step) and lists what was done
(`meta.transforms`). `aggregates` hold count, sum, min, max and mean of every measure over all source rows, so
totals stay honest after downsampling. JSON Schema: https://joulesspace.github.io/charts/schema/payload.v1.schema.json.

## TypeScript (registry item `chart-data`)

```ts
import { buildPayload } from "@/lib/core/payload/build"

const payload = buildPayload(rowsOrColumns, {
  chart: "line", index: "time", series: ["value"],
  points: 1000,                 // most rows a long series keeps
  window: [from, to],           // the visible part, from the request (zoom)
  digits: 2,
})
```

Options: `chart`, channels (`index`/`series`, `nameKey`/`valueKey`, `x`/`y`/`size`/`group`, `errors`),
`groupBy` + `maxSeries` (a long table: one series per category, the rest as "Others"), `aggregate`
(`sum`, `mean`, `median`, `min`, `max`, `count`, `first`, `last`), `timeUnit` (year to second, weeks start on Monday), `bin` (`{ step }` or
`{ maxBins }`, counts per bin, empty bins kept), `topN` (`{ n, others, by }`), `sort`
(`index`, `value-desc`, `value-asc`), `window`, `points`, `downsample` (`lttb`, `minmax`, `mean`, `stride`,
`{ method: "mean", envelope: true }` adds the range as an error band), `layout` (`rows`, `columns`), `fields` (type,
label, unit, format, color per field), `digits`, `props` (title, source, ... travel with the data).

Use `timeUnit` plus `aggregate` for bars over time, `bin` for a distribution (histogram as bars), `topN` for
many categories, `downsample` (default LTTB on line, area and composed charts) for long series. Problems throw
`PayloadError` with a catalogue code (`DATA_E_PAYLOAD_OPTION`, `CHART_E_FIELD_MISSING`).

## Python (folder `python/` of the repository)

```python
import charts
payload = charts.build_payload(df_or_duckdb_relation, "line", index="time", series=["value"], points=1000)
charts.to_json(payload)    # or charts.to_arrow(payload) with pyarrow
```

Same options in snake_case (`group_by`, `time_unit`, `top_n`, ...). pandas, Polars and DuckDB: large tables are
reduced inside the engine (partial aggregates per group; first, last, lowest and highest point per bucket for long
series), small ones give exactly the TypeScript payload.

## In the browser

```tsx
import { useChartData } from "@/components/charts/use-chart-data"

const chart = useChartData("/api/sensor", { width: 800 })   // or a function (request, signal) => payload, or a payload
<LineChart index="time" {...chart.props} />                   // data, config, channels, formatters, loading, issue
```

The hook shows the skeleton while loading and the catalogue message on failure (`DATA_E_PAYLOAD_FETCH`,
`DATA_E_PAYLOAD_INVALID`, `DATA_E_PAYLOAD_VERSION`). Zoom and pan with `chart.zoom(0.5)`, `chart.pan(0.25)`,
`chart.setWindow([from, to])`, `chart.reset()`: it asks for the window as `?from=&to=&points=` (points in time as ISO
text), caches answers, serves a narrower window from a detailed answer and keeps the old picture while loading.
Write the endpoint to read those three query parameters and pass them to the builder as `window` and `points`.
