# Components

Generated from the chart contracts; every sample below is checked against its contract when the file is generated.

## Shared by every chart

- `data`: an array of row objects, one per category or point in time. CSV text: parse it first (`parseCsv`,
  `detectColumns` and `coerceRows`, see [auto-select](auto-select.md)), or use `AutoChart`, which takes CSV text.
- `config`: `{ [key]: { label, color } }`; for series charts the keys are the value fields; for pie and radial
  the keys are the category values (one color per part); for scatter, `x` and `y` keys label the axes and the
  `group` values get the colors. Colors: `var(--chart-1)` to `var(--chart-5)`.
- `className`: the chart fills its parent's width; give it a height (`h-72`) when the parent has none.
- `preset`: `research`, `business`, `marketing`, `editorial`, `dashboard`; `tone`: `serious`, `neutral`, `playful`. See [presets](presets.md).
- `annotations`, `highlight`, `insights`, `showExplanation`: notes in data coordinates, one series in
  colour, automatic callouts and a generated explanation; see the table and the skill's "Annotations and explanations".

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `title` | string |  | The takeaway, as a sentence. |
| `subtitle` | string |  | What is measured and where. |
| `source` | string |  | Where the data comes from. |
| `note` | string |  | A remark below the chart. |
| `description` | string |  | A text alternative for screen readers. |
| `loading` | boolean | `false` | Show a placeholder while the data loads. |
| `emptyMessage` | string |  | Shown when there is nothing to draw. |
| `messages` | object |  | Replace the message of any error code for this chart. |
| `showExplanation` | boolean | `false` | Show the generated plain-language explanation under the chart ("How to read this"). Without a description it is also the text for screen readers. |
| `annotations` | `Annotation[]` |  | Notes in data coordinates: { type: "point", x, label } (callout with a leader line), { type: "line", value, label } (threshold; axis "index" for an event), { type: "range", from, to, label } (band). |
| `highlight` | `string \| string[]` |  | Series keys (pie, radial: slice names) to keep in colour; the rest turns grey and the explanation leads with them. |
| `insights` | `boolean \| ("max" \| "min" \| "change" \| "cross")[]` | `false` | Label the most telling points automatically: maximum, minimum, biggest change, where one series overtakes another. |

## AreaChart

A trend over time, with the volume filled.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/area-chart.json
```

```tsx
import { AreaChart } from "@/components/charts/area-chart"

const data = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
  { month: "Mar", desktop: 237, mobile: 120 },
  { month: "Apr", desktop: 273, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "Jun", desktop: 314, mobile: 140 },
]

const config = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", color: "var(--chart-2)" },
}

<AreaChart
  data={data}
  config={config}
  index="month"
  stack="stacked"
  title="Mobile visits doubled since January"
  source="Web analytics"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `index` | categories or points in time along the axis (temporal, ordinal, quantitative) | required, each value once, in order |
| `series` | the values, one series per field (quantitative, currency, percent, duration) | defaults to the keys of `config`, a list of field names, at most 6 fields read well |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `stack` | `"none"` \| `"stacked"` \| `"percent"` | `"none"` | Overlap the series, stack them, or stack them to 100 %. |
| `curve` | `"linear"` \| `"monotone"` \| `"natural"` \| `"step"` | `"monotone"` | How points are joined. |
| `gradient` | boolean | `true` | Fade the fill towards the bottom. |
| `showDots` | boolean | `false` | Draw a dot on every point. |
| `strokeWidth` | number | `2` | Width of the lines in pixels. |
| `fillOpacity` | number |  | Opacity of the filled areas, 0 to 1. |
| `showGrid` | boolean | `true` | Show grid lines. |
| `showLegend` | boolean | `false` | Show the legend. |
| `showIndexAxis` | boolean | `true` | Show the axis with the categories. |
| `showValueAxis` | boolean | `false` | Show the axis with the values. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |
| `indexFormatter` | function |  | Formats the ticks of the index axis. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_E_NO_SERIES`, `CHART_W_CONFIG_MISSING`, `CHART_W_TOO_MANY_SERIES`, `CHART_W_UNSORTED_TIME`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`.

## BarChart

Compare values across categories.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/bar-chart.json
```

```tsx
import { BarChart } from "@/components/charts/bar-chart"

