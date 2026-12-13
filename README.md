# charts

Beautiful, responsive charts that you install into your own project, the way you install shadcn/ui components.
Give it your data and it picks a fitting chart, explains why, and draws it in your brand, in light and dark mode,
on every screen size.

> Status: early work in progress. Not published yet; APIs will change. The working name may change before the
> first release.

## Why

Most chart libraries make you choose: easy but rigid (dashboards, BI tools, basic React wrappers) or powerful but
hard to style and awkward on the web. We want both: marketing-grade looks out of the box, full control when you
need it, and a data path that scales from a CSV in the browser to millions of rows prepared on a server.

## What it will do

- **Install like shadcn/ui.** Components are copied into your project through a registry and the shadcn CLI, so
  you own the code and can change anything.
- **Charts only.** Lines, areas, bars, scatter, distributions, heatmaps, maps, flows, hierarchies, timelines and
  more. For tables and data grids use a dedicated grid component.
- **Smart chart selection.** Detects column types from raw data (numbers as text, currencies, percentages, dates in
  many formats, IDs, postal codes, coordinates, ordinal scales) and ranks fitting charts with a reason for each.
- **Typed chart contracts.** Every chart declares its data channels and the data types each channel accepts, so
  invalid encodings fail with a message that says how to fix them.
- **Responsive by design.** Labels, legends, ticks and layout adapt to the container width, not to the window.
- **Theming that does not hurt.** Uses your shadcn CSS variables by default (themes from shadcn theme editors
  work as is). Import palettes from Tailwind, design-token JSON (Figma variables) or plain colour lists, generate
  a full palette from one brand colour, with contrast and colour-vision checks. Dark and light mode switch
  automatically.
- **Hooks and interactivity.** Headless hooks for hover, zoom, selection and linked filtering across charts;
  legends you can replace completely.
- **Full stack.** Build the chart data on the server (TypeScript or Python) and send a compact, ready-to-render
  payload; zoom and filter fetch the right level of detail for the visible window.
- **Scrollytelling and motion.** Step-driven stories with smooth transitions between chart states, and
  deterministic animation so any chart can be exported as a video.
- **Works well with AI agents.** One strict, documented JSON spec with a schema, clear error messages, and
  deterministic rendering.
- **Accessible.** Keyboard navigation, screen-reader summaries, a data table alternative for every chart,
  reduced-motion support.

## Getting started

The first version offers the basic chart types (area, bar, line, pie, radar, radial, composed, scatter), built on
Recharts and the shadcn/ui chart component. Each is one component that takes your data and a config. Add one with the shadcn CLI:

```bash
npx shadcn@latest add https://joulesspace.github.io/charts/r/area-chart.json
# or every chart at once
npx shadcn@latest add https://joulesspace.github.io/charts/r/all.json
```

Docs and live examples: https://joulesspace.github.io/charts

## Development

The repository is the docs site and the component registry in one Next.js app, set up like shadcn/ui.

```bash
pnpm install
pnpm dev             # site on http://localhost:3000
pnpm build           # builds the registry (public/r) and the static site (out)
pnpm start           # serves the static build
```

| Path | What |
|---|---|
| `components/charts/` | the chart components users install |
| `components/examples/` | one file per example shown in the docs, each copyable on its own |
| `registry.json` | the registry index, built into `public/r/` by `shadcn build` |
| `lib/charts.tsx`, `lib/examples.tsx` | lists of the charts and examples shown on the site |
| `content/docs/` | the documentation (MDX) |
| `app/`, `components/` | the site (Next.js, Fumadocs, shadcn/ui) |

To add a chart: add the component to `components/charts/`, its examples to `components/examples/` and
`lib/examples.tsx`, an item to `registry.json`, an entry to `lib/charts.tsx` and a page to
`content/docs/charts/`.

The site is deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

## Contributing

The project is not open for contributions yet. Once it is public, issues and pull requests are welcome.

## Licence

MIT, see [LICENSE](LICENSE). Third-party code: [NOTICE.md](NOTICE.md).
