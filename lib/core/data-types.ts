/**
 * The shared data types of the chart library. The type detection returns them, the chart contracts accept them,
 * the docs list them. Plain TypeScript without React or the DOM, so this folder can become its own package.
 *
 * A one-line schema can set the type of any column: `{ revenue: "currency:EUR", month: "temporal:month" }`.
 */

/** Text in both languages of the library. */
export type Localized = { en: string; de: string }
export type Locale = keyof Localized
export const LOCALES: readonly Locale[] = ["en", "de"]

/** The semantic type of a column. */
export const DATA_TYPES = [
  "quantitative",
  "currency",
  "percent",
  "duration",
  "temporal",
  "ordinal",
  "nominal",
  "boolean",
  "geo",
  "id",
  "text",
  "unknown",
] as const
export type DataType = (typeof DATA_TYPES)[number]

/** What each type means, with examples, for the docs and for agents. */
export const DATA_TYPE_INFO: Record<DataType, { label: Localized; description: Localized; examples: string[] }> = {
  quantitative: {
    label: { en: "number", de: "Zahl" },
    description: {
      en: "A measured or counted amount you can add up or average.",
      de: "Eine gemessene oder gezählte Menge, die man addieren oder mitteln kann.",
    },
    examples: ["42", "1,234.5", "1.234,5", "12 kg"],
  },
  currency: {
    label: { en: "amount of money", de: "Geldbetrag" },
    description: { en: "A number with a currency.", de: "Eine Zahl mit Währung." },
    examples: ["€ 1.200,00", "$1,200", "1200 EUR"],
  },
  percent: {
    label: { en: "percent", de: "Prozent" },
    description: {
      en: "A share, written as 0 to 1 or 0 to 100.",
      de: "Ein Anteil, geschrieben als 0 bis 1 oder 0 bis 100.",
    },
    examples: ["12 %", "0.12", "12,5%"],
  },
  duration: {
    label: { en: "duration", de: "Dauer" },
    description: { en: "A length of time.", de: "Eine Zeitspanne." },
    examples: ["1:30", "90 min", "PT1H30M", "250 ms"],
  },
  temporal: {
    label: { en: "point in time", de: "Zeitpunkt" },
    description: {
      en: "A date or time, with a granularity from year to second.",
      de: "Ein Datum oder eine Uhrzeit, mit einer Stufe von Jahr bis Sekunde.",
    },
    examples: ["2026-03-01", "01.03.2026", "3/1/2026", "2026-Q1", "KW 9/2026", "Mar 2026"],
  },
  ordinal: {
    label: { en: "level", de: "Stufe" },
    description: {
      en: "Categories with an order: sizes, ratings, ranges.",
      de: "Kategorien mit einer Reihenfolge: Größen, Bewertungen, Bereiche.",
    },
    examples: ["S, M, L", "low, medium, high", "18-29, 30-49, 50+", "sehr gut, gut"],
  },
  nominal: {
    label: { en: "category", de: "Kategorie" },
    description: {
      en: "Groups without an order: products, teams, colors.",
      de: "Gruppen ohne Reihenfolge: Produkte, Teams, Farben.",
    },
    examples: ["Apples", "North", "Team B"],
  },
  boolean: {
    label: { en: "yes/no", de: "Ja/Nein" },
    description: { en: "Two values that mean yes and no.", de: "Zwei Werte, die ja und nein bedeuten." },
    examples: ["true / false", "ja / nein", "x / (empty)"],
  },
  geo: {
    label: { en: "place", de: "Ort" },
    description: {
      en: "A country, region, postal code, latitude or longitude.",
      de: "Ein Land, eine Region, eine Postleitzahl, ein Breiten- oder Längengrad.",
    },
    examples: ["Germany", "DE", "Bayern", "DE-BY", "80331", "48.137"],
  },
  id: {
    label: { en: "identifier", de: "Kennung" },
    description: {
      en: "A key that names one row: never summed, never grouped.",
      de: "Ein Schlüssel, der eine Zeile benennt: nie summiert, nie gruppiert.",
    },
    examples: ["A-1043", "0815", "3f2b...-uuid", "mail@example.com"],
  },
  text: {
    label: { en: "text", de: "Text" },
    description: { en: "Free text such as comments.", de: "Freier Text wie Kommentare." },
    examples: ["Delivery was late but friendly."],
  },
  unknown: {
    label: { en: "unknown", de: "unbekannt" },
    description: { en: "Empty or unreadable.", de: "Leer oder nicht lesbar." },
    examples: [],
  },
}

/** Calendar granularity of a temporal column, coarse to fine. */
export const TEMPORAL_GRANULARITIES = ["year", "quarter", "month", "week", "day", "hour", "minute", "second"] as const
export type TemporalGranularity = (typeof TEMPORAL_GRANULARITIES)[number]

/** What a geo column holds. */
export const GEO_KINDS = ["lat", "lon", "country", "region", "postal"] as const
export type GeoKind = (typeof GEO_KINDS)[number]

/** Shares as 0..1 ("unit") or 0..100 ("hundred"). */
export type PercentScale = "unit" | "hundred"

/** How temporal values are written in the source, needed to read them again. */
export type TemporalFormat =
  | "date"
  | "iso"
  | "de"
  | "us"
  | "dmy-slash"
  | "unix-s"
  | "unix-ms"
  | "excel"
  | "yyyymmdd"
  | "yyyymm"
  | "year"
  | "year-quarter"
  | "year-month"
  | "month-name"
  | "time"

