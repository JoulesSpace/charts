# charts

[![Deploy](https://github.com/JoulesSpace/charts/actions/workflows/deploy.yml/badge.svg)](https://github.com/JoulesSpace/charts/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Docs](https://img.shields.io/badge/docs-joulesspace.github.io%2Fcharts-black.svg)](https://joulesspace.github.io/charts/)
[![Views](https://hits.sh/github.com/JoulesSpace/charts.svg?label=views)](https://hits.sh/github.com/JoulesSpace/charts/)
[![shadcn registry](https://img.shields.io/badge/shadcn-registry-black.svg)](https://joulesspace.github.io/charts/r/registry.json)

Beautiful, responsive charts that you install into your own project, the way you install shadcn/ui components.
Give it your data and it picks a fitting chart, explains why, and draws it in your brand, in light and dark mode,
on every screen size.

<p align="center"><img src=".github/assets/home-loop.gif" alt="The charts home page in a loop: example data and colour theme change, dark mode and back" width="880"></p>

> Status: early work in progress, built in public. APIs will change, and the working name may change before the
> first release. Changes: [CHANGELOG.md](CHANGELOG.md).

## Why

Most chart libraries make you choose. Easy, but your creativity feels locked out. Or powerful, but you end up
telling design that this won't be possible, testing every chart by hand because there is no real error handling,
finding out which edge cases crash it, and guessing how it is supposed to work with big data. And if it is so
powerful, why do you need so much custom code? And why is it so ugly?

And most importantly: when should I use which chart? Why can't I just drop my data in and, bam, it's there? There
must be rules. There are, and this library knows them: it detects your data types, picks a fitting chart and tells
you why.

So you do not just get a chart library, you get one that comes with rules that are easy to follow: part chart
library, part chart skill, for you and for your coding agent.

We want both: marketing-grade looks out of the box, full control when you need it, and a data path that fits the
tiny data sets as well as the big chunks that come in millions: a CSV in the browser, or millions of rows prepared
on a server.

And then there are all the small things that turn a chart from merely beautiful into a story people understand.
The moment it just clicks: aha! That is what we are building for:

- **Stories on scroll:** charts that change as the reader scrolls.
- **Videos in a few clicks:** turn a chart and its changes into a short video.
- **Agent-ready:** your coding agent knows which chart fits which data, and why.
- **Data types made visible:** see how your data types shape the chart, which types exist and how they are detected.
- **Presets instead of settings:** research, business or marketing in one prop, not fifty options.
- **One chart, many places:** the same chart in your product and on your website, playful in one, with error bars
  in the other.
- **Responsive for real:** usually you make charts responsive outside the library, and wow, is that annoying.
  Here the chart adapts its content, not just its size: on a big desktop a pie can show 20 segments (the rest become
  "Others"); on a phone, where you tap with your thumb, it shows 5, or turns into a single percentage when the screen
  gets really tiny. A Sankey with two hundred flows stops after three levels, and you drill into the rest with one
  tap of a big chunky thumb.
- **Batteries included:** why is the toolbar, the chart card and the dashboard grid always somewhere else, so you
  have to think about them every time you want a chart? They belong together, so they come with it: a chart card
  with title, toolbar (download, full screen, data view, filters) and a dashboard grid to arrange your cards. Very
  comfy, headache-free. Data is hard enough; focus on your data, we take care of the charts.
- **Your brand everywhere:** your theme tokens drive every chart, in light and dark.
- **Errors that help:** messages that explain how to use the chart instead of "oops, something went wrong", and
  every user-facing message can be rewritten. We test the edge cases for you (and find the new ones together), so you
  do not have to. Welcome to a chart library with user- and developer-facing error messages built in.

We love data, and even more when it is shown in meaningful charts. We have been passionate about chart libraries
forever, and now we are finally building our own. Exciting times!

## What it will do

When we look at how chart libraries work together with a backend: mostly not very well. So we optimise for the
collaboration between backend, frontend and design first, then for modern work with agentic coding, and of course
for big, big data, because go big or go home. And all of it should stay easy to use, without confusing our agents
(or us). So this is what it will do, and where we are heading, at the speed of tokens per second.

- **Install like shadcn/ui.** Components are copied into your project through a registry and the shadcn CLI, so
  you own the code and can change anything.
- **Charts and everything around them.** Lines, areas, bars, scatter, distributions, heatmaps, maps, flows,
  hierarchies, timelines and more, plus the chart card, toolbar and dashboard grid they live in. For tables and data
  grids use a dedicated grid component.
- **Smart chart selection.** Detects column types from raw data (numbers as text, currencies, percentages, dates in
  many formats, IDs, postal codes, coordinates, ordinal scales) and ranks fitting charts with a reason for each.
- **Typed chart contracts.** Every chart declares its data channels and the data types each channel accepts, so
  invalid encodings fail with a message that says how to fix them.
- **Responsive by design.** Labels, legends, ticks and layout adapt to the container width, not to the window, and
  so does the content: fewer segments or levels on small screens (the rest grouped or one tap away), a simpler chart
  type when space runs out, and touch targets sized for thumbs.
- **Theming that does not hurt.** Uses your shadcn CSS variables by default (themes from shadcn theme editors
  work as is). Import palettes from Tailwind, design-token JSON (Figma variables) or plain colour lists, generate
  a full palette from one brand colour, with contrast and colour-vision checks. Dark and light mode switch
  automatically.
- **Hooks and interactivity.** Headless hooks for hover, zoom, selection and linked filtering across charts;
  legends you can replace completely.
- **Full stack.** Build the chart data on the server (TypeScript or Python) and send a compact, ready-to-render
  payload; zoom and filter fetch the right level of detail for the visible window.
- **Style presets.** `preset="research" | "business" | "marketing" | ...` and a tone (serious to playful) set
  typography, grid, density, number formats, annotations and motion in one go, on top of any palette; playful looks
  such as hand-drawn and pixel come later.
- **Helpful error catalogue.** Every problem has a code, a message for developers with a fix hint and a message for
  your users; override any message per app and filter them per chart type.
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
| `components/examples/` | one file per example shown in the docs, each copyable on its own; the file declares it |
| `registry.json` | the registry index, built into `public/r/` by `shadcn build` |
| `lib/charts.tsx` | the list of charts shown on the site (the list of examples is generated from the files) |
| `content/docs/` | the documentation (MDX) |
| `app/`, `components/` | the site (Next.js, Fumadocs, shadcn/ui) |

To add a chart: add the component to `components/charts/`, its examples to `components/examples/` (one file
each, shown in a page with `<Example name="..." />`), an item to `registry.json`, an entry to `lib/charts.tsx` and a page to
`content/docs/charts/`.

The site is deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

## Contributing

Built in public: issues and ideas are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Citing

If you use this work, citation metadata is in [CITATION.cff](CITATION.cff) (GitHub shows it as "Cite this repository").

## Licence

MIT, see [LICENSE](LICENSE). Third-party code: [NOTICE.md](NOTICE.md).
