"use client"

import { TileMapChart, type Tile, type TileMapChartProps } from "@/components/charts/tile-map-chart"

// years of joining the European Communities / EU, and leaving (europa.eu, "EU countries"); the tile grid is our own
const joined: Record<string, number> = {
  BE: 1958, DE: 1958, FR: 1958, IT: 1958, LU: 1958, NL: 1958,
  DK: 1973, IE: 1973, GB: 1973,
  GR: 1981,
  ES: 1986, PT: 1986,
  AT: 1995, FI: 1995, SE: 1995,
  CY: 2004, CZ: 2004, EE: 2004, HU: 2004, LV: 2004, LT: 2004, MT: 2004, PL: 2004, SK: 2004, SI: 2004,
  BG: 2007, RO: 2007,
  HR: 2013,
}
const left: Record<string, number> = { GB: 2020 }

const events: Record<number, string> = {
  1958: "Six countries found the European Economic Community",
  1973: "Denmark, Ireland and the United Kingdom join",
  1981: "Greece joins",
  1986: "Spain and Portugal join",
  1993: "The European Union is founded",
  1995: "Austria, Finland and Sweden join",
  2004: "Ten countries join at once",
  2007: "Bulgaria and Romania join",
  2013: "Croatia joins",
  2020: "The United Kingdom leaves",
}

export const tiles: Tile[] = [
  { key: "IS", col: 0, row: 0 }, { key: "NO", col: 4, row: 0 }, { key: "SE", col: 5, row: 0 }, { key: "FI", col: 6, row: 0 },
  { key: "IE", col: 0, row: 1 }, { key: "GB", col: 1, row: 1 }, { key: "DK", col: 4, row: 1 }, { key: "EE", col: 6, row: 1 },
  { key: "NL", col: 3, row: 2 }, { key: "DE", col: 4, row: 2 }, { key: "PL", col: 5, row: 2 }, { key: "LV", col: 6, row: 2 },
  { key: "BE", col: 2, row: 3 }, { key: "LU", col: 3, row: 3 }, { key: "CZ", col: 4, row: 3 }, { key: "SK", col: 5, row: 3 }, { key: "LT", col: 6, row: 3 },
  { key: "PT", col: 0, row: 4 }, { key: "ES", col: 1, row: 4 }, { key: "FR", col: 2, row: 4 }, { key: "CH", col: 3, row: 4 }, { key: "AT", col: 4, row: 4 }, { key: "HU", col: 5, row: 4 }, { key: "RO", col: 6, row: 4 },
  { key: "IT", col: 3, row: 5 }, { key: "SI", col: 4, row: 5 }, { key: "HR", col: 5, row: 5 }, { key: "BG", col: 6, row: 5 },
  { key: "MT", col: 3, row: 6 }, { key: "GR", col: 6, row: 6 }, { key: "CY", col: 7, row: 6 },
]

/** The most recent event, shown for three years. */
const noteOf = (year: number) => [year, year - 1, year - 2].map((y) => events[y]).find(Boolean) ?? ""

export const sample = Array.from({ length: 2025 - 1958 + 1 }, (_, offset) => {
  const year = 1958 + offset
  const row: Record<string, number | string | null> = { year, event: noteOf(year) }
  for (const tile of tiles) {
    const start = joined[tile.key]
    const end = left[tile.key]
    row[tile.key] = start && year >= start && !(end && year >= end) ? year - start + 1 : null
  }
  return row
})

type Row = (typeof sample)[number]

/** A choropleth over time on a tile grid: years as a member, every year from 1958, with what happened. */
export function TileMapDemo({ data = sample, ...props }: Partial<TileMapChartProps<Row>>) {
  return (
    <TileMapChart
      tiles={tiles}
      data={data}
      index="year"
      note="event"
      legend={{ title: "Years as a member", empty: "Not a member" }}
      title="From six founders to 27 members"
      subtitle="Members of the European Communities and the EU, every year since 1958"
      source="Source: European Union, EU countries and their dates of joining (europa.eu); tile grid our own"
      {...props}
    />
  )
}
