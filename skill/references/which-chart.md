# Which chart when

Generated from the chart contracts; the same rules drive the docs, the prop checks and the auto-select.

## By intent

| The chart should show | intent | Made for it | Also works |
| --- | --- | --- | --- |
| trend over time | `trend` | `area`, `line`, `composed` | `bar` |
| comparison | `compare` | `bar` | `line`, `radar`, `composed` |
| ranking | `ranking` | - | `bar` |
| parts of a whole | `share` | `pie` | `area`, `bar`, `radial` |
| relationship | `relationship` | `scatter` | - |
| distribution | `distribution` | - | `scatter` |
| profile | `profile` | `radar` | - |
| progress towards a goal | `progress` | `radial` | - |

## Measures and categories

- Measures (can be summed or averaged, go on a value axis): `quantitative`, `currency`, `percent`, `duration`.
- Categories (split rows into groups): `nominal`, `ordinal`, `boolean`.
- `temporal` is time; `geo` country and region names can act as categories; `id` and `text` are never charted directly.

## Area chart (`area`)

A trend over time, with the volume filled. Component `AreaChart`, registry item `area-chart`. Made for: trend over time, parts of a whole. Needs at least 2 rows.

**Use for**

- Volume over time, where the amount matters as much as the trend: visitors, sales, energy.
- Parts of a total over time, stacked, or as shares of 100 % with stack="percent".
- One or two series that should look calm and filled, as on a landing page.

**Avoid for**

- Precise comparison of several series: stacked areas hide how each one changes. Instead: use the line chart (`line`).
- Values below zero: a filled area from zero misleads. Instead: use the line chart (`line`).
- More than about six series. Instead: use the line chart (`line`); a line chart, or group the small series as "Other".
- Categories without an order. Instead: use the bar chart (`bar`).

**Data**

- `index`: categories or points in time along the axis. Accepts temporal, ordinal, quantitative; required, each value once, in order.
- `series`: the values, one series per field. Accepts quantitative, currency, percent, duration; defaults to the keys of `config`, a list of field names, at most 6 fields read well.

## Bar chart (`bar`)

Compare values across categories. Component `BarChart`, registry item `bar-chart`. Made for: comparison, ranking, parts of a whole, trend over time.

**Use for**

- Comparing totals or counts between categories: the eye compares lengths best.
- Rankings, sorted from largest to smallest; horizontal when the names are long.
- Grouped or stacked comparisons of a few series.
- A few points in time (months, quarters) where each period counts on its own.

**Avoid for**

- Long continuous time series with many points. Instead: use the line chart (`line`).
- More than about 30 categories without a top N. Instead: keep the top 10 and group the rest as "Other", or use a table.
- The relationship between two measures. Instead: use the scatter chart (`scatter`).
- The distribution of one measure. Instead: a histogram or a box plot.

**Data**

- `index`: categories or points in time along the axis. Accepts nominal, ordinal, boolean, temporal; required, at most 30 distinct values, each value once.
- `series`: the values, one series per field. Accepts quantitative, currency, percent, duration; defaults to the keys of `config`, a list of field names, at most 6 fields read well.
- `errors`: uncertainty per series: a number or a [below, above] pair. Accepts quantitative, currency, percent, duration; `{ seriesKey: errorField }`, each value a number or `[below, above]`.

## Line chart (`line`)

A trend over time. Component `LineChart`, registry item `line-chart`. Made for: trend over time, comparison. Needs at least 2 rows.

**Use for**

- How a value develops over time: days, months, years.
- Comparing the trend of a few series, up to about five.
- Any measure along an ordered axis, such as size steps or age groups.
- Showing uncertainty around a trend, as error bars or a band.

**Avoid for**

- Categories without an order (products, teams): a line between them suggests a trend that is not there. Instead: use the bar chart (`bar`).
- Parts of a whole. Instead: use the pie chart (`pie`); a pie chart, or a stacked area chart over time.
- More than about eight series: the lines tangle. Instead: small multiples, or highlight two and grey out the rest.
- A single number. Instead: use the radial chart (`radial`); a key figure, or a radial chart for progress towards a goal.

**Data**

- `index`: categories or points in time along the axis. Accepts temporal, ordinal, quantitative; required, each value once, in order.
- `series`: the values, one series per field. Accepts quantitative, currency, percent, duration; defaults to the keys of `config`, a list of field names, at most 8 fields read well.
- `errors`: uncertainty per series: a number or a [below, above] pair. Accepts quantitative, currency, percent, duration; `{ seriesKey: errorField }`, each value a number or `[below, above]`.

## Pie chart (`pie`)

Parts of a whole. Component `PieChart`, registry item `pie-chart`. Made for: parts of a whole. Needs at least 2 rows.

**Use for**

- Parts of one whole with two to six parts that add up to 100 %.
- One clear message such as "half of all orders come from mobile".
- A donut with the total or the key share in the middle.

