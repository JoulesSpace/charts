/**
 * Awkward data every chart must survive: no rows, one row, all values equal, values below zero, missing values and
 * long labels. The docs show them on the "Titles and sources" page; tests can reuse the same set. All values are
 * made up.
 */

export type FixtureCase = "empty" | "single" | "equal" | "negative" | "missing" | "long"
/** The awkward cases plus ordinary data to compare them with. */
export type FixtureSet = FixtureCase | "regular"

export const fixtureCases: { id: FixtureCase; en: string; de: string }[] = [
  { id: "empty", en: "No rows", de: "Keine Zeilen" },
  { id: "single", en: "One row", de: "Eine Zeile" },
  { id: "equal", en: "All equal", de: "Alle gleich" },
  { id: "negative", en: "Below zero", de: "Unter null" },
  { id: "missing", en: "Missing values", de: "Fehlende Werte" },
  { id: "long", en: "Long labels", de: "Lange Beschriftungen" },
]

type Row = { label: string; a: number | null; b: number | null }

/** Rows for the charts with an index axis (area, bar, line, radar, composed): two series, `a` and `b`. */
export const seriesFixtures: Record<FixtureSet, Row[]> = {
  regular: [
    { label: "Q1", a: 32, b: 24 },
    { label: "Q2", a: 41, b: 38 },
    { label: "Q3", a: 37, b: 45 },
    { label: "Q4", a: 52, b: 49 },
    { label: "Q5", a: 48, b: 57 },
  ],
  empty: [],
  single: [{ label: "Q1", a: 42, b: 30 }],
  equal: [
    { label: "Q1", a: 50, b: 50 },
    { label: "Q2", a: 50, b: 50 },
    { label: "Q3", a: 50, b: 50 },
    { label: "Q4", a: 50, b: 50 },
  ],
  negative: [
    { label: "Q1", a: 24, b: -8 },
    { label: "Q2", a: -12, b: 6 },
    { label: "Q3", a: 18, b: -16 },
    { label: "Q4", a: 30, b: 10 },
    { label: "Q5", a: -6, b: 14 },
  ],
  missing: [
    { label: "Q1", a: 20, b: 12 },
    { label: "Q2", a: Number.NaN, b: 18 },
    { label: "Q3", a: 34, b: null },
    { label: "Q4", a: null, b: 26 },
    { label: "Q5", a: 41, b: 30 },
  ],
  long: [
    { label: "Customer success and onboarding", a: 34, b: 20 },
    { label: "Research and development", a: 52, b: 41 },
    { label: "Facilities, travel and events", a: 18, b: 27 },
    { label: "Marketing and communications", a: 45, b: 38 },
  ],
}

type Slice = { name: string; value: number | null }

/** Rows for pie and radial charts. */
export const sliceFixtures: Record<FixtureSet, Slice[]> = {
  regular: [
    { name: "North", value: 38 },
    { name: "East", value: 27 },
    { name: "South", value: 21 },
    { name: "West", value: 14 },
  ],
  empty: [],
  single: [{ name: "Only", value: 100 }],
  equal: [
    { name: "North", value: 25 },
    { name: "East", value: 25 },
    { name: "South", value: 25 },
    { name: "West", value: 25 },
  ],
  negative: [
    { name: "North", value: 40 },
    { name: "East", value: -15 },
    { name: "South", value: 25 },
    { name: "West", value: 0 },
  ],
  missing: [
    { name: "North", value: 40 },
    { name: "East", value: Number.NaN },
    { name: "South", value: null },
    { name: "West", value: 20 },
  ],
  long: [
    { name: "Customer success and onboarding", value: 30 },
    { name: "Research and development", value: 45 },
    { name: "Facilities, travel and events", value: 25 },
  ],
}

type Point = { x: number | null; y: number | null }

/** Rows for scatter charts. */
export const pointFixtures: Record<FixtureSet, Point[]> = {
  regular: [
    { x: 1, y: 3 },
    { x: 2, y: 5 },
    { x: 3, y: 4 },
    { x: 4, y: 7 },
    { x: 5, y: 6 },
    { x: 6, y: 9 },
    { x: 7, y: 8 },
  ],
  empty: [],
  single: [{ x: 4, y: 12 }],
  equal: [
    { x: 5, y: 5 },
    { x: 5, y: 5 },
    { x: 5, y: 5 },
  ],
  negative: [
    { x: -8, y: 4 },
    { x: -3, y: -6 },
    { x: 2, y: 3 },
    { x: 6, y: -2 },
    { x: 9, y: 7 },
  ],
  missing: [
    { x: 1, y: 2 },
    { x: Number.NaN, y: 4 },
    { x: 3, y: null },
    { x: 4, y: 5 },
    { x: 6, y: 3 },
  ],
  long: [
    { x: 1200, y: 34000 },
    { x: 2400, y: 51000 },
    { x: 3600, y: 47000 },
    { x: 4800, y: 72000 },
  ],
}