const data = [
  { region: "North", revenue: 4200 },
  { region: "South", revenue: 3100 },
  { region: "East", revenue: 2800 },
  { region: "West", revenue: 1900 },
]

const config = {
  revenue: { label: "Revenue (EUR)", color: "var(--chart-1)" },
}

<BarChart
  data={data}
  config={config}
  index="region"
  title="North sells the most"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `index` | categories or points in time along the axis (nominal, ordinal, boolean, temporal) | required, at most 30 distinct values, each value once |
| `series` | the values, one series per field (quantitative, currency, percent, duration) | defaults to the keys of `config`, a list of field names, at most 6 fields read well |
| `errors` | uncertainty per series: a number or a [below, above] pair (quantitative, currency, percent, duration) | `{ seriesKey: errorField }`, each value a number or `[below, above]` |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `orientation` | `"vertical"` \| `"horizontal"` | `"vertical"` | Upright bars or lying bars (for long names). |
| `stacked` | boolean | `false` | Stack the series on top of each other. |
| `showLabels` | boolean | `false` | Write the value on every mark. |
| `radius` | number | `4` | Corner radius of the bars. |
| `showGrid` | boolean | `true` | Show grid lines. |
| `showLegend` | boolean | `false` | Show the legend. |
| `showIndexAxis` | boolean | `true` | Show the axis with the categories. |
| `showValueAxis` | boolean | `false` | Show the axis with the values. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |
| `indexFormatter` | function |  | Formats the ticks of the index axis. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_E_NO_SERIES`, `CHART_W_CONFIG_MISSING`, `CHART_W_TOO_MANY_SERIES`, `CHART_W_TOO_MANY_CATEGORIES`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`, `CHART_W_ERROR_VALUE`.

## LineChart

A trend over time.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/line-chart.json
```

```tsx
import { LineChart } from "@/components/charts/line-chart"

const data = [
  { month: "Jan", visitors: 1200 },
  { month: "Feb", visitors: 1350 },
  { month: "Mar", visitors: 1280 },
  { month: "Apr", visitors: 1500 },
  { month: "May", visitors: 1720 },
  { month: "Jun", visitors: 1810 },
]

const config = {
  visitors: { label: "Visitors", color: "var(--chart-1)" },
}

<LineChart
  data={data}
  config={config}
  index="month"
  title="Visitors grew every month since March"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `index` | categories or points in time along the axis (temporal, ordinal, quantitative) | required, each value once, in order |
| `series` | the values, one series per field (quantitative, currency, percent, duration) | defaults to the keys of `config`, a list of field names, at most 8 fields read well |
| `errors` | uncertainty per series: a number or a [below, above] pair (quantitative, currency, percent, duration) | `{ seriesKey: errorField }`, each value a number or `[below, above]` |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `curve` | `"linear"` \| `"monotone"` \| `"natural"` \| `"step"` | `"monotone"` | How points are joined. |
| `showDots` | boolean | `false` | Draw a dot on every point. |
| `strokeWidth` | number | `2` | Width of the lines in pixels. |
| `showLabels` | boolean | `false` | Write the value on every mark. |
| `errorStyle` | `"bars"` \| `"band"` | `"bars"` | Draw errors as whiskers or as a band. |
| `showGrid` | boolean | `true` | Show grid lines. |
| `showLegend` | boolean | `false` | Show the legend. |
| `showIndexAxis` | boolean | `true` | Show the axis with the categories. |
| `showValueAxis` | boolean | `false` | Show the axis with the values. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |
| `indexFormatter` | function |  | Formats the ticks of the index axis. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_E_NO_SERIES`, `CHART_W_CONFIG_MISSING`, `CHART_W_TOO_MANY_SERIES`, `CHART_W_UNSORTED_TIME`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`, `CHART_W_ERROR_VALUE`.

## PieChart

Parts of a whole.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/pie-chart.json
```

```tsx
import { PieChart } from "@/components/charts/pie-chart"

const data = [
  { device: "Mobile", share: 54 },
  { device: "Desktop", share: 38 },
  { device: "Tablet", share: 8 },
]

const config = {
  Mobile: { label: "Mobile", color: "var(--chart-1)" },
  Desktop: { label: "Desktop", color: "var(--chart-2)" },
  Tablet: { label: "Tablet", color: "var(--chart-3)" },
}

