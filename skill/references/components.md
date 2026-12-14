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
| `highlight` | `string \| string[]` |  | Series keys to keep in colour (pie, radial: slice names; pictogram, slope, dumbbell, diverging: rows); the rest turns grey and the explanation leads with them. |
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
| `zoom` | `boolean \| "brush" \| "wheel" \| { brush?, wheel?, minPoints?, labels? }` | `false` | Let readers zoom into a long series: a brush below the chart and Ctrl + wheel, pinch or + / - keys on the plot. Control the window with domain / onDomainChange ([first, last] index value, null for all); start with defaultDomain. |
| `valueDomain` | `[number, number]` |  | Fix the value axis to [min, max], for example one scale across small multiples. |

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
| `zoom` | `boolean \| "brush" \| "wheel" \| { brush?, wheel?, minPoints?, labels? }` | `false` | Let readers zoom into a long series: a brush below the chart and Ctrl + wheel, pinch or + / - keys on the plot. Control the window with domain / onDomainChange ([first, last] index value, null for all); start with defaultDomain. |
| `valueDomain` | `[number, number]` |  | Fix the value axis to [min, max], for example one scale across small multiples. |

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
| `zoom` | `boolean \| "brush" \| "wheel" \| { brush?, wheel?, minPoints?, labels? }` | `false` | Let readers zoom into a long series: a brush below the chart and Ctrl + wheel, pinch or + / - keys on the plot. Control the window with domain / onDomainChange ([first, last] index value, null for all); start with defaultDomain. |
| `valueDomain` | `[number, number]` |  | Fix the value axis to [min, max], for example one scale across small multiples. |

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
| `zoom` | `boolean \| "brush" \| "wheel" \| { brush?, wheel?, minPoints?, labels? }` | `false` | Let readers zoom into a long series: a brush below the chart and Ctrl + wheel, pinch or + / - keys on the plot. Control the window with domain / onDomainChange ([first, last] index value, null for all); start with defaultDomain. |
| `valueDomain` | `[number, number]` |  | Fix the value axis to [min, max], for example one scale across small multiples. |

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

## PictogramChart

Counts as rows of icons, one icon per unit.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/pictogram-chart.json
```

```tsx
import { PictogramChart } from "@/components/charts/pictogram-chart"

const data = [
  { role: "Engineers", answers: 120 },
  { role: "Designers", answers: 70 },
  { role: "Managers", answers: 45 },
]

const config = {
  Engineers: { label: "Engineers", color: "var(--chart-1)" },
  Designers: { label: "Designers", color: "var(--chart-2)" },
  Managers: { label: "Managers", color: "var(--chart-3)" },
}

<PictogramChart
  data={data}
  config={config}
  nameKey="role"
  valueKey="answers"
  unit={10}
  unitLabel="10 answers"
  title="Engineers sent more answers than everyone else together"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `nameKey` | the categories, one row of icons each (nominal, ordinal, boolean) | required, at most 8 distinct values, each value once |
| `valueKey` | the count of each category (quantitative, currency, percent, duration) | required, no values below zero |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `unit` | number | `1` | How much one icon stands for (1 icon = unit). |
| `icon` | `"person"` \| `"circle"` \| `"square"` | `"person"` | The built-in icon; a category's `icon` in `config` (any lucide icon) replaces it. |
| `layout` | `"rows"` \| `"stack"` | `"rows"` | One row of icons per category, or all categories in one block (for "3 in 10"). |
| `columns` | number | `10` | Icons per line before they wrap; a narrow chart puts fewer on a line so icons stay readable. |
| `unitLabel` | string |  | What one icon stands for, in the key: "1 million people". Defaults to the unit. |
| `showLabels` | boolean | `true` | Write the value at the end of every row. |
| `showLegend` | boolean | `true` | Show the key (what one icon stands for) and, when stacked, the categories. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_W_TOO_MANY_ICONS`, `CHART_W_TOO_MANY_CATEGORIES`, `CHART_W_NEGATIVE_SHARE`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`.

## SlopeChart

The change between two points for many items, one line each.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/slope-chart.json
```

```tsx
import { SlopeChart } from "@/components/charts/slope-chart"

