/**
 * The bundled map shapes, each loaded only when a chart draws it: every map is its own file and its own chunk,
 * so a page with a map of Germany never downloads the world. Shapes: Natural Earth (public domain), simplified
 * by `scripts/build-geo.mjs`.
 */
import type { GeoMapName, Topology } from "@/lib/core/geo-map"

const loaders: Record<GeoMapName, () => Promise<{ default: unknown }>> = {
  world: () => import("@/lib/geo/world.json"),
  germany: () => import("@/lib/geo/germany.json"),
  austria: () => import("@/lib/geo/austria.json"),
  switzerland: () => import("@/lib/geo/switzerland.json"),
  usa: () => import("@/lib/geo/usa.json"),
}

const cache = new Map<GeoMapName, Promise<Topology>>()

/** The TopoJSON of a bundled map; loaded once, then shared by every chart on the page. */
export function loadGeoMap(name: GeoMapName): Promise<Topology> {
  let pending = cache.get(name)
  if (!pending) {
    pending = loaders[name]().then((module) => module.default as Topology)
    pending.catch(() => cache.delete(name))
    cache.set(name, pending)
  }
  return pending
}
