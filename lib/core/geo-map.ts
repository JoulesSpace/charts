/**
 * Maps with real shapes, framework free: which map a column of place names belongs to, the join of rows to the
 * shapes of that map, the projection that fits a box, and the classes of a sequential colour scale. The shapes
 * themselves are TopoJSON files (`lib/geo/*.json`, from Natural Earth, public domain) that a chart loads only
 * when it draws that map; everything here takes the loaded shapes as input, so it runs the same in tests.
 */
import { geoAlbersUsa, geoArea, geoBounds, geoEqualEarth, geoMercator, geoPath, type GeoPermissibleObjects, type GeoProjection } from "d3-geo"
import { feature } from "topojson-client"

import { countryAlpha3, countryMatch, regionCountry } from "@/lib/core/geo-names"

type Feature<G extends GeoJSON.Geometry, P> = GeoJSON.Feature<G, P>
type FeatureCollection = GeoJSON.FeatureCollection
type Geometry = GeoJSON.Geometry
type Polygon = GeoJSON.Polygon
type MultiPolygon = GeoJSON.MultiPolygon
/** A TopoJSON topology, as `topojson-client` reads it. */
export type Topology = Parameters<typeof feature>[0]

/** The maps that come with the library. */
export type GeoMapName = "world" | "germany" | "austria" | "switzerland" | "usa"

export const geoMapNames: readonly GeoMapName[] = ["world", "germany", "austria", "switzerland", "usa"]

/** Properties of a shape in the bundled maps. */
export type GeoShapeProperties = {
  /** English name. */
  name: string
  /** German name. */
  de?: string
  /** ISO alpha-2 code of a country, or the short code of a state ("BY", "CA"). */
  code?: string
  /** Other names, separated by "|". */
  alt?: string
}

export type GeoShape = Feature<Polygon | MultiPolygon, GeoShapeProperties> & { id: string }

export type GeoMapInfo = {
  label: { en: string; de: string }
  /** The projection: Equal Earth for the world (true areas), Albers with Alaska and Hawaii for the US, Mercator for small countries. */
  projection: "equal-earth" | "albers-usa" | "mercator"
  /**
   * Height over width of the whole map in its projection. The chart's box has this shape, so its height is known
   * before the shapes have loaded (the placeholder takes exactly that room).
   */
  aspect: number
}

/** The bundled maps. Aspects are measured from the shapes (a test checks them). */
export const geoMaps: Record<GeoMapName, GeoMapInfo> = {
  world: { label: { en: "World", de: "Welt" }, projection: "equal-earth", aspect: 0.445 },
  germany: { label: { en: "Germany", de: "Deutschland" }, projection: "mercator", aspect: 1.354 },
  austria: { label: { en: "Austria", de: "Österreich" }, projection: "mercator", aspect: 0.512 },
  switzerland: { label: { en: "Switzerland", de: "Schweiz" }, projection: "mercator", aspect: 0.642 },
  usa: { label: { en: "United States", de: "Vereinigte Staaten" }, projection: "albers-usa", aspect: 0.584 },
}

// ---- shapes -------------------------------------------------------------------------------------------------------

/**
 * Rings in the winding d3 expects (clockwise on the sphere). A polygon wound the other way covers the rest of
 * the globe, which shows as a shape filling the whole map; simplified files often hold a few of those.
 */
function rewind(geometry: Polygon | MultiPolygon): Polygon | MultiPolygon {
  const fix = (rings: GeoJSON.Position[][]) => (geoArea({ type: "Polygon", coordinates: rings }) > 2 * Math.PI ? rings.map((ring) => [...ring].reverse()) : rings)
  return geometry.type === "Polygon" ? { ...geometry, coordinates: fix(geometry.coordinates) } : { ...geometry, coordinates: geometry.coordinates.map(fix) }
}

/** The shapes of a TopoJSON topology (its first object, or the one named) or of a GeoJSON FeatureCollection. */
export function geoShapes(source: Topology | FeatureCollection, object?: string): GeoShape[] {
  let collection: FeatureCollection
  if (source.type === "Topology") {
    const topology = source as Topology
    const name = object ?? Object.keys(topology.objects)[0]
    collection = feature(topology, topology.objects[name]) as unknown as FeatureCollection
  } else collection = source as FeatureCollection
  return collection.features
    .filter((shape): shape is Feature<Polygon | MultiPolygon, GeoJSON.GeoJsonProperties> => shape.geometry?.type === "Polygon" || shape.geometry?.type === "MultiPolygon")
    .map((shape, index) => {
      const properties = (shape.properties ?? {}) as Record<string, unknown>
      const name = String(properties.name ?? properties.NAME ?? shape.id ?? index)
      return {
        ...shape,
        geometry: rewind(shape.geometry),
        id: String(shape.id ?? properties.id ?? name),
        properties: { ...properties, name } as GeoShapeProperties,
      }
    })
}

// ---- names --------------------------------------------------------------------------------------------------------