const data = [
  { store: "Berlin", y2025: 42, y2026: 51 },
  { store: "Hamburg", y2025: 38, y2026: 35 },
  { store: "Munich", y2025: 30, y2026: 44 },
  { store: "Cologne", y2025: 25, y2026: 27 },
]

const config = {
  y2025: { label: "2025" },
  y2026: { label: "2026" },
}

<SlopeChart
  data={data}
  config={config}
  index="store"
  title="Munich overtook Hamburg in one year"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `index` | the items, one line each (nominal, ordinal, boolean) | required, at most 20 distinct values, each value once |
| `series` | the two points: start and end, one field each (quantitative, currency, percent, duration) | defaults to the keys of `config`, a list of field names, at most 2 fields read well |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `colorBy` | `"direction"` \| `"item"` \| `"none"` | `"direction"` | Colour the lines by rise and fall, give every item its own colour, or draw them all alike. |
| `showLabels` | boolean | `true` | Write the item and its value at both ends. |
| `showDots` | boolean | `true` | Draw a dot on every point. |
| `strokeWidth` | number | `2` | Width of the lines in pixels. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |
| `indexFormatter` | function |  | Formats the ticks of the index axis. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_E_NO_SERIES`, `CHART_W_CONFIG_MISSING`, `CHART_W_TOO_MANY_SERIES`, `CHART_E_TOO_FEW_SERIES`, `CHART_W_TOO_MANY_CATEGORIES`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`.

## DumbbellChart

The gap between two values per item: two dots joined by a line.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/dumbbell-chart.json
```

```tsx
import { DumbbellChart } from "@/components/charts/dumbbell-chart"

const data = [
  { screen: "Checkout", before: 3.1, after: 4.4 },
  { screen: "Search", before: 3.6, after: 4.1 },
  { screen: "Profile", before: 3.9, after: 3.8 },
  { screen: "Home", before: 4.2, after: 4.5 },
]

const config = {
  before: { label: "Before", color: "var(--chart-5)" },
  after: { label: "After", color: "var(--chart-1)" },
}

<DumbbellChart
  data={data}
  config={config}
  index="screen"
  sort="gap"
  arrow
  title="The redesign helped checkout most"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `index` | the categories, one row each (nominal, ordinal, boolean) | required, at most 30 distinct values, each value once |
| `series` | the two values per row, one dot each (quantitative, currency, percent, duration) | defaults to the keys of `config`, a list of field names, at most 2 fields read well |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `sort` | `"none"` \| `"gap"` \| `"start"` \| `"end"` | `"none"` | Keep the order of the rows, or sort by the gap, the first or the second value (largest first). |
| `arrow` | boolean | `false` | Point from the first to the second value, for a change. |
| `dotSize` | number | `6` | Radius of the dots in pixels. |
| `showLabels` | boolean | `false` | Write both values next to their dots. |
| `showLegend` | boolean | `true` | Show the legend. |
| `showGrid` | boolean | `true` | Show grid lines. |
| `showValueAxis` | boolean | `true` | Show the axis with the values. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |
| `indexFormatter` | function |  | Formats the ticks of the index axis. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_E_NO_SERIES`, `CHART_W_CONFIG_MISSING`, `CHART_W_TOO_MANY_SERIES`, `CHART_E_TOO_FEW_SERIES`, `CHART_W_TOO_MANY_CATEGORIES`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`.

## PyramidChart

Two groups back to back over ordered bands, such as women and men by age.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/pyramid-chart.json
```

```tsx
import { PyramidChart } from "@/components/charts/pyramid-chart"

const data = [
  { age: "0-19", women: 18, men: 19 },
  { age: "20-39", women: 24, men: 25 },
  { age: "40-59", women: 27, men: 27 },
  { age: "60-79", women: 22, men: 20 },
  { age: "80+", women: 9, men: 6 },
]

const config = {
  women: { label: "Women", color: "var(--chart-1)" },
  men: { label: "Men", color: "var(--chart-2)" },
}

<PyramidChart
  data={data}
  config={config}
  index="age"
  title="Women outnumber men from 60 on"
  source="Made-up figures, in thousands"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `index` | the ordered bands, such as age groups (ordinal, nominal) | required, at most 25 distinct values, each value once |
