# Detection and ranking in code, and the local CLI

## In the project

```ts
import { coerceRows, detectColumns } from "@/lib/core/detect"
import { suggestCharts } from "@/lib/core/rank"

const detection = detectColumns(csvText)          // types per column, with reasons
const { suggestions, rejected, issues } = suggestCharts(detection, { intent: "trend" })
const best = suggestions[0]                        // { chart, props, fields, reasons, summary, score }
const rows = coerceRows(csvText, detection)        // numbers and dates as values
```

Then render `best.chart` with `data={rows}`, a `config` entry per field in `best.fields`, and `{...best.props}`.
`rejected` lists the charts ruled out, each with the contract rule that ruled it out.

Options of `suggestCharts`: `intent` (`trend`, `compare`, `ranking`, `share`, `relationship`, `distribution`, `profile`, `progress`), `chart` (put one chart first),
`props` (replace picked props), `exclude`, `limit` (default 3), `locale`.

The ranking is rule-based and deterministic: a point in time with numbers gets a line (bars for a few periods,
bars plus a line on a second axis for two units); categories with numbers get bars, lying when the names are
long; two to six parts of a whole get a pie; two numbers get a scatter.

## Local CLI (no network, no key)

In a checkout of the library (Node 22.18 or newer):

```bash
node scripts/chart.mjs detect data.csv              # the type of every column, with reasons
node scripts/chart.mjs suggest data.csv             # the ranking with props and reasons
node scripts/chart.mjs suggest data.csv --intent share --schema "code: nominal"
node scripts/chart.mjs validate spec.json           # check { chart, props } against the contract
node scripts/chart.mjs validate spec.json --data data.csv
node scripts/chart.mjs errors CHART_E_FIELD_MISSING # explain an error code
```

Add `--json` for machine-readable output and `--locale de` for German. `validate` exits with 1 when a chart
cannot be drawn.
