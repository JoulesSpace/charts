#!/usr/bin/env node
/**
 * Builds the map shapes in `lib/geo/` from Natural Earth (public domain, https://www.naturalearthdata.com):
 * countries from "Admin 0 - Countries" at 1:50m, states from "Admin 1 - States, Provinces" at 1:10m. Each map is
 * simplified and quantised into a small TopoJSON file that the map chart loads only when it draws that map.
 *
 *   node scripts/build-geo.mjs <ne_50m_admin_0_countries.geojson> <ne_10m_admin_1_states_provinces.geojson>
 *
 * The GeoJSON files are in https://github.com/nvkelso/natural-earth-vector (folder `geojson/`). Ids: ISO 3166-1
 * alpha-3 for countries (Natural Earth's own code where ISO has none: Kosovo, Somaliland, Northern Cyprus),
 * ISO 3166-2 for states. Properties: `name` (English), `de` (German), `code` (alpha-2 or the state's short code),
 * `alt` (other names, "|" separated).
 */
import { readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { topology } from "topojson-server"
import { quantize } from "topojson-client"
import { presimplify, quantile, simplify } from "topojson-simplify"

const [countriesPath, statesPath] = process.argv.slice(2)
if (!countriesPath || !statesPath) {
  console.error("usage: node scripts/build-geo.mjs <ne_50m_admin_0_countries.geojson> <ne_10m_admin_1_states_provinces.geojson>")
  process.exit(1)
}
const out = join(dirname(fileURLToPath(import.meta.url)), "..", "lib", "geo")
const read = (path) => JSON.parse(readFileSync(path, "utf8"))
const valid = (value) => (typeof value === "string" && value && value !== "-99" ? value : undefined)
const clean = (properties) => Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined && value !== ""))
const alternatives = (...names) => {
  const list = [...new Set(names.flatMap((name) => (name ? String(name).split("|") : [])).map((name) => name.trim()).filter(Boolean))]
  return list.length ? list.join("|") : undefined
}

/** Simplifies a FeatureCollection to about `keep` of its points (by area weight) and writes it as TopoJSON. */
function write(name, features, keep, quantization = 1e4) {
  const raw = topology({ shapes: { type: "FeatureCollection", features } }, quantization)
  const pre = presimplify(raw)
  const simple = simplify(pre, quantile(pre, keep))
  // the presimplify weights are not needed at runtime: points back to [x, y], then quantised again (delta-encoded)
  simple.arcs = simple.arcs.map((arc) => arc.map((point) => [point[0], point[1]]))
  const small = quantize(simple, quantization)
  const text = JSON.stringify(small)
  writeFileSync(join(out, `${name}.json`), `${text}\n`)
  console.log(`${name}.json: ${features.length} shapes, ${(text.length / 1024).toFixed(0)} KB`)
}

// ---- countries ----------------------------------------------------------------------------------------------------
const countries = read(countriesPath)
  .features.filter((feature) => feature.properties.ADM0_A3 !== "ATA")
  .map((feature) => {
    const p = feature.properties
    // territories that share their country's ISO code (Ashmore and Cartier Islands: AUS) keep their own code
    const iso = valid(p.ISO_A3_EH) ?? valid(p.ISO_A3)
    const id = iso && (iso === p.ADM0_A3 || valid(p.ISO_A3)) ? iso : p.ADM0_A3
    return {
      type: "Feature",
      id,
      properties: clean({
        name: p.NAME_EN ?? p.NAME,
        de: p.NAME_DE,
        code: valid(p.ISO_A2_EH) ?? valid(p.ISO_A2),
        alt: alternatives(p.NAME, p.NAME_LONG, p.ADMIN, p.FORMAL_EN, p.NAME_SORT, p.NAME_ALT, p.BRK_NAME),
      }),
      geometry: feature.geometry,
    }
  })
write("world", countries, 0.07)

// ---- states -------------------------------------------------------------------------------------------------------
const states = read(statesPath).features
const regions = {
  germany: { a3: "DEU", keep: 0.15 },
  austria: { a3: "AUT", keep: 0.2 },
  switzerland: { a3: "CHE", keep: 0.2 },
  usa: { a3: "USA", keep: 0.02 },
}
for (const [name, { a3, keep }] of Object.entries(regions)) {
  const features = states
    .filter((feature) => feature.properties.adm0_a3 === a3)
    .map((feature) => {
      const p = feature.properties
      const iso = p.iso_3166_2
      return {
        type: "Feature",
        id: iso,
        properties: clean({
          name: p.name_en ?? p.name,
          de: p.name_de ?? p.name,
          code: iso.split("-")[1],
          alt: alternatives(p.name, p.name_local, p.name_alt, p.gn_name, p.woe_name),
        }),
        geometry: feature.geometry,
      }
    })
    .sort((a, b) => (a.id < b.id ? -1 : 1))
  write(name, features, keep)
}