| `series` | the two groups: the first grows left, the second right (quantitative, currency, percent, duration) | defaults to the keys of `config`, a list of field names, at most 2 fields read well |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `order` | `"bottom-up"` \| `"top-down"` | `"bottom-up"` | The first row at the bottom (youngest at the base) or at the top. |
| `percent` | boolean | `false` | Show every value as a share of the total of both groups, so pyramids of different sizes compare. |
| `showLabels` | boolean | `false` | Write the value at the end of every bar. |
| `showLegend` | boolean | `true` | Show the legend. |
| `radius` | number | `2` | Corner radius of the bars. |
| `showGrid` | boolean | `true` | Show grid lines. |
| `showValueAxis` | boolean | `true` | Show the axis with the values. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |
| `indexFormatter` | function |  | Formats the ticks of the index axis. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_E_NO_SERIES`, `CHART_W_CONFIG_MISSING`, `CHART_W_TOO_MANY_SERIES`, `CHART_E_TOO_FEW_SERIES`, `CHART_W_TOO_MANY_CATEGORIES`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`.

## DivergingChart

Bars that grow both ways from a centre line: answers on a scale, or gains and losses.

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/diverging-chart.json
```

```tsx
import { DivergingChart } from "@/components/charts/diverging-chart"

const data = [
  { question: "Easy to start", disagree: 8, neutral: 12, agree: 80 },
  { question: "Good docs", disagree: 15, neutral: 25, agree: 60 },
  { question: "Fast enough", disagree: 30, neutral: 30, agree: 40 },
]

const config = {
  disagree: { label: "Disagree" },
  neutral: { label: "Neutral" },
  agree: { label: "Agree" },
}

<DivergingChart
  data={data}
  config={config}
  index="question"
  title="Most find it easy to start; speed splits opinion"
  className="h-72"
/>
```

**Data props** (plus `data` and `config`)

| Prop | Takes | Rules |
| --- | --- | --- |
| `index` | the items or questions, one bar each (nominal, ordinal, boolean) | required, at most 20 distinct values, each value once |
| `series` | the levels from most negative to most positive, or one field with signed values (quantitative, currency, percent, duration) | defaults to the keys of `config`, a list of field names, at most 7 fields read well |

**Settings**

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `neutral` | string |  | The level that sits on the centre line, half on each side; by default the middle one of an odd number of levels. |
| `percent` | boolean |  | Show every row as shares of its total (default with several levels), so questions with different numbers of answers compare. |
| `negativeColor` | string | `"var(--chart-2)"` | Colour of the bars below zero when there is only one value field. |
| `showLabels` | boolean | `false` | Write the value inside every segment that is wide enough. |
| `showLegend` | boolean | `true` | Show the legend (with several levels). |
| `radius` | number | `2` | Corner radius of the outer ends. |
| `showGrid` | boolean | `true` | Show grid lines. |
| `showValueAxis` | boolean | `true` | Show the axis with the values. |
| `valueFormatter` | function |  | Formats values on the axis, in labels and in the tooltip. |
| `indexFormatter` | function |  | Formats the ticks of the index axis. |

Error codes it can raise: `CHART_E_DATA_NOT_ARRAY`, `CHART_I_NO_ROWS`, `CHART_E_PROP_MISSING`, `CHART_E_FIELD_MISSING`, `CHART_E_CHANNEL_TYPE`, `CHART_E_NUMBERS_AS_TEXT`, `CHART_W_MIXED_VALUES`, `CHART_E_NO_SERIES`, `CHART_W_CONFIG_MISSING`, `CHART_W_TOO_MANY_SERIES`, `CHART_W_TOO_MANY_CATEGORIES`, `CHART_W_DUPLICATE_INDEX`, `CHART_W_SERIES_EMPTY`, `CHART_E_SETTING_VALUE`.

## AutoChart

`AutoChart` (registry item `auto-chart`) takes rows or CSV text, detects the types, picks the best chart and
shows the reason. Overrides: `schema`, `chart`, `chartProps`, `intent`, `showReason`.

```tsx
import { AutoChart } from "@/components/charts/auto-chart"

<AutoChart data={csvText} intent="trend" />
```
