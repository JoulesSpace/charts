# Install

The charts are shadcn/ui registry items: the CLI copies their source into the project (`components/charts/`,
`lib/core/`), so the project owns the code. Generated from `registry.json`.

1. The project needs shadcn/ui: without a `components.json`, run `npx shadcn@latest init`.
2. Add one chart: `npx shadcn@latest add https://joulesspace.github.io/charts/r/bar-chart.json`.
3. Or every chart at once: `npx shadcn@latest add https://joulesspace.github.io/charts/r/all.json`.
4. Import from `@/components/charts/<item>` and pass the data as props.

| Item | What it is | URL |
| --- | --- | --- |
| `area-chart` | A trend over time, with the volume filled. | https://joulesspace.github.io/charts/r/area-chart.json |
| `bar-chart` | Compare values across categories. | https://joulesspace.github.io/charts/r/bar-chart.json |
| `line-chart` | A trend over time. | https://joulesspace.github.io/charts/r/line-chart.json |
| `pie-chart` | Parts of a whole. | https://joulesspace.github.io/charts/r/pie-chart.json |
| `radar-chart` | Compare items across several dimensions. | https://joulesspace.github.io/charts/r/radar-chart.json |
| `radial-chart` | Values as rings, for progress and parts of a whole. | https://joulesspace.github.io/charts/r/radial-chart.json |
| `composed-chart` | Bars, lines and areas in one chart. | https://joulesspace.github.io/charts/r/composed-chart.json |
| `scatter-chart` | The relation between two numbers. | https://joulesspace.github.io/charts/r/scatter-chart.json |
| `pictogram-chart` | Counts as rows of icons, one icon per unit. | https://joulesspace.github.io/charts/r/pictogram-chart.json |
| `slope-chart` | The change between two points for many items, one line each. | https://joulesspace.github.io/charts/r/slope-chart.json |
| `dumbbell-chart` | The gap between two values per item: two dots joined by a line. | https://joulesspace.github.io/charts/r/dumbbell-chart.json |
| `pyramid-chart` | Two groups back to back over ordered bands, such as women and men by age. | https://joulesspace.github.io/charts/r/pyramid-chart.json |
| `diverging-chart` | Bars that grow both ways from a centre line: answers on a scale, or gains and losses. | https://joulesspace.github.io/charts/r/diverging-chart.json |
| `map-chart` | Choropleth and point maps with real shapes: the world, the states of Germany, Austria, Switzerland and the US. Shapes load per map. | https://joulesspace.github.io/charts/r/map-chart.json |
| `small-multiples` | One small chart per group of a long table: shared scale, one legend, a responsive grid. | https://joulesspace.github.io/charts/r/small-multiples.json |
| `chart-skeleton` | A loading placeholder in the shape of the chart that is about to appear. | https://joulesspace.github.io/charts/r/chart-skeleton.json |
| `chart-export` | Export a chart as PNG or SVG in four sizes, its data as CSV, or copy it to the clipboard. | https://joulesspace.github.io/charts/r/chart-export.json |
| `chart-toolbar` | Download, copy, data view, full screen and reset for a chart, reachable with the keyboard. | https://joulesspace.github.io/charts/r/chart-toolbar.json |
| `chart-card` | A card around a chart: title, source, toolbar, data view and the loading, empty and error states. | https://joulesspace.github.io/charts/r/chart-card.json |
| `scrollytelling` | A story in steps around a sticky chart: vertical stepper, slide-like steps, cards on phones, a stepper with buttons for reduced motion, deep links. | https://joulesspace.github.io/charts/r/scrollytelling.json |
| `chart-filter` | One filter for several charts: a click on a bar or slice filters the others, with filter chips and the state in the URL. | https://joulesspace.github.io/charts/r/chart-filter.json |
| `chart-dashboard` | Chart cards on a grid: drag and resize with pointer or keyboard, saved layout as JSON, stacked on phones, presentation mode, linked filters. | https://joulesspace.github.io/charts/r/chart-dashboard.json |
| `all` | Every chart of the registry in one install. | https://joulesspace.github.io/charts/r/all.json |
| `chart-style` | Style presets for every chart: research, business, marketing, editorial and dashboard, each serious, neutral or playful. ChartStyleProvider sets them for a page or an app. | https://joulesspace.github.io/charts/r/chart-style.json |
| `chart-annotations` | Callouts with leader lines, threshold and event lines, bands, automatic insight labels and a plain-language explanation generated from the data; ChartExplanation shows it anywhere. | https://joulesspace.github.io/charts/r/chart-annotations.json |
| `chart-palette` | Import a palette from shadcn CSS, Tailwind names, design tokens or a colour list; generate one from a brand colour; check contrast and colour-vision deficiencies. | https://joulesspace.github.io/charts/r/chart-palette.json |
| `series-colors` | A stable chart colour per series name, the same in every chart. | https://joulesspace.github.io/charts/r/series-colors.json |
| `chart-core` | Data types, chart contracts, type detection, CSV reader, validation, error catalogue, auto-select and the chart payload builder, without React. | https://joulesspace.github.io/charts/r/chart-core.json |
| `chart-data` | Chart payloads for large data: a builder that aggregates, bins, keeps the top N and downsamples on a server, and useChartData, which loads a payload and fetches the visible window on zoom. | https://joulesspace.github.io/charts/r/chart-data.json |
| `auto-chart` | Data in, the best chart out, with the reason shown. | https://joulesspace.github.io/charts/r/auto-chart.json |
| `chart-skill` | An agent skill for Claude Code and other coding agents: which chart when, data types, presets, every prop and every error code. | https://joulesspace.github.io/charts/r/chart-skill.json |
| `motion-core` | Deterministic animation without React: easing and springs, timelines with holds and transitions, keyed marks that morph, SVG frames, bar and line races, tile maps over time, and frame export for video. | https://joulesspace.github.io/charts/r/motion-core.json |
| `motion-chart` | Draws frames of keyed marks as SVG at any time, with useTimeline (play, pause, scrub, speed, reduced motion) and the TimelinePlayer controls. | https://joulesspace.github.io/charts/r/motion-chart.json |
| `bar-race-chart` | A bar chart race over time or a size ladder, smallest first: one scale from zero, the leader highlighted, values counting. | https://joulesspace.github.io/charts/r/bar-race-chart.json |
| `line-race-chart` | Lines that draw along time with name and value at the head, the leader highlighted. | https://joulesspace.github.io/charts/r/line-race-chart.json |
| `tile-map-chart` | A choropleth over time on a tile grid map, with a note for what happened; no map geometry needed. | https://joulesspace.github.io/charts/r/tile-map-chart.json |

## This skill

- Claude Code: copy the folder into `.claude/skills/charts/` of the project (or `~/.claude/skills/charts/` for all projects),
  or run `npx shadcn@latest add https://joulesspace.github.io/charts/r/chart-skill.json`, which writes it there.
- Download: https://joulesspace.github.io/charts/skill.zip, or the raw files under https://joulesspace.github.io/charts/skill/SKILL.md.
- Other agents (Codex, Cursor, Copilot, Gemini): point them at `SKILL.md` from their rules file
  (`AGENTS.md`, `.cursor/rules`), or give them https://joulesspace.github.io/charts/llms.txt.

Source: https://github.com/JoulesSpace/charts
