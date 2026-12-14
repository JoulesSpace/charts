---
name: charts
description: "Pick, build and fix charts with the charts library from https://joulesspace.github.io/charts (React, shadcn/ui registry, Recharts): which chart fits which data and why, data types and how they are detected, honest defaults, style presets, the props of every chart, and every error code with its fix. Use when the user asks to chart, plot, graph or visualize data, add a chart or dashboard to a React or Next.js app, pick a chart for a CSV, JSON or table, asks \"which chart should I use\", installs charts from the registry, or sees an error code such as CHART_E_... or DATA_W_... in the console."
---

# Charts: which chart when, and how to build it

Generated from the chart contracts of https://joulesspace.github.io/charts (spec 0.1.0); do not edit by hand. The charts are React
components copied into the project with the shadcn CLI. Every chart checks its props against a contract and reports
problems with a stable code (`CHART_E_FIELD_MISSING`, `DATA_W_CSV_FIELD_COUNT`) that says how to fix them.

## Workflow

1. **Look at the data first.** Name the type of every column: `quantitative`, `currency`, `percent`, `duration`, `temporal`, `ordinal`, `nominal`, `boolean`, `geo`, `id`, `text`.
   In the project, `detectColumns(rowsOrCsvText)` from `@/lib/core/detect` (registry items `chart-core` or
   `auto-chart`) does it and says why; outside it,
   `node scripts/chart.mjs suggest data.csv` in a checkout of the library. See [data types](references/data-types.md).
2. **Ask what the chart should show** (trend, comparison, ranking, parts of a whole, relationship, distribution,
   profile, progress) and pick with the rules below. When unsure, rank with `suggestCharts(detection)`: it returns
   the props and the reasons. Full rules: [which chart when](references/which-chart.md).
3. **Install** the chart from the registry: `npx shadcn@latest add https://joulesspace.github.io/charts/r/<chart>-chart.json`. See [install](references/install.md).
4. **Write the call** with the minimal code of [components](references/components.md): `data` (one object per row),
   `config` (label and color per series), and the channel props (`index`, `series`, `nameKey`, `valueKey`, `x`, `y`).
