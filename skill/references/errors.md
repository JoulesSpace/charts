# Error codes

Generated from the error catalogue (`lib/core/catalogue.ts`). Codes start with `CHART_` (chart props and data)
or `DATA_` (CSV, schemas, auto-select); the letter after it is the severity. E: the chart cannot be drawn as asked; it shows a message instead. W: drawn, but probably not as meant. I: for your information.

## How to read and fix one

A chart logs one line per problem: `CODE: developer message Fix: hint docs-link`. Find the code below, apply the fix
to the props or the data, reload. Placeholders in braces (`{prop}`, `{field}`) are filled with the real names.
When a message ends in "Did you mean ...?", the suggestion is the closest valid name.

Replace the text people see, per chart or for the whole app, without hiding the problem:

```tsx
<BarChart messages={{ CHART_E_FIELD_MISSING: { user: "Data is still being prepared." } }} ... />
```

In code: `validateChart(contract, props)` returns the issues, `issueText(issue)` formats one line, and
`node scripts/chart.mjs validate spec.json` checks a `{ chart, props }` spec from the command line.

## CHART_E_DATA_NOT_ARRAY

error, data, all charts.

- Developer: `data` of the {chart} chart must be an array of rows, but it is {found}.
- User sees: This chart could not read its data.
- Fix: Pass one object per row: `data={[{ month: "Jan", sales: 12 }]}`. For CSV text, parse it first with `parseCsv` and `coerceRows`.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-e-data-not-array

## CHART_I_NO_ROWS

info, data, all charts.

- Developer: The {chart} chart got an empty `data` array, so it shows its empty state.
- User sees: No data to show
- Fix: Nothing to fix if there is no data yet. While data loads, set `loading` to show a placeholder instead; change the text with `emptyMessage`.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-i-no-rows

## CHART_E_PROP_MISSING

error, props, all charts.

- Developer: The {chart} chart needs `{prop}`: the field with {accepts}.
- User sees: This chart is not set up completely yet.
- Fix: Set `{prop}` to the name of a field in your rows.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-e-prop-missing

## CHART_E_FIELD_MISSING

error, props, all charts.

- Developer: `{prop}` of the {chart} chart is "{field}", but no row has a field "{field}". Fields in the data: {fields}.
- User sees: This chart cannot find the data it needs.
- Fix: Use one of the fields in your data, or rename the field in your rows.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-e-field-missing

## CHART_E_CHANNEL_TYPE

error, data, all charts.

- Developer: `{prop}` of the {chart} chart takes {accepts}, but the field "{field}" holds {found} (for example "{example}").
- User sees: Some values in this chart are not numbers, so it cannot be drawn.
- Fix: Pick a field with numbers for `{prop}`. Run `detectColumns(data)` to see the type of every field, or `suggestCharts` for a chart that fits.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-e-channel-type

## CHART_E_NUMBERS_AS_TEXT

error, data, all charts.

- Developer: The field "{field}" (`{prop}` of the {chart} chart) holds numbers written as text, such as "{example}". Charts need real numbers.
- User sees: The numbers in this chart are stored as text, so it cannot be drawn.
- Fix: Convert the values before passing them: `coerceRows(data, detectColumns(data))` reads "1.234,5", "€ 12" and "12 %" correctly; `Number()` alone fails on German separators.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-e-numbers-as-text

## CHART_W_MIXED_VALUES

warning, data, all charts.

- Developer: {count} values of "{field}" (`{prop}` of the {chart} chart) are not numbers, such as "{example}"; they are left out as gaps.
- User sees: Some values could not be shown.
- Fix: Use `null` for missing values; convert numbers written as text with `coerceRows`.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-mixed-values

## CHART_E_NO_SERIES

error, props, area, bar, line, radar, composed, slope, dumbbell, pyramid, diverging.

- Developer: The {chart} chart has no series: `series` is empty and `config` has no keys.
- User sees: This chart has nothing to draw yet.
- Fix: Add one entry per value field to `config` (`{ sales: { label: "Sales", color: "var(--chart-1)" } }`), or list the fields in `series`.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-e-no-series

## CHART_W_CONFIG_MISSING

warning, props, area, bar, line, radar, composed, slope, dumbbell, pyramid, diverging.

- Developer: The series "{field}" of the {chart} chart has no entry in `config`, so it has no label and no color.
- User sees: Some series have no name or color.
- Fix: Add `{field}: { label: "...", color: "var(--chart-2)" }` to `config`.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-config-missing

## CHART_W_TOO_MANY_SERIES

warning, props, area, bar, line, radar, composed, slope, dumbbell, pyramid, diverging.

- Developer: The {chart} chart draws {count} series; it reads well up to {max}.
- User sees: This chart shows many series and may be hard to read.
- Fix: Show the most important series and group the rest, or split them into several small charts.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-too-many-series

## CHART_E_TOO_FEW_SERIES

error, props, slope, dumbbell, pyramid.

