# Third-party notices

This project is MIT licensed (see [LICENSE](LICENSE)) and includes code from these MIT licensed projects:

- **shadcn/ui** (https://github.com/shadcn-ui/ui), Copyright (c) 2023 shadcn. The components in
  `components/ui/` and the chart color presets in `lib/chart-presets.ts` come from shadcn/ui.
- **Fumadocs** (https://github.com/fuma-nama/fumadocs), Copyright (c) Fuma Nama. The docs site started from the
  Fumadocs Next.js template.
- **tablecn** (https://github.com/sadmann7/tablecn), Copyright (c) 2024 Sadman Sakib. The data grid in
  `components/data-grid/`, the data table in `components/data-table/`, their hooks and helpers (`hooks/`,
  `lib/data-grid-*.ts`, `lib/data-table-*.ts`, `lib/format.ts`) and
  `components/ui/{direction,faceted,sortable}.tsx` come from tablecn.

## Packages the map chart uses

- **d3-geo** (https://github.com/d3/d3-geo), Copyright 2010-2026 Mike Bostock, ISC licence: projections and SVG
  paths of the map chart.
- **topojson-client** (https://github.com/topojson/topojson-client), Copyright 2012-2019 Michael Bostock, ISC
  licence: reads the map shapes. `topojson-server` and `topojson-simplify` (same author, ISC) build them
  (`scripts/build-geo.mjs`, not shipped).

## Map shapes

- The shapes in `lib/geo/` (countries of the world; states of Germany, Austria, Switzerland and the US) are made
  from **Natural Earth** (https://www.naturalearthdata.com), "Admin 0 - Countries" 1:50m and "Admin 1 - States,
  Provinces" 1:10m, public domain; simplified with `scripts/build-geo.mjs`. Borders follow Natural Earth's de facto
  view.

## Data in the examples

- Diameters of the planets: NASA Planetary Fact Sheet (https://nssdc.gsfc.nasa.gov/planetary/factsheet/),
  public domain.
- Years of joining the European Communities and the EU: European Union, "EU countries"
  (https://european-union.europa.eu/principles-countries-history/eu-countries_en), (c) European Union, reuse
  under CC BY 4.0. The tile grid of Europe is our own.
- Life expectancy at birth by country, 2023: World Bank, World Development Indicators, indicator SP.DYN.LE00.IN
  (https://data.worldbank.org/indicator/SP.DYN.LE00.IN), CC BY 4.0.
- All other example data is made up.