<PieChart
  data={data}
  config={config}
  nameKey="device"
  valueKey="share"
  donut
  title="More than half of all orders come from phones"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `nameKey` | the name of each part (nominal, ordinal, boolean) | required, at least 2 distinct values, at most 6 distinct values, each value once |
| `valueKey` | the size of each part (quantitative, currency, percent, duration) | required, no values below zero |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `donut` | boolean | `false` | Cut a hole in the middle. |
| `centerLabel` | string |  | Text in the middle of the donut. |
| `showLabels` | boolean | `false` | Write the value on every mark. |
| `showLegend` | boolean | `false` | Show the legend. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_W_TOO_MANY_CATEGORIES`, `CHART_W_TOO_FEW_CATEGORIES`, `CHART_W_NEGATIVE_SHARE`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`.

## RadarChart

Compare profiles across several measures.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/radar-chart.json
```

```tsx
import { RadarChart } from "@/components/charts/radar-chart"

const data = [
  { axis: "Speed", phoneA: 8, phoneB: 6 },
  { axis: "Battery", phoneA: 6, phoneB: 9 },
  { axis: "Camera", phoneA: 9, phoneB: 6 },
  { axis: "Screen", phoneA: 7, phoneB: 8 },
  { axis: "Price", phoneA: 4, phoneB: 8 },
]

const config = {
  phoneA: { label: "Phone A", color: "var(--chart-1)" },
  phoneB: { label: "Phone B", color: "var(--chart-2)" },
}

<RadarChart
  data={data}
  config={config}
  index="axis"
  title="Phone B trades camera for battery and price"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `index` | the axes around the web (nominal, ordinal) | required, at least 3 distinct values, at most 12 distinct values, each value once |
| `series` | the profiles, one per field (quantitative, currency, percent, duration) | defaults to the keys of `config`, a list of field names, at most 3 fields read well |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `grid` | `"polygon"` \| `"circle"` \| `"none"` | `"polygon"` | Shape of the web behind the profiles. |
| `filled` | boolean | `true` | Fill the profiles. |
| `showDots` | boolean | `false` | Draw a dot on every point. |
| `strokeWidth` | number | `2` | Width of the lines in pixels. |
| `fillOpacity` | number |  | Opacity of the filled areas, 0 to 1. |
| `showLegend` | boolean | `false` | Show the legend. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |
| `indexFormatter` | function |  | Formats the ticks of the index axis. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_E_NO_SERIES`, `CHART_W_CONFIG_MISSING`, `CHART_W_TOO_MANY_SERIES`, `CHART_W_TOO_MANY_CATEGORIES`, `CHART_W_TOO_FEW_CATEGORIES`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`.

## RadialChart

Progress towards a goal, as rings.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/radial-chart.json
```

```tsx
import { RadialChart } from "@/components/charts/radial-chart"

const data = [
  { goal: "Budget", used: 72 },
  { goal: "Tasks", used: 80 },
]

const config = {
  Budget: { label: "Budget", color: "var(--chart-1)" },
  Tasks: { label: "Tasks", color: "var(--chart-2)" },
}

<RadialChart
  data={data}
  config={config}
  nameKey="goal"
  valueKey="used"
  max={100}
  title="On track: 80 % of the tasks done with 72 % of the budget"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `nameKey` | the name of each ring (nominal, ordinal) | required, at most 5 distinct values, each value once |
| `valueKey` | the value of each ring (percent, quantitative, currency, duration) | required, no values below zero, values up to the setting `max` |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `max` | number | `100` | The value of a full ring. |
| `centerValue` | string |  | Big text in the middle. |
| `centerLabel` | string |  | Small text below the value in the middle. |
| `showTrack` | boolean | `true` | Draw the empty part of each ring. |
| `showLabels` | boolean | `false` | Write the value on every mark. |
| `showLegend` | boolean | `false` | Show the legend. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_W_TOO_MANY_CATEGORIES`, `CHART_W_NEGATIVE_SHARE`, `CHART_W_ABOVE_MAX`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`.

## ComposedChart

Bars, lines and areas in one chart.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/composed-chart.json
```

```tsx
import { ComposedChart } from "@/components/charts/composed-chart"