- Developer: The {chart} chart needs {min} series (such as a start and an end), but it got {count}.
- User sees: This chart needs one more column of values.
- Fix: Name {min} number fields in `series`, or give `config` one key per field; for a single series use a bar chart.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-e-too-few-series

## CHART_W_TOO_MANY_ICONS

warning, data, pictogram.

- Developer: The {chart} chart draws {count} icons at one icon per {unit}; it reads well up to {max}.
- User sees: This chart has too many symbols to count.
- Fix: Raise `unit`, so one icon stands for more, and say so in the subtitle ("1 icon = 1 million people").
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-too-many-icons

## CHART_W_TOO_MANY_CATEGORIES

warning, data, bar, pie, radar, radial, scatter, pictogram, slope, dumbbell, pyramid, diverging.

- Developer: "{field}" (`{prop}` of the {chart} chart) has {count} different values; the chart reads well up to {max}.
- User sees: This chart has many parts and may be hard to read.
- Fix: Keep the {max} largest and group the rest as "Other", or use a {instead} chart.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-too-many-categories

## CHART_W_TOO_FEW_CATEGORIES

warning, data, pie, radar.

- Developer: "{field}" (`{prop}` of the {chart} chart) has only {count} different values; the chart needs at least {min}.
- User sees: This chart needs more parts to be useful.
- Fix: Add categories, or use a {instead} chart.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-too-few-categories

## CHART_W_NEGATIVE_SHARE

warning, data, pie, radial, scatter, pictogram.

- Developer: "{field}" (`{prop}` of the {chart} chart) has {count} values below zero, such as {example}. They are left out: a part of a whole, a ring, a point size or a count of icons cannot be negative.
- User sees: Values below zero are left out of this chart.
- Fix: Use a bar chart, which has a zero line for negative values; for point sizes, use the absolute value or another field.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-negative-share

## CHART_W_ABOVE_MAX

warning, data, radial.

- Developer: {count} values of "{field}" are above `max` ({max}), such as {example}; their rings are cut at full.
- User sees: Some rings are fuller than full.
- Fix: Raise `max` to the value of a full ring, or check the values.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-above-max

## CHART_W_UNSORTED_TIME

warning, data, line, area.

- Developer: "{field}" (`index` of the {chart} chart) holds points in time out of order: row {row} ("{value}") comes after "{previous}". The line is drawn in row order and zigzags.
- User sees: The points in time are out of order.
- Fix: Sort the rows by time before passing them.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-unsorted-time

## CHART_W_DUPLICATE_INDEX

warning, data, area, bar, line, radar, composed, pie, radial, pictogram, slope, dumbbell, pyramid, diverging.

- Developer: "{value}" occurs {count} times in "{field}" (`{prop}` of the {chart} chart); each one gets its own mark with the same label.
- User sees: Some labels appear more than once.
- Fix: Sum or average the rows per value first, or use another field.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-duplicate-index

## CHART_W_SERIES_EMPTY

warning, data, all charts.

- Developer: The field "{field}" (`{prop}` of the {chart} chart) has no numbers in any row, so nothing is drawn for it.
- User sees: One series has no values.
- Fix: Check the field name and the values, or remove the series.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-series-empty

## CHART_E_SETTING_VALUE

error, props, all charts.

- Developer: `{prop}` of the {chart} chart is "{value}"; allowed: {allowed}.
- User sees: This chart is set up with an option it does not know.
- Fix: Use one of the allowed values.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-e-setting-value

## CHART_W_ERROR_VALUE

warning, data, bar, line, scatter.

- Developer: {count} values of "{field}" (`{prop}` of the {chart} chart) are neither a number nor a [below, above] pair, such as {example}.
- User sees: Some error bars could not be drawn.
- Fix: Write the error as a number (plus and minus the same) or as `[below, above]`.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#chart-w-error-value

## DATA_E_CSV_EMPTY

error, csv, outside a chart (CSV, schema, auto-select).

- Developer: The CSV text has no header line and no rows.
- User sees: The table is empty.
- Fix: Paste a table with a header line, such as `month,sales`.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-csv-empty

## DATA_E_CSV_UNCLOSED_QUOTE

error, csv, outside a chart (CSV, schema, auto-select).

- Developer: A quoted field starts in line {line} and is never closed; everything after it was read as one field.
- User sees: The table could not be read completely: a quotation mark in line {line} is never closed.
- Fix: Close the quote in line {line}, or write a quote inside a field as two quotes ("").
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-csv-unclosed-quote

## DATA_W_CSV_FIELD_COUNT

warning, csv, outside a chart (CSV, schema, auto-select).

- Developer: Line {line} has {found} fields, the header has {expected}; missing cells are empty, extra cells are dropped.
- User sees: Line {line} of the table has {found} values instead of {expected}.
- Fix: Check the delimiter in line {line}: a comma inside a value needs quotes ("1,5").
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-w-csv-field-count

## DATA_W_CSV_HEADER_RENAMED

warning, csv, outside a chart (CSV, schema, auto-select).