**Avoid for**

- Comparing parts of similar size: angles are hard to tell apart. Instead: use the bar chart (`bar`).
- More than six parts. Instead: use the bar chart (`bar`); a bar chart, or group the small parts as "Other".
- Change over time. Instead: use the area chart (`area`); a stacked area or a stacked bar chart.
- Values below zero, or values that do not add up to a whole (averages, rates). Instead: use the bar chart (`bar`).

**Data**

- `nameKey`: the name of each part. Accepts nominal, ordinal, boolean; required, at least 2 distinct values, at most 6 distinct values, each value once.
- `valueKey`: the size of each part. Accepts quantitative, currency, percent, duration; required, no values below zero.

## Radar chart (`radar`)

Compare profiles across several measures. Component `RadarChart`, registry item `radar-chart`. Made for: profile, comparison. Needs at least 3 rows.

**Use for**

- Profiles over four to ten measures on the same scale: skills, ratings, product features.
- Comparing the shape of one to three profiles.
- Cycles such as hours of the day or days of the week.

**Avoid for**

- Precise comparisons: the eye reads lengths on a common axis better. Instead: use the bar chart (`bar`).
- Measures in different units: the shape depends on the scales. Instead: normalise the values first, or use parallel coordinates.
- Change over time. Instead: use the line chart (`line`).
- Fewer than three or more than about twelve axes, or more than three profiles. Instead: use the bar chart (`bar`).

**Data**

- `index`: the axes around the web. Accepts nominal, ordinal; required, at least 3 distinct values, at most 12 distinct values, each value once.
- `series`: the profiles, one per field. Accepts quantitative, currency, percent, duration; defaults to the keys of `config`, a list of field names, at most 3 fields read well.

## Radial chart (`radial`)

Progress towards a goal, as rings. Component `RadialChart`, registry item `radial-chart`. Made for: progress towards a goal, parts of a whole.

**Use for**

- Progress towards a goal: 72 % of the budget used, 8 of 10 tasks done.
- One to five key figures on the same scale, side by side as rings.
- A compact figure for a dashboard tile, with the value in the middle.

**Avoid for**

- Comparing many values: outer rings look larger than inner ones for the same value. Instead: use the bar chart (`bar`).
- Values without a natural maximum (counts, revenue). Instead: use the bar chart (`bar`).
- Parts of one whole. Instead: use the pie chart (`pie`).
- Change over time. Instead: use the line chart (`line`).

**Data**

- `nameKey`: the name of each ring. Accepts nominal, ordinal; required, at most 5 distinct values, each value once.
- `valueKey`: the value of each ring. Accepts percent, quantitative, currency, duration; required, no values below zero, values up to the setting `max`.

## Composed chart (`composed`)

Bars, lines and areas in one chart. Component `ComposedChart`, registry item `composed-chart`. Made for: trend over time, comparison. Needs at least 2 rows.

**Use for**

- Two related measures over the same axis: an amount as bars and a rate or target as a line.
- Actual against plan or forecast: bars for the actual values, a line for the plan.
- A second axis only for two measures in different units that must be read together (revenue and margin).

**Avoid for**

- Measures in the same unit: one chart type and one axis read more clearly. Instead: use the bar chart (`bar`).
- More than two measures on two axes: readers cannot tell which axis belongs to which series. Instead: separate charts below each other.
- A simple trend. Instead: use the line chart (`line`).

**Data**

- `index`: categories or points in time along the axis. Accepts temporal, ordinal, nominal; required, each value once.
- `series[].key`: the values, each with its own mark (bar, line or area). Accepts quantitative, currency, percent, duration; required, a list of field names, at most 4 fields read well.

## Scatter chart (`scatter`)

The relationship between two measures. Component `ScatterChart`, registry item `scatter-chart`. Made for: relationship, distribution. Needs at least 3 rows.

**Use for**

- The relationship between two measures: does one rise with the other?
- Clusters and outliers in many single cases.
- A third measure as the size of the points, or groups as colors.

**Avoid for**

- Change over time. Instead: use the line chart (`line`).
- Comparing totals between categories. Instead: use the bar chart (`bar`).
- Only one measure. Instead: a histogram, or a bar chart per category.
- Many thousands of points that cover each other. Instead: a heatmap or a density plot.

**Data**

- `x`: the horizontal position. Accepts quantitative, currency, percent, duration; required.
- `y`: the vertical position. Accepts quantitative, currency, percent, duration; required.
- `size`: the size of the points. Accepts quantitative, currency, percent, duration; no values below zero.
- `group`: colored groups. Accepts nominal, ordinal, boolean; at most 8 distinct values.
- `xError`: horizontal uncertainty. Accepts quantitative, currency, percent, duration; a number or `[below, above]` per row.
- `yError`: vertical uncertainty. Accepts quantitative, currency, percent, duration; a number or `[below, above]` per row.