5. **Say what it shows**: `title` is the takeaway as a sentence ("Visitors doubled since March"), not the
   column names; `source` names where the data comes from. Mark what a reader would ask about with
   `annotations` (an event, a target, a period), keep the series of the story in colour with `highlight`, and add
   `showExplanation` for a generated "How to read this" line. See [annotations and explanations](#annotations-and-explanations).
6. **Pick a preset** for where the chart lives instead of tuning settings: `research`, `business`, `marketing`, `editorial`, `dashboard`; `tone` `serious`, `neutral`, `playful`.
   See [presets](references/presets.md).
7. **Large data or a backend?** Do not send millions of rows to the browser: build a chart payload (aggregated,
   binned, top N, downsampled) on the server with `buildPayload` (TypeScript) or `charts.build_payload` (Python:
   pandas, Polars, DuckDB) and load it with `useChartData(url)`. See [backend data](references/backend-data.md).
8. **Read the console.** A chart that cannot draw shows a short message to the user and logs the code, the
   developer message, the fix and a docs link. Look the code up in [errors](references/errors.md), fix the props
   or the data, never silence it.

## Which chart when

| The chart should show | intent | Made for it | Also works |
| --- | --- | --- | --- |
| trend over time | `trend` | `area`, `line`, `composed` | `bar`, `slope` |
| comparison | `compare` | `bar`, `pictogram`, `slope`, `dumbbell`, `diverging` | `line`, `radar`, `composed`, `pyramid` |
| ranking | `ranking` | - | `bar`, `pictogram`, `slope`, `dumbbell`, `diverging` |
| parts of a whole | `share` | `pie` | `area`, `bar`, `radial`, `pictogram`, `diverging` |
| relationship | `relationship` | `scatter` | - |
| distribution | `distribution` | `pyramid` | `scatter` |
| profile | `profile` | `radar` | - |
| progress towards a goal | `progress` | `radial` | - |

- **`area` Area chart** (`AreaChart`): Volume over time, where the amount matters as much as the trend: visitors, sales, energy. Not for: Precise comparison of several series: stacked areas hide how each one changes -> `line`; Values below zero: a filled area from zero misleads -> `line`; More than about six series -> `line`; Categories without an order -> `bar`.
- **`bar` Bar chart** (`BarChart`): Comparing totals or counts between categories: the eye compares lengths best. Not for: Long continuous time series with many points -> `line`; The relationship between two measures -> `scatter`.
- **`line` Line chart** (`LineChart`): How a value develops over time: days, months, years. Not for: Categories without an order (products, teams): a line between them suggests a trend that is not there -> `bar`; Parts of a whole -> `pie`; A single number -> `radial`.
- **`pie` Pie chart** (`PieChart`): Parts of one whole with two to six parts that add up to 100 %. Not for: Comparing parts of similar size: angles are hard to tell apart -> `bar`; More than six parts -> `bar`; Change over time -> `area`; Values below zero, or values that do not add up to a whole (averages, rates) -> `bar`.
- **`radar` Radar chart** (`RadarChart`): Profiles over four to ten measures on the same scale: skills, ratings, product features. Not for: Precise comparisons: the eye reads lengths on a common axis better -> `bar`; Change over time -> `line`; Fewer than three or more than about twelve axes, or more than three profiles -> `bar`.
- **`radial` Radial chart** (`RadialChart`): Progress towards a goal: 72 % of the budget used, 8 of 10 tasks done. Not for: Comparing many values: outer rings look larger than inner ones for the same value -> `bar`; Values without a natural maximum (counts, revenue) -> `bar`; Parts of one whole -> `pie`; Change over time -> `line`.
- **`composed` Composed chart** (`ComposedChart`): Two related measures over the same axis: an amount as bars and a rate or target as a line. Not for: Measures in the same unit: one chart type and one axis read more clearly -> `bar`; A simple trend -> `line`.
- **`scatter` Scatter chart** (`ScatterChart`): The relationship between two measures: does one rise with the other? Not for: Change over time -> `line`; Comparing totals between categories -> `bar`.
- **`pictogram` Pictogram chart** (`PictogramChart`): Counts of people or things that should feel tangible: every icon stands for the same fixed number. Not for: Close values that must be compared precisely: icons round to the unit -> `bar`; Many categories, or values that would need hundreds of icons -> `bar`; Change over time -> `line`; Values below zero or values that are no counts (temperatures, rates, indices) -> `bar`.
- **`slope` Slope chart** (`SlopeChart`): Then and now for each item: two years, two surveys, before and after a change. Not for: More than two points in time: the path in between gets lost -> `line`; More than about 20 items: the lines and labels tangle -> `dumbbell`; The gap between two groups at one moment, not a change -> `dumbbell`.
- **`dumbbell` Dumbbell chart** (`DumbbellChart`): The gap between two groups in each category: women and men, city and country, plan and actual. Not for: One value per category -> `bar`; A path over many points in time -> `line`; When the size of each value from zero matters more than the gap: dots have no baseline -> `bar`; More than two values per category -> `bar`.
- **`pyramid` Population pyramid** (`PyramidChart`): The age structure of a population by sex: the shape tells young, stable and ageing societies apart. Not for: Categories without an order (countries, products) -> `bar`; More than two groups -> `bar`; Change over time -> `line`; Gains and losses around zero -> `diverging`.
- **`diverging` Diverging bar chart** (`DivergingChart`): Survey answers on an agree-disagree scale (Likert) per question: the negative levels go left, the positive ones right. Not for: Answer options without a natural middle or order (favourite colour) -> `bar`; When the exact share of each single level matters: only the outer levels start at a common line -> `bar`; A trend over time -> `line`.

Beyond this library: one measure's distribution needs a histogram or a box plot; more than about 30 categories
need a top N plus "Other", or a table.

## Honest defaults (do not break them)

- Bars start at zero; a bar's length is its value. Do not cut the value axis of bars or areas.
- Parts of a whole (pie) need two to six parts with no values below zero that add up to a whole; averages and
  rates are not parts.
- One value axis holds one unit. Two units (money and percent) go into the composed chart, bars on the left axis,
  a line on the right axis; never more than two measures on two axes.
- Series on one axis should be of similar size; a series ten times smaller looks flat. Leave it out or chart it
  apart.
- Time runs left to right, in order, one row per point in time. Repeated points in time are summed first.
- Colors come from the theme tokens `var(--chart-1)` to `var(--chart-5)`; never hard-code hex colors, so
  light and dark mode and the user's brand keep working.
- Missing values stay missing (a gap), they are not zero.

## Annotations and explanations

Every chart describes itself: without a `description`, the text for screen readers is generated from the
data it draws (trend, extremes, shares, crossings), in the language of `ChartMessagesProvider`. Do not write a
`description` that only repeats the numbers; write one when the point is something the data cannot say.

```tsx
<LineChart
  data={rows}
  config={config}
  index="month"
  title="Sign-ups doubled after the launch"
  annotations={[
    { type: "line", axis: "index", value: "Apr", label: "Launch" },
    { type: "line", value: 400, label: "Target" },
    { type: "range", from: "Jun", to: "Aug", label: "Campaign" },
    { type: "point", x: "Feb", label: "Outage" },
  ]}
  insights={["max"]}
  showExplanation
/>
```

- `annotations`: positions are data values (a category of `index`, a number on the value axis), never pixels;
  callouts place themselves without overlapping. Labels: a few words. Pie: `point` on a slice name; radar:
  `point` with `series`; radial: none. Pictogram: `point` on a category; slope and dumbbell:
  `point` on a row, value lines and zones; pyramid: `point` on a band with `series` the group,
  `axis: "index"` lines and bands; diverging: `point` on an item, value and index lines and bands.
- `highlight`: one or two keys, the rest turns grey; use it instead of a palette with many strong colors.
  Pictogram, slope, dumbbell and diverging highlight rows (categories, items), the pyramid one of its two groups.
- `insights`: `true` or `["max", "min", "change", "cross"]`; automatic callouts make room for yours.
- `explain(rows, contract, props, { locale })` from `@/lib/core/explain` returns the same text and its facts
  without React (registry item `chart-core`); `ChartExplanation` shows it anywhere (registry item `chart-annotations`).

## Data each chart takes

| Chart | Channel props (accepted types) | Rows |
| --- | --- | --- |
| `area` `AreaChart` | `index`*: temporal, ordinal, quantitative; `series`: quantitative, currency, percent, duration | 2+ |
| `bar` `BarChart` | `index`*: nominal, ordinal, boolean, temporal; `series`: quantitative, currency, percent, duration | 1+ |
| `line` `LineChart` | `index`*: temporal, ordinal, quantitative; `series`: quantitative, currency, percent, duration | 2+ |
| `pie` `PieChart` | `nameKey`*: nominal, ordinal, boolean; `valueKey`*: quantitative, currency, percent, duration | 2+ |
| `radar` `RadarChart` | `index`*: nominal, ordinal; `series`: quantitative, currency, percent, duration | 3+ |
| `radial` `RadialChart` | `nameKey`*: nominal, ordinal; `valueKey`*: percent, quantitative, currency, duration | 1+ |
| `composed` `ComposedChart` | `index`*: temporal, ordinal, nominal; `series[].key`*: quantitative, currency, percent, duration | 2+ |
| `scatter` `ScatterChart` | `x`*: quantitative, currency, percent, duration; `y`*: quantitative, currency, percent, duration; `size`: quantitative, currency, percent, duration; `group`: nominal, ordinal, boolean | 3+ |
| `pictogram` `PictogramChart` | `nameKey`*: nominal, ordinal, boolean; `valueKey`*: quantitative, currency, percent, duration | 1+ |
| `slope` `SlopeChart` | `index`*: nominal, ordinal, boolean; `series`: quantitative, currency, percent, duration | 1+ |
| `dumbbell` `DumbbellChart` | `index`*: nominal, ordinal, boolean; `series`: quantitative, currency, percent, duration | 1+ |
| `pyramid` `PyramidChart` | `index`*: ordinal, nominal; `series`: quantitative, currency, percent, duration | 2+ |
| `diverging` `DivergingChart` | `index`*: nominal, ordinal, boolean; `series`: quantitative, currency, percent, duration | 1+ |

\* required. Series props default to the keys of `config`.

## References

- [which-chart.md](references/which-chart.md): every chart with use and avoid rules and the data it accepts
- [data-types.md](references/data-types.md): the types, their facets, how they are detected, the one-line schema
- [components.md](references/components.md): install, minimal code and every prop of every chart
- [presets.md](references/presets.md): style presets and tone
- [errors.md](references/errors.md): every error code, what it means and how to fix it
- [install.md](references/install.md): registry items and setup
- [auto-select.md](references/auto-select.md): detection and ranking in code, the local CLI and the MCP server
- [backend-data.md](references/backend-data.md): chart payloads built on a server (TypeScript, Python), zoom round trips

Machine-readable: https://joulesspace.github.io/charts/schema/contracts.json (contracts, types, errors) and
https://joulesspace.github.io/charts/schema/chart-props.schema.json (JSON Schema of `{ chart, props }`), and
https://joulesspace.github.io/charts/schema/payload.v1.schema.json (the chart payload a backend sends).
