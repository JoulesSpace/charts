# Changelog

All notable changes to this project are documented here. The format loosely follows
[Keep a Changelog](https://keepachangelog.com/); versions will follow semver from the first release.

## [Unreleased]

### Added
- Docs site and shadcn registry in one Next.js app (Fumadocs), deployed to GitHub Pages on every push to `main`.
- Chart components with `data` and `config` props: area, bar, line, pie, radar, radial, composed, scatter,
  installable with `npx shadcn@latest add https://joulesspace.github.io/charts/r/<chart>.json`.
- Examples with copy code, editable props and editable data; dynamic chart previews.
- Custom theming from shadcn theme tokens, light and dark mode.
- Tables section (data grid and data table from tablecn, MIT).
- Docs in English and German; `llms.txt` and an AI page for coding agents.
- Takeaway `title`, `subtitle`, `note` and `source` on every chart, plus `description` as a text alternative
  (docs page "Titles and sources").
- `loading` on every chart and a `ChartSkeleton` component: a placeholder in the shape of the chart (bars, line,
  band, ring, web, dots), same size, theme colors, shimmer that stops with reduced motion, `aria-busy` and a
  "Loading chart" label. Registry item `chart-skeleton`; docs page "Loading".
- Awkward data handled on every chart: empty data shows a message (`emptyMessage`), one point gets a dot, values
  below zero get a zero line, missing values leave gaps, long axis labels are cut and shown in full in the
  tooltip. A shared fixture set in `lib/chart-fixtures.ts`.
- Accessibility basics: every chart has an accessible name, a visible keyboard focus ring and tooltips reachable
  with the arrow keys (also on pie and scatter charts).
- CI on pushes and pull requests: lint, type check, build and a registry check (`pnpm registry:check`).
- CI installs every registry item with `shadcn add` into a fresh Next.js app, then type-checks and builds it
  (`pnpm registry:install-check`).
- Style presets on every chart: `preset="research" | "business" | "marketing" | "editorial" | "dashboard"` and
  `tone="serious" | "neutral" | "playful"` set line weights, radius, grid and axes, density, type size, number
  format, value labels, legend, motion and export defaults, never colours. `ChartStyleProvider` sets them for a
  page or an app; the chart's own props still win, and reduced motion always wins. Registry item `chart-style`;
  docs page "Style presets" with all five side by side, a tone switch and copy as code.
- Palette tools (registry item `chart-palette`): import from shadcn/tweakcn CSS, Tailwind colour names or
  `@theme`, design tokens JSON (W3C, Figma variables, Tokens Studio) and hex/OKLCH lists; a generator from one brand
  colour; contrast checks against page and card background in light and dark; colour-vision checks (protanopia,
  deuteranopia, tritanopia) with suggested fixes. A stable colour per series name (registry item `series-colors`).
  Docs section "Bring your own palette" (Theming) with an interactive importer that outputs the CSS variables.
- Unit tests with `node --test` (`pnpm test`), also in CI.
- Export and share (`lib/chart-export.ts`, registry item `chart-export`): PNG (1080 px on the short side), SVG with
  every colour written in, CSV, copy to the clipboard; sizes "as shown", 1:1, 4:5, 9:16 and 16:9; light or dark
  whatever the page shows, read at export time; title, subtitle, legend, note and source on the picture; optional
  small credit. Docs page "Export and share".
- `ChartCard` (registry item `chart-card`): title, subtitle, source and note around any chart, toolbar, actions
  menu, data view as a table, loading, empty and error states; fixed-size downloads draw the chart again in that
  shape; `exportRef` for your own export buttons. Docs page "Chart Card".
- `ChartToolbar` (registry item `chart-toolbar`): download, copy, data view, full screen and reset, a keyboard
  toolbar (arrow keys, Home, End), `actions` to add or remove actions, every text replaceable. Docs page
  "Chart Toolbar".
- Data core in `lib/core/` (plain TypeScript, registry item `chart-core`): shared data types, a contract per chart
  (channels with accepted types and limits, settings, when to use and when to avoid with the alternative chart),
  JSON exports at `/schema/contracts.json` and `/schema/chart-props.schema.json`.
- Type detection for messy data: numbers as text with German or English separators, currencies, percentages,
  durations, many date formats, ids, postal codes, coordinates, countries and German states, yes/no words, ordinal
  scales; reasons in English and German. A CSV reader that never throws and names the broken line.
- Error catalogue: every problem has a code, a message for users, one for developers with a fix hint and a docs
  link, in English and German. Charts validate their props: an error replaces the chart with a plain message in
  the empty-state box, warnings go to the console in development. `ChartMessagesProvider` (language, app-wide
  overrides) and the `messages` prop per chart.
- Auto chart (`auto-chart` registry item): data or CSV in, the best chart out, with the reason and the other fits.
- Docs section "Data": Which chart when, Data types, Auto chart with a paste-your-CSV demo, Errors. Every chart
  page has "When to use", "When to avoid" and "Data it accepts", generated from the contracts.
- Public edge-case suite (`tests/edge-cases/`, run in CI) and the issue template "Edge case found".
- Chart skill: an installable agent skill (`skill/SKILL.md` plus references) on which chart when, data types and
  their detection, honest defaults, presets, every prop with minimal code per chart, and every error code with its
  fix. Generated from the contracts, the error catalogue, the presets and the registry (`pnpm agent:generate`); CI
  fails when it is stale (`pnpm agent:check`). Download as `/skill.zip` or raw files under `/skill/`, or install
  into `.claude/skills/charts/` with the registry item `chart-skill`.
- `/llms.txt` carries the decision rules of the chart skill, `/llms-full.txt` every file of it; `AGENTS.md` in the
  repository root for contributors' agents, generated from the same sources.
- Local CLI, no network and no key: `node scripts/chart.mjs detect|suggest data.csv` prints the column types and the
  ranked charts with props and reasons, `validate spec.json [--data data.csv]` checks a `{ chart, props }` spec and
  prints the catalogue errors (exit 1 when the chart cannot be drawn), `errors [CODE]` explains a code; `--json`,
  `--locale de`, `--intent`, `--schema`.
- MCP server for coding agents (`node scripts/mcp-server.mjs`, stdio, no network, no key; official TypeScript SDK):
  tools `list_charts`, `detect_types`, `suggest_chart` (props, config, reasons, when to avoid), `validate_props`
  (error codes with user and developer messages and fixes), `explain_chart`, `get_chart_docs` and `explain_error`,
  all on the data core. Docs page "MCP server" with setup for Claude Code, Cursor, VS Code and other clients.
  `suggestionConfig` in `lib/core/rank.ts` builds the `config` of a suggestion (shared with `AutoChart`).
- Twenty-two real open-data CSVs (statistics offices, city portals, US federal data; sources and licences in
  `tests/real-csv/SOURCES.md`) with the type an analyst expects per column; detection and ranking run on them in the
  tests (`node scripts/real-csv-report.mjs` prints precision per type).
- `Scrollytelling` (registry item `scrollytelling`): a story in steps around a sticky chart. A vertical stepper
  with numbers on a line that fills while reading, the step being read fully there and its neighbours fading;
  cards over the chart below a width of its own box; a stepper with buttons and instant states for reduced motion;
  deep links per step, every step one Tab stop, a live region for the active step. Each step switches the chart's
  props or data, or `chart={(state) => ...}` draws it. Docs page "Scrollytelling" with a seven-step story.
- `ChartDashboard` (registry item `chart-dashboard`): chart cards on a 12-column grid, drag by a handle and
  resize from the corner with the pointer or the arrow keys, the layout as versioned JSON (`parseLayout` reads it
  back), cards stacked in reading order below a width of its own box, a presentation mode with one card at a time.
  Own CSS grid, no grid library. Docs page "Dashboard" with three linked cards.
- Linked charts (registry item `chart-filter`): `ChartFilterProvider`, `useChartFilterProps`, `useFilteredRows`,
  `ChartFilterChips` with remove and reset, filters in the URL. Bar and pie charts take `onSelect` and `selected`
  (click, or Enter on the item the arrow keys point at; the rest fades).
- Deterministic animation core in `lib/core/motion/` (no React, no DOM): easing and spring helpers, timelines of
  states with holds and transitions, keyed marks that morph (enter, exit, numbers that count), SVG output. The
  same time always gives the same SVG; tests compare frames played forwards and backwards and export hashes.
- `MotionChart`, `useTimeline` and `TimelinePlayer`: frames drawn from states at any time, with play, pause,
  scrub and speed; with reduced motion the charts show the end state and never play by themselves. Registry
  items `motion-core` and `motion-chart`; docs section "Motion" in English and German.
- `BarRaceChart`: a ranked bar race over time or a size ladder, smallest first (`mode="ladder"`); one scale from
  zero for every step, only the leader in colour, values and years counting. `LineRaceChart`: lines that draw
  along time with name and value at the head. `TileMapChart`: a choropleth over time on a tile grid map with
  event notes, no map geometry needed. Registry items `bar-race-chart`, `line-race-chart`, `tile-map-chart`.
- Motion tokens in the style presets (`motion` in `ChartStyle`, `chartMotion(style)`): research does not move,
  business is calm, marketing overshoots a little with staggered marks, dashboard is quick; `tone` shifts them.
- Frames for video: `exportFrames` returns one standalone SVG per frame at exact frame times, `sceneStream` the
  same animation as JSON Lines of shapes; theme tokens resolve to plain colours, mixes are computed in oklab.
  No video encoding in this library.
- Scene streams name their fonts: the header's `fonts` lists every face the text nodes use, sorted, and tokens
  missing from a custom `colors` table fall back to the light theme in scenes and SVG frames (never a `var(...)`).
- Bar races and ladders in tall layouts (9:16): bars are capped at `maxBarHeight` (default 3 times `fontSize`) and
  stay centred in their rows; the value axis spaces its ticks by the width of their labels, so large numbers and
  large type no longer print over each other.
- `ChartToolbar` overflow menu: the toolbar measures the width of its container and moves the actions that do not
  fit into a "More actions" menu (three dots, icon and label) at the end. Actions take `priority` (download and data
  view stay longest; copy, reset and full screen go first) and `overflow: "auto" | "always" | "never"`; `menu` adds
  items of your own, `collapseBelow` (80 px) leaves only the menu. The menu button is part of the toolbar's arrow
  key navigation; the label `more` translates it. No layout jumps on resize, 44 px touch targets, menus without
  motion under reduced motion. `ChartCard` puts its `menu` into the same menu. Fit calculation in
  `lib/chart-toolbar-fit.ts` with tests; docs example with a resizable box (en, de).
- Gallery (`/gallery`): 30 charts on real, openly licensed data (NASA, NOAA, USGS, UN, Eurostat, Our World in
  Data, Wikipedia facts), each in its natural style preset, with source and licence on the chart and in
  `content/gallery/SOURCES.md`. Comparisons, rankings, smallest-first ladders, shares, distributions, before and
  after, and four makeovers of common chart mistakes shown next to the fix. Filters by chart type, question,
  data type (from the detection) and style, search in English and German, filter state in the address.
- Every gallery chart: one-click copy of its code, download in every export size (1:1, 4:5, 9:16, 16:9), a short
  "how to build this" in English and German, and "Remix": paste a CSV, the chart is set up for it, or the
  catalogue message says why it does not fit and the better chart is drawn. Share links keep a remix in the
  address (deflated, after `#remix=`), no server.
- Smooth, configurable races. `BarRaceChart` flows continuously by default: values and ranks interpolate between
  the data points with no pause, bars overtake mid-way, value labels count and the year counts along. New props
  `easing` (`"auto"`, linear when continuous), `rankTransition` (steps a swap takes) and `rankOvershoot`; a `hold`
  above 0 gives the stepped feel with ranks exact at every step. `LineRaceChart`: the head moves along the curve to
  the next point, `curve` (`"monotone"` default, `"linear"`, `"step"`), `yDomain` (`"fixed"`, `"grow"`, `"ease"`),
  names that glide past each other when lines cross, a leader colour that passes on gradually,
  `interpolation="precomputed"` (every frame at `fps` up front, the same frames as realtime) and `smoothing`.
  `TileMapChart` flows from year to year with `noteHold` at years with a new note. Core: `barRaceModel`,
  `barRaceFrameAt`, `lineRaceModel`, `lineRaceState`, `lineRaceStateFrame`, `precompute` and the smoothing
  helpers in `lib/core/motion/smooth.ts`; the named easing `ease`. Preset motion gains `flow`, `rankTransition`,
  `rankOvershoot` and `yDomain`: research steps without moves, business flows calmly, marketing overshoots on
  swaps, editorial holds, dashboard is quick. Docs: settings panels and props tables on the Bar Race, Line Race
  and Map over Time pages, stepped examples (en, de).
- Annotations on every chart: `annotations` takes points (a callout with a leader line), lines (a threshold, or an
  event with `axis: "index"`) and ranges (a band over a period or, with `axis: "value"`, over values), all in data
  coordinates. Callouts place themselves without covering each other or the data, also at 320 px; the layout is
  deterministic (`placeCallouts` in `lib/core/annotations.ts`, without React). Points sit on the top of a stack and
  on a second value axis where their series is drawn; pie charts take callouts on slices, radar charts on a series
  at a category. `highlight` keeps the named series (pie, radial: slices, rings) in colour and turns the rest grey.
  `insights` labels the maximum, minimum, biggest change and the point where one series overtakes another by itself,
  and gives way when there is no room. Docs page "Annotations" (en, de) with an example per chart.
- "Explain this chart": `explain(data, contract, props, options)` in `lib/core/explain.ts` writes one to three
  sentences in English or German from the numbers the chart draws (change and percent, peak and low, who ends
  highest and who overtook whom, highest and lowest bar and the ratio, shares, strongest axis, Pearson's r, the
  leader of a race, the top region of a map), with the chart's number format, and lists the facts behind them.
  Every chart, the motion charts included, uses it as its text alternative when it has no `description`, with the
  labels of its annotations; `showExplanation` shows it as a "How to read this" line under the chart. A highlighted
  series leads the text. `ChartExplanation` shows it anywhere. Registry item `chart-annotations`; `chart-core` exports
  both modules. Docs page "Explain this chart" (en, de); the chart skill knows annotations,
  `highlight`, `insights` and `showExplanation`, and the JSON Schema of the props describes them.
- Five new chart types, each with a contract, validation, skeleton shape, legend, export, keyboard and screen
  reader support, docs page with examples (en, de), edge-case fixtures and a gallery entry:
  `PictogramChart` (counts as icons, one icon per `unit`, rows in the manner of Isotype or one block for "3 in
  10", built-in or lucide icons), `SlopeChart` (two points per item, coloured by rise and fall, `highlight`,
  labels that never overlap), `DumbbellChart` (two dots per row, `sort`, `arrow`), `PyramidChart` (two groups
  back to back over ordered bands, `percent`, `order`) and `DivergingChart` (Likert scales around a centre line
  with a neutral level split in two, or one signed value coloured by sign). Pictogram, slope and dumbbell are
  plain SVG with a shared `chart-svg.tsx` (size, tooltip, arrow keys, live region); pyramid and diverging build
  on the Recharts bar chart.
- Auto-select suggests the new types on their own signals, with reasons: age bands with women and men (pyramid),
  two year or before/after columns (slope; dumbbell above 20 items), levels of an answer scale in English or
  German (diverging), one value with both signs (diverging), a few counts of people (pictogram, with a unit that
  keeps the icons countable). Classic data keeps its chart; the real-CSV report is unchanged.
- Error codes `CHART_E_TOO_FEW_SERIES` (a slope, dumbbell or pyramid with one value field) and
  `CHART_W_TOO_MANY_ICONS` (a pictogram over 200 icons); contracts can declare `minFields`, `positive` number
  settings and `maxUnits`.
- Backend data: a versioned chart payload (chart, encoding with the chart's own props, rows or columns, field
  meta with type, label, unit, number format and time step, the steps taken, count/sum/min/max/mean per measure),
  with a JSON Schema built from the contracts (`/schema/payload.v1.schema.json`). `buildPayload` in
  `lib/core/payload/` (framework-free) prepares raw rows: window with one point beyond each edge, calendar units,
  bins, aggregation (sum, mean, median, min, max, count, first, last), long-to-wide with "Others", top N with
  "Others", sorting and downsampling (LTTB, min-max, bucket means with a range band, stride). A million rows
  become a payload under 60 KB in about a third of a second.
- `useChartData(source)` (registry item `chart-data`): loads a payload from a URL, a function or an object, shows
  the loading skeleton and catalogue messages, and keeps long series in step with zoom and pan: debounced and
  cancelled requests for the visible window at the detail of the plot width, a cache that serves narrower windows
  from detailed answers, the old picture while a new one loads. Charts take an `issue` prop for problems found
  outside them. Error codes `DATA_E_PAYLOAD_INVALID`, `DATA_E_PAYLOAD_VERSION`, `DATA_E_PAYLOAD_FETCH`,
  `DATA_E_PAYLOAD_OPTION`.
- Python package in `python/` (pure Python, MIT, not published yet): the same payload from rows, columns, pandas,
  Polars and DuckDB, with models generated from the JSON Schema, export as JSON or Arrow IPC, and push-down for
  large tables (partial aggregates per group, M4 per bucket). Ten million rows in DuckDB become a 45 KB line in
  under half a second. Shared fixtures keep the TypeScript and Python output identical; a FastAPI example sits in
  `python/examples/`.
- Docs page "Backend data" with a live demo of two million readings generated in the browser; the agent skill
  explains the backend path (`references/backend-data.md`).
- `MapChart` (registry item `map-chart`): choropleth and point maps with real shapes of the world (Natural Earth
  1:50m, small countries included) and the states of Germany, Austria, Switzerland and the US. Place names in
  English or German, ISO codes and state codes join rows to shapes; the map is detected from the place column.
  Equal Earth, Albers USA or Mercator fitted to the box, `fit="auto"` zooms to the data, sequential classes in
  one theme colour, legend, hover and arrow-key tooltips, `onSelect`. Each map is its own file and loads only
  when drawn; the placeholder has the map's height before it loads. Docs page "Map" (en, de), four examples.
- Zoom on the line, area, bar (vertical) and composed charts: `zoom` adds a brush below the chart (drag the
  handles or the window, tap beside it) and zoom on the plot (Ctrl or Cmd and the wheel, a trackpad pinch, two
  fingers, + / - keys, 0 resets). Handles and window are keyboard sliders; every part is a 44 px touch target.
  Controlled with `domain` / `onDomainChange` (index values, `null` for all) or started with `defaultDomain`; a
  reset button next to the brush, or in the toolbar of a surrounding chart card. The loading placeholder keeps
  room for the brush. Window logic without React in `lib/chart-zoom.ts`; docs page "Zoom" (en/de).
- `SmallMultiples`: one small chart per group of a long table (`facet`), with the existing charts (`chart` or a
  `children` function), one shared value scale by default (`scales="independent"` for one each), one legend, the
  same height for every panel and a grid that drops to one column on a phone. `valueDomain` on the line, area,
  bar and composed charts fixes the value axis. Registry item `small-multiples`; docs page "Small multiples" (en/de).

- Timed annotations in the motion charts: `annotations` on `BarRaceChart`, `LineRaceChart`, `TileMapChart` and
  `MotionChart` show a label from one step to another (a note in the corner, an event line on the line race's
  time axis, a label at a bar, line head or tile). Part of every frame, so scrubbing and `exportFrames` show them.
  Core: `lib/core/motion/annotations.ts`.
- Beats: `barRaceBeats`, `ladderBeats`, `lineRaceBeats`, `tileMapBeats` list when steps start, bars land, bars
  overtake, the lead changes, annotations start and end and the animation ends, from the same timing as the
  frames (`timeAtPosition` inverts `positionAt`); `snapToBeat` for editors. The races mark leader changes and
  annotations on the scrubber (`beatMarkers`, `TimelinePlayer` `markers`) and report all beats with `onBeats`.
- `fit="fill"` and `insets` on the bar race (and `insets` on the line race): rows take a tall 9:16 frame's whole
  height with type that grows with them, and room stays free for a title and a closing text; also in the export.

### Changed
- Default chart palette "Vivid" for the docs, checked for lightness, chroma, color-vision deficiency and contrast
  in light and dark mode.
- Chart registry items now also install `chart-frame.tsx` and `chart-skeleton.tsx`, and depend on `utils`.
- Deploy workflow on the current major versions of its actions.
- An example is declared once, by its file in `components/examples/`: the list of examples is generated
  (`scripts/generate-examples.mjs`) and a docs page writes `<Example name="..." />` without an include.

### Fixed
- Timeline player texts follow the page language: `TimelinePlayerLabelsProvider` sets them for every player in the
  app, also inside races and tile maps; the German site uses it.
- Dumbbell: dots too close for an arrowhead get no arrow (it stuck out into the label), and two values that read the
  same get one label.
- Pictogram: a narrow chart puts fewer icons on a line (cells of at least 16 px) instead of shrinking them; the
  placeholder height follows the same steps in CSS.
- German explanations read right for plural labels ("Kosten", "Desktop und Mobil"): templates put the label before a
  noun ("Kosten: Anstieg von ...", "Höchster Wert: ...") instead of making it the subject of a singular verb.
- CSV reader: title, licence and `#` comment lines above the header (as statistics offices write them) are skipped
  and reported as `DATA_I_CSV_LINES_SKIPPED`, instead of becoming the header.
- Type detection on real files: "Not Available", "not applicable" and Eurostat's `:` count as empty; values with a
  statistics flag (`1047148.0 p`) are numbers; `202601` in a month column is a month; "pirate" or "corporate" in a
  name no longer means a rate; a change in percent below zero stays percent; pence and cents are money; footnote
  numbers are codes.
- Auto-select: the series are the amounts, not codes, sort keys or date parts written as numbers; a table with one
  column per year or quarter gets bars of the latest instead of a scatter of two years; no line over a single date;
  bars plus a line only for two different units, and lower for repeated points in time.
- Type detection: German thousands with two or more dots (`3.685.265`) are numbers, not version numbers; decades
  (`1880s`, `1990er`, `1990er Jahre`) are ordered levels, not durations in seconds.
- Auto-select: data with numbers but a single row says so with its own code `DATA_E_TOO_FEW_ROWS` (en, de), instead
  of asking for a column with numbers.
- `AutoChart` and the gallery remix rename column names with spaces, dots or umlauts to safe config keys
  (`safeFields` in `lib/core/keys.ts`) and keep the names as labels, so those series no longer draw black.
- Legends wrap onto more lines in a narrow card and cut a long label with an ellipsis, with the full text in its
  title (`ChartLegendList`).
- A mouse click on a chart no longer leaves a focus outline around the plot; the keyboard focus ring stays.
- Tooltip titles show the category label from the config or from `indexFormatter` (for example a translation),
  not the raw category.
- The total in the middle of a donut is rounded (100, not 99.99999999999999).
- `AutoChart` labels a time axis by its granularity (2026, 2026 Q1, Mar 2026) instead of ISO dates.
- Docs at 320 px: the previous/next buttons, long German titles and long inline code no longer push the page
  sideways.
- Tile map: a long note wraps onto two lines instead of running past a narrow chart.
- German pages: the gallery charts, their makeover "before" charts and the motion examples show German titles,
  subtitles, notes, sources, labels, category names, map notes, player buttons and number formats; the example
  files people copy stay English and the numbers stay as they are.
- The data editor under an example shows years, ids and codes as written ("1958", not "1.958"), using the
  detected data type; real quantities keep the grouping of the language.
- Scrolling tables (data docs, Markdown tables, detected columns), the gallery code box and the chart card's data
  view are reachable with Tab and named for screen readers, with a focus ring for keyboard focus only; the data
  view scrolls both ways in one box.
- A legend that wraps onto several lines in a narrow card no longer squeezes the plot flat: the chart grows to the
  legend plus a least plot height.
- The pictogram, slope, dumbbell, pyramid and diverging charts take `annotations`, `insights` and the shared
  `highlight` like the other charts (which kinds fit each chart: docs page "Annotations"); a highlighted row leads
  the explanation, and slope's `highlight` takes one item as well as a list.
- Exported pictures keep legend icons, so the pictogram's key ("= 100 million people") is in the PNG and SVG.
- Diverging and pyramid charts label every row in a narrow card: names are cut to the axis width (the tooltip
  shows them whole) and the plot grows with the number of rows. Pictogram and dumbbell names no longer run past
  the left edge at 390 px.
- German pages: the plain docs examples (Desktop/Mobil, months, the chart card, export and toolbar demos) show
  German texts and labels, every chart on the site follows the page language (explanations and insight labels in
  German, with German series names), and the screen-reader texts of the races, the tile map and the charts'
  accessible names are German ("führt mit", "von 27 mit Wert", "Balkendiagramm").
- The chart card's data view formats each column by its detected type, like the data editor: years, ids and
  codes as written ("1958"), amounts with the grouping of the language.