/** Extra facts about a type; only the facets that fit the type are set. */
export type TypeFacets = {
  granularity?: TemporalGranularity
  temporalFormat?: TemporalFormat
  /** ISO 4217 code ("EUR"); missing when only the column name hints at money. */
  currency?: string
  /** Unit of a number or a duration ("kg", "ms", "min"). */
  unit?: string
  percentScale?: PercentScale
  geo?: GeoKind
  /** Ordinal levels, lowest first. */
  order?: string[]
  /** Numbers written as text: the decimal separator found. */
  decimal?: "," | "."
  /** A checkbox column: one mark and empty cells, empty means no. */
  checkbox?: boolean
}

/** The role a column is likely to play in a chart. */
export const COLUMN_ROLES = ["x", "y", "series", "size", "label", "time"] as const
export type ColumnRole = (typeof COLUMN_ROLES)[number]

export type TypedColumn = { type: DataType; facets: TypeFacets }

/** Measured values: they can be summed, averaged and put on a continuous axis. */
export const MEASURE_TYPES: readonly DataType[] = ["quantitative", "currency", "percent", "duration"]
/** Types that split data into groups. */
export const CATEGORY_TYPES: readonly DataType[] = ["nominal", "ordinal", "boolean"]

export const isMeasure = (type: DataType) => MEASURE_TYPES.includes(type)
export const isCategory = (type: DataType) => CATEGORY_TYPES.includes(type)
export const isDataType = (value: string): value is DataType => (DATA_TYPES as readonly string[]).includes(value)

const DURATION_UNITS = ["ms", "s", "min", "h", "d"]

/** Error of one schema entry: `allowed` lists what would be accepted. */
export type TypeSpecError = { code: "unknownType" | "badFacet" | "empty"; input: string; allowed: string[]; suggestion?: string }

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1))
      previous = current
    }
  }
  return row[b.length]
}

/** The closest allowed word, when it is close enough: the "did you mean" of every message. */
export function closest(input: string, allowed: readonly string[]): string | undefined {
  let best: string | undefined
  let bestDistance = Number.POSITIVE_INFINITY
  for (const candidate of allowed) {
    const d = distance(input.toLowerCase(), candidate.toLowerCase())
    if (d < bestDistance) {
      bestDistance = d
      best = candidate
    }
  }
  return bestDistance <= Math.max(2, Math.floor(input.length / 3)) ? best : undefined
}

/**
 * Reads one entry of a one-line schema: `type` or `type:facet`. Facets: `temporal:month`, `currency:EUR`,
 * `percent:0-1` / `percent:0-100`, `geo:lat|lon|country|region|postal`, `duration:ms|s|min|h|d`,
 * `quantitative:kg` (unit), `ordinal:S|M|L` (levels, lowest first).
 */
export function parseTypeSpec(spec: string): TypedColumn | { error: TypeSpecError } {
  const raw = spec.trim()
  if (!raw) return { error: { code: "empty", input: spec, allowed: [...DATA_TYPES] } }
  const at = raw.indexOf(":")
  const name = (at < 0 ? raw : raw.slice(0, at)).trim().toLowerCase()
  const facet = at < 0 ? "" : raw.slice(at + 1).trim()
  if (!isDataType(name)) {
    return { error: { code: "unknownType", input: name, allowed: [...DATA_TYPES], suggestion: closest(name, DATA_TYPES) } }
  }
  const bad = (allowed: string[]) => ({
    error: { code: "badFacet" as const, input: facet, allowed, suggestion: closest(facet, allowed) },
  })
  const facets: TypeFacets = {}
  if (facet) {
    switch (name) {
      case "temporal":
        if (!(TEMPORAL_GRANULARITIES as readonly string[]).includes(facet.toLowerCase())) return bad([...TEMPORAL_GRANULARITIES])
        facets.granularity = facet.toLowerCase() as TemporalGranularity
        break
      case "currency":
        if (!/^[A-Za-z]{3}$/.test(facet)) return bad(["EUR", "USD", "GBP", "CHF", "JPY"])
        facets.currency = facet.toUpperCase()
        break
      case "percent":
        if (facet === "0-1" || facet === "unit") facets.percentScale = "unit"
        else if (facet === "0-100" || facet === "hundred") facets.percentScale = "hundred"
        else return bad(["0-1", "0-100"])
        break
      case "geo":
        if (!(GEO_KINDS as readonly string[]).includes(facet.toLowerCase())) return bad([...GEO_KINDS])
        facets.geo = facet.toLowerCase() as GeoKind
        break
      case "duration":
        if (!DURATION_UNITS.includes(facet)) return bad(DURATION_UNITS)
        facets.unit = facet
        break
      case "quantitative":
        facets.unit = facet
        break
      case "ordinal": {
        const order = facet.split("|").map((level) => level.trim()).filter(Boolean)
        if (order.length < 2) return bad(["low|medium|high"])
        facets.order = order
        break
      }
      default:
        return bad([])
    }
  }
  return { type: name, facets }
}

/** A type with facets as one short string, the inverse of `parseTypeSpec`. */
export function formatTypeSpec(column: TypedColumn): string {
  const f = column.facets
  let facet: string | undefined
  switch (column.type) {
    case "temporal":
      facet = f.granularity
      break
    case "currency":
      facet = f.currency
      break
    case "percent":
      facet = f.percentScale === "unit" ? "0-1" : f.percentScale === "hundred" ? "0-100" : undefined
      break
    case "geo":
      facet = f.geo
      break
    case "duration":
    case "quantitative":
      facet = f.unit
      break
    case "ordinal":
      facet = f.order?.join("|")
      break
  }
  return facet ? `${column.type}:${facet}` : column.type
}