/**
 * A name in one spelling: lower case, umlauts as ae/oe/ue, ß as ss, other accents dropped, "St." as "Sankt".
 * `plain: true` drops the umlauts' dots instead ("Zurich" for "Zürich"), as English texts write them.
 */
export function geoKey(value: string, plain = false): string {
  let text = value.trim().toLowerCase()
  if (!plain) text = text.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
  return text
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\bst\.\s*/g, "sankt ")
    .replace(/[\s_]+/g, " ")
    .replace(/\s*-\s*/g, "-")
}

export type GeoIndex = {
  /** The shape id of a value, or undefined when no shape matches. */
  find: (value: unknown) => string | undefined
}

/**
 * Every way a row may name a shape: its id ("DEU", "DE-BY"), its code ("DE", "BY"), its English, German and other
 * names; for countries also every name and code the type detection knows ("Deutschland", "UK", "EL").
 */
export function geoIndex(shapes: readonly GeoShape[]): GeoIndex {
  const keys = new Map<string, string>()
  const ids = new Set(shapes.map((shape) => shape.id))
  const add = (name: string | undefined, id: string) => {
    if (!name) return
    for (const key of [geoKey(name), geoKey(name, true)]) if (key && !keys.has(key)) keys.set(key, id)
  }
  for (const shape of shapes) add(shape.id, shape.id)
  for (const shape of shapes) add(shape.properties.code, shape.id)
  for (const shape of shapes) {
    add(shape.properties.name, shape.id)
    add(shape.properties.de, shape.id)
  }
  for (const shape of shapes) for (const name of shape.properties.alt?.split("|") ?? []) add(name, shape.id)
  return {
    find(value) {
      if (value === null || value === undefined) return undefined
      const text = String(value).trim()
      if (!text) return undefined
      const direct = keys.get(geoKey(text)) ?? keys.get(geoKey(text, true))
      if (direct) return direct
      const alpha3 = countryAlpha3(text)
      return alpha3 && ids.has(alpha3) ? alpha3 : undefined
    },
  }
}

/**
 * The bundled map a column of place names belongs to: "world" for countries, "germany", "austria", "switzerland"
 * or "usa" for their states, by the most matches (at least half of the distinct values). Undefined otherwise.
 */
export function detectGeoMap(values: readonly unknown[]): GeoMapName | undefined {
  const distinct = [...new Set(values.filter((value) => value !== null && value !== undefined && String(value).trim() !== "").map((value) => String(value).trim()))]
  if (!distinct.length) return undefined
  const counts: Record<GeoMapName, number> = { world: 0, germany: 0, austria: 0, switzerland: 0, usa: 0 }
  const byCountry = { DE: "germany", AT: "austria", CH: "switzerland", US: "usa" } as const
  for (const value of distinct) {
    const region = regionCountry(value)
    // a two-letter code is a state code first when it is one ("BY", "CA"), else a country code
    if (region) counts[byCountry[region]]++
    else if (countryMatch(value)) counts.world++
  }
  const [best, count] = (Object.entries(counts) as [GeoMapName, number][]).sort((a, b) => b[1] - a[1])[0]
  return count > 0 && count >= distinct.length / 2 ? best : undefined
}

export type GeoJoin<TRow> = {
  /** Per shape id the row that names it (the first one, when several do). */
  byId: Map<string, TRow>
  /** Values that name no shape of the map, in order of appearance. */
  unmatched: string[]
}

/** Joins rows to shapes by the place in `key`. */
export function joinGeoRows<TRow extends Record<string, unknown>>(rows: readonly TRow[], key: string, index: GeoIndex): GeoJoin<TRow> {
  const byId = new Map<string, TRow>()
  const unmatched: string[] = []
  for (const row of rows) {
    const value = row[key]
    const id = index.find(value)
    if (id) {
      if (!byId.has(id)) byId.set(id, row)
    } else if (value !== null && value !== undefined && String(value).trim() !== "" && !unmatched.includes(String(value))) unmatched.push(String(value))
  }
  return { byId, unmatched }
}

// ---- projection ---------------------------------------------------------------------------------------------------

export type GeoBox = { x: number; y: number; width: number; height: number }

/** A projection of a map's kind, fitted so `fit` (shapes or points) fills the box. */
export function geoProjection(kind: GeoMapInfo["projection"], box: GeoBox, fit: GeoPermissibleObjects): GeoProjection {
  const projection = kind === "equal-earth" ? geoEqualEarth() : kind === "albers-usa" ? geoAlbersUsa() : geoMercator()
  const extent: [[number, number], [number, number]] = [
    [box.x, box.y],
    [box.x + Math.max(1, box.width), box.y + Math.max(1, box.height)],
  ]
  return projection.fitExtent(extent, fit)
}

/** Height over width of shapes in a projection: the measure behind `GeoMapInfo.aspect`. */
export function geoAspect(kind: GeoMapInfo["projection"], shapes: readonly GeoShape[]): number {
  const collection = { type: "FeatureCollection", features: [...shapes] } as FeatureCollection
  const projection = geoProjection(kind, { x: 0, y: 0, width: 1000, height: 1000 }, collection)
  const [[x0, y0], [x1, y1]] = geoPath(projection).bounds(collection)
  return (y1 - y0) / Math.max(1e-9, x1 - x0)
}