- Developer: Header cell {column} ("{name}") is empty or repeated; renamed to "{renamed}" so every field has a unique key.
- User sees: Column {column} had an empty or repeated name and is now called "{renamed}".
- Fix: Give every column its own name in the header line.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-w-csv-header-renamed

## DATA_I_CSV_LINES_SKIPPED

info, csv, outside a chart (CSV, schema, auto-select).

- Developer: Lines 1 to {count} hold titles, notes or comments above the table; the header was read from line {line}.
- User sees: The first {count} lines are notes above the table and were left out.
- Fix: Nothing to do if line {line} is the header. If not, remove the lines above the header from the file.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-i-csv-lines-skipped

## DATA_W_CSV_STRAY_QUOTE

warning, csv, outside a chart (CSV, schema, auto-select).

- Developer: A quote inside an unquoted field in line {line} was kept as text.
- User sees: Line {line} of the table has a stray quotation mark.
- Fix: Put the whole field in quotes and double the inner quote: "5"" screen".
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-w-csv-stray-quote

## DATA_E_SCHEMA_SYNTAX

error, schema, outside a chart (CSV, schema, auto-select).

- Developer: The schema "{input}" could not be read.
- User sees: The column types could not be read.
- Fix: Write it as `{ revenue: "currency:EUR", month: "temporal:month" }`.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-schema-syntax

## DATA_E_SCHEMA_COLUMN

error, schema, outside a chart (CSV, schema, auto-select).

- Developer: The schema names the column "{column}", which is not in the data. Columns: {columns}.
- User sees: A column type was set for a column that does not exist.
- Fix: Use the column name exactly as in the header line.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-schema-column

## DATA_E_SCHEMA_TYPE

error, schema, outside a chart (CSV, schema, auto-select).

- Developer: "{input}" (for "{column}") is not a type. Allowed: {allowed}.
- User sees: A column type is not known.
- Fix: Use one of the data types listed in the docs, such as `quantitative`, `temporal` or `nominal`.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-schema-type

## DATA_E_SCHEMA_FACET

error, schema, outside a chart (CSV, schema, auto-select).

- Developer: "{input}" does not fit {type} (for "{column}"). Allowed: {allowed}.
- User sees: A column type has a detail that does not fit.
- Fix: Write `type:detail`, such as `temporal:month`, `currency:EUR`, `percent:0-100`.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-schema-facet

## DATA_E_NO_CHART_FITS

error, auto, outside a chart (CSV, schema, auto-select).

- Developer: No contract matches the detected columns ({columns}).
- User sees: No chart fits this data yet: it needs at least one column with numbers.
- Fix: Add a column with numbers, or override a column type with the `schema` option if one was misread.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-no-chart-fits

## DATA_E_TOO_FEW_ROWS

error, auto, outside a chart (CSV, schema, auto-select).

- Developer: The data has numbers but only {rows} row; every chart compares at least {min} rows or categories ({columns}).
- User sees: One row is not enough for a chart: it needs at least {min} rows to compare.
- Fix: Add more rows, or show a single value as a number (a stat tile) instead of a chart.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-too-few-rows

## DATA_E_UNKNOWN_CHART

error, auto, outside a chart (CSV, schema, auto-select).

- Developer: There is no chart "{chart}". Charts: {allowed}.
- User sees: The chosen chart type is not known.
- Fix: Use one of the chart names.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-unknown-chart

## DATA_W_CHART_UNFIT

warning, auto, outside a chart (CSV, schema, auto-select).

- Developer: The {chart} chart was asked for, but no field fits all of its required channels; showing the closest setup. Best fit: {best}.
- User sees: The chosen chart does not fit this data well.
- Fix: Let the auto-select choose, or set the fields yourself.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-w-chart-unfit

## DATA_E_PAYLOAD_INVALID

error, data, outside a chart (CSV, schema, auto-select).

- Developer: The chart payload is not valid: {problem}.
- User sees: This chart got data it cannot read.
- Fix: Build the payload with `buildPayload` (TypeScript) or `charts.build_payload` (Python), or check it against `/schema/payload.v1.schema.json`.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-payload-invalid

## DATA_E_PAYLOAD_VERSION

error, data, outside a chart (CSV, schema, auto-select).

- Developer: The chart payload has version {found}; this library reads version {supported}.
- User sees: This chart got data in a format it does not know.
- Fix: Update the library on the side that is older, so server and browser speak the same payload version.
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-payload-version

## DATA_E_PAYLOAD_FETCH

error, data, outside a chart (CSV, schema, auto-select).

- Developer: Loading the chart payload failed ({status}) for {url}.
- User sees: The data for this chart could not be loaded.
- Fix: Check that the endpoint answers with the payload as JSON, and that the browser may reach it (CORS, credentials).
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-payload-fetch

## DATA_E_PAYLOAD_OPTION

error, data, outside a chart (CSV, schema, auto-select).

- Developer: The payload builder cannot use `{option}`: {problem}.
- User sees: This chart is not set up completely yet.
- Fix: Change the option as the message says; every option is listed on the docs page "Backend data".
- Docs: https://joulesspace.github.io/charts/docs/data/errors#data-e-payload-option
