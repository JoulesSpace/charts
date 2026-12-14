# charts (Python)

Build chart payloads on a server for the [charts](https://joulesspace.github.io/charts/) React library: a few
thousand prepared points instead of millions of raw rows. The payload is the same versioned format the TypeScript
builder writes, described by a JSON Schema (`src/charts/schema/payload.v1.schema.json`); the models in
`src/charts/_models.py` are generated from it.

Not published yet; the package name is a placeholder. Install from a checkout:

```sh
pip install -e "python[pandas,duckdb]"      # extras: pandas, polars, duckdb, arrow, schema
```

```python
import charts

# rows, columns, a pandas or Polars DataFrame, or a DuckDB relation
payload = charts.build_payload(df, "line", index="time", series=["value"], points=1000)
charts.to_json(payload)  # JSON for useChartData in the browser
charts.to_arrow(payload)  # Arrow IPC, with pyarrow
```

Large frames and relations are reduced inside their engine first (partial aggregates per group, or the first,
last, lowest and highest point of every bucket for long series), so ten million rows in DuckDB become a payload of
a few kilobytes without leaving the database.

Options: `index`, `series`, `name_key`, `value_key`, `x`, `y`, `size`, `group`, `errors`, `group_by`,
`max_series`, `aggregate` (sum, mean, median, min, max, count, first, last), `time_unit`, `bin`, `top_n`, `sort`,
`window`, `points`, `downsample` (lttb, minmax, mean, stride), `layout` (rows, columns), `fields`, `aggregates`,
`digits`, `props`, `others_label`. Problems raise `charts.PayloadError` with a code of the library's error
catalogue.

`examples/fastapi_app.py` shows an endpoint with zoom round trips (not part of the package).

Tests: `pytest` (includes a ten-million-row DuckDB run), lint: `ruff check`.

MIT licence.
