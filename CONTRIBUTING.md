# Contributing

Thanks for your interest. This project is built in public and is still early: APIs and names will change.
Issues with ideas, bugs and chart wishes are very welcome; for larger pull requests please open an issue first.

## Setup

```bash
pnpm install
pnpm dev             # site on http://localhost:3000
```

## Before opening a pull request

```bash
pnpm lint
pnpm types:check
pnpm build           # builds the registry (public/r) and the static site (out)
pnpm registry:check  # every registry item ships or depends on what it imports
pnpm registry:install-check  # slow: installs every item with the shadcn CLI into a fresh Next.js app and builds it
```

## Adding a chart

1. The component in `components/charts/` (takes `data` and `config`, uses the theme tokens, works in light and dark).
2. Its examples in `components/examples/`, one file each (`<chart>-chart-<name>.tsx`, exporting one component and
   its `sample` rows). The file is the only place an example is declared; a docs page shows it with
   `<Example name="bar-chart-stacked" />` (live chart and the code of the file).
3. An item in `registry.json` and an entry in `lib/charts.tsx`.
4. A docs page in `content/docs/charts/` (English `.mdx`, German `.de.mdx`).

## Conventions

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:` ...).
- Only code under MIT-compatible licences; credit third-party code in [NOTICE.md](NOTICE.md).
- Charts should be readable by default: axis titles and units, a zero baseline for bars, no 3D.
- By contributing you agree that your contribution is released under the [MIT licence](LICENSE).

## Edge cases and error messages

Every awkward input we know of is a fixture in `tests/edge-cases/<chart>.json`: the props, and the error codes the
validation must report for them. To add one, append a case to the file of the chart and run `pnpm test`. JSON has
no `NaN` or `Infinity`; write `{ "$number": "NaN" }`. Error codes and their messages live in one place,
`lib/core/catalogue.ts`, in English and German; the docs page "Errors" lists them all.