/** The largest polygon of a shape, by its area on the sphere. */
export function mainPart(geometry: Polygon | MultiPolygon): Polygon {
  if (geometry.type === "Polygon") return geometry
  let best: Polygon = { type: "Polygon", coordinates: geometry.coordinates[0] ?? [] }
  let size = -1
  for (const coordinates of geometry.coordinates) {
    const polygon: Polygon = { type: "Polygon", coordinates }
    const area = geoArea(polygon)
    if (area > size) {
      size = area
      best = polygon
    }
  }
  return best
}

/**
 * What to fit the projection to: the whole map, or, with "data", only the shapes that have a value (and the
 * points) when they cover clearly less than the map: a world map of European data shows Europe. "auto" fits to
 * the data when it spans less than half of the map's width and height in longitude and latitude.
 */
export function geoFitTarget(
  mode: "map" | "data" | "auto",
  shapes: readonly GeoShape[],
  withData: ReadonlySet<string>,
  points: readonly [number, number][] = []
): GeoPermissibleObjects {
  const all = { type: "FeatureCollection", features: [...shapes] } as FeatureCollection
  if (mode === "map") return all
  // the main part of each shape: France's data zooms to Europe, not to French Guiana as well
  const chosen = shapes.filter((shape) => withData.has(shape.id))
  const parts: Geometry[] = chosen.map((shape) => mainPart(shape.geometry))
  if (points.length) parts.push({ type: "MultiPoint", coordinates: points.map((point) => [point[0], point[1]]) })
  if (!parts.length) return all
  const target = { type: "GeometryCollection", geometries: parts } as GeoPermissibleObjects
  if (mode === "data") return target
  const span = (box: [[number, number], [number, number]]) => {
    const [[w, s], [e, n]] = box
    return [e >= w ? e - w : e + 360 - w, n - s] as const
  }
  const [allWidth, allHeight] = span(geoBounds(all))
  const [dataWidth, dataHeight] = span(geoBounds(target))
  return dataWidth < allWidth * 0.5 && dataHeight < allHeight * 0.5 ? target : all
}

// ---- colour -------------------------------------------------------------------------------------------------------

export type GeoScale = {
  /** Class limits, ascending: class i holds values from `limits[i]` up to `limits[i + 1]`. */
  limits: number[]
  /** The class of a value, 0..classes-1. */
  classOf: (value: number) => number
  /** The fill of a class: a CSS colour that follows the theme. */
  color: (index: number) => string
  classes: number
}

/** Round class limits that cover min to max in `classes` equal steps of 1, 2, 2.5 or 5 times a power of ten. */
export function geoClassLimits(min: number, max: number, classes: number): number[] {
  const count = Math.max(2, Math.min(9, Math.round(classes)))
  if (!(max > min)) return Array.from({ length: count + 1 }, (_, index) => min + index)
  const raw = (max - min) / count
  let power = 10 ** Math.floor(Math.log10(raw))
  for (;;) {
    for (const factor of [1, 2, 2.5, 5]) {
      const step = factor * power
      if (step < raw - 1e-12) continue
      const low = Math.floor(min / step + 1e-9) * step
      if (low + step * count >= max - 1e-9) return Array.from({ length: count + 1 }, (_, index) => Number((low + index * step).toPrecision(12)))
    }
    power *= 10
  }
}

/**
 * A sequential scale in `classes` steps (default 5) of one theme colour, faint to strong, mixed in oklab with the
 * page background so it works in light and dark mode (regions without a value are drawn in the muted grey). `limits` overrides the class limits.
 */
export function geoScale(values: readonly number[], options: { classes?: number; limits?: readonly number[]; color?: string; min?: number; max?: number } = {}): GeoScale {
  const finite = values.filter(Number.isFinite)
  const min = options.min ?? (finite.length ? Math.min(...finite) : 0)
  const max = options.max ?? (finite.length ? Math.max(...finite) : 1)
  const limits = options.limits && options.limits.length >= 2 ? [...options.limits].sort((a, b) => a - b) : geoClassLimits(min, max, options.classes ?? 5)
  const classes = limits.length - 1
  const color = options.color ?? "var(--chart-1)"
  return {
    limits,
    classes,
    classOf(value) {
      for (let index = 1; index < limits.length - 1; index++) if (value < limits[index]) return index - 1
      return classes - 1
    },
    color(index) {
      const share = classes > 1 ? 0.28 + (0.72 * index) / (classes - 1) : 1
      return share >= 0.999 ? color : `color-mix(in oklab, ${color} ${Math.round(share * 100)}%, var(--background))`
    },
  }
}

/** Radius of a point by its value: area proportional to the value, the largest at `max` px. */
export function pointRadius(value: number, largest: number, max: number, min = 2.5) {
  if (!(largest > 0) || !(value > 0)) return min
  return Math.max(min, Math.sqrt(value / largest) * max)
}