const data = [
  { month: "Jan", revenue: 42, margin: 0.18 },
  { month: "Feb", revenue: 45, margin: 0.2 },
  { month: "Mar", revenue: 51, margin: 0.22 },
  { month: "Apr", revenue: 49, margin: 0.19 },
  { month: "May", revenue: 58, margin: 0.24 },
  { month: "Jun", revenue: 63, margin: 0.25 },
]

const config = {
  revenue: { label: "Revenue (kEUR)", color: "var(--chart-1)" },
  margin: { label: "Margin", color: "var(--chart-2)" },
}

<ComposedChart
  data={data}
  config={config}
  index="month"
  series={[{ key: "revenue", type: "bar" }, { key: "margin", type: "line", axis: "right" }]}
  title="Revenue and margin rose together"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `index` | categories or points in time along the axis (temporal, ordinal, nominal) | required, each value once |
| `series[].key` | the values, each with its own mark (bar, line or area) (quantitative, currency, percent, duration) | required, a list of field names, at most 4 fields read well |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `series[].type` | `"bar"` \| `"line"` \| `"area"` |  | How one series is drawn. |
| `series[].axis` | `"left"` \| `"right"` | `"left"` | The value axis a series is measured on; "right" adds a second axis. |
| `curve` | `"linear"` \| `"monotone"` \| `"natural"` \| `"step"` | `"monotone"` | How points are joined. |
| `strokeWidth` | number | `2` | Width of the lines in pixels. |
| `showGrid` | boolean | `true` | Show grid lines. |
| `showLegend` | boolean | `false` | Show the legend. |
| `showIndexAxis` | boolean | `true` | Show the axis with the categories. |
| `showValueAxis` | boolean | `false` | Show the axis with the values. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |
| `rightValueFormatter` | function |  | Formats values of the right axis. |
| `indexFormatter` | function |  | Formats the ticks of the index axis. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_E_NO_SERIES`, `CHART_W_CONFIG_MISSING`, `CHART_W_TOO_MANY_SERIES`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`.

## ScatterChart

The relationship between two measures.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/scatter-chart.json
```

```tsx
import { ScatterChart } from "@/components/charts/scatter-chart"

const data = [
  { spend: 12, revenue: 40, channel: "Search" },
  { spend: 18, revenue: 52, channel: "Search" },
  { spend: 25, revenue: 61, channel: "Social" },
  { spend: 31, revenue: 70, channel: "Social" },
  { spend: 40, revenue: 74, channel: "Search" },
]

const config = {
  spend: { label: "Ad spend (kEUR)" },
  revenue: { label: "Revenue (kEUR)" },
  Search: { label: "Search", color: "var(--chart-1)" },
  Social: { label: "Social", color: "var(--chart-2)" },
}

<ScatterChart
  data={data}
  config={config}
  x="spend"
  y="revenue"
  group="channel"
  title="More ad spend, more revenue, with returns flattening above 30"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `x` | the horizontal position (quantitative, currency, percent, duration) | required |
| `y` | the vertical position (quantitative, currency, percent, duration) | required |
| `size` | the size of the points (quantitative, currency, percent, duration) | no values below zero |
| `group` | colored groups (nominal, ordinal, boolean) | at most 8 distinct values |
| `xError` | horizontal uncertainty (quantitative, currency, percent, duration) | a number or `[below, above]` per row |
| `yError` | vertical uncertainty (quantitative, currency, percent, duration) | a number or `[below, above]` per row |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `showGrid` | boolean | `true` | Show grid lines. |
| `showLegend` | boolean | `false` | Show the legend. |
| `xFormatter` | function |  | Formats the x values. |
| `yFormatter` | function |  | Formats the y values. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_W_TOO_MANY_CATEGORIES`, `CHART_W_NEGATIVE_SHARE`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`, `CHART_W_ERROR_VALUE`.

## AutoChart

`AutoChart` (registry item `auto-chart`) takes rows or CSV text, detects the types, picks the best chart and
shows the reason. Overrides: `schema`, `chart`, `chartProps`, `intent`, `showReason`.

```tsx
import { AutoChart } from "@/components/charts/auto-chart"

<AutoChart data={csvText} intent="trend" />
```
