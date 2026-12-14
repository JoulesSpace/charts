// Maps with real shapes: the bundled files, the join of place names to shapes, the map detected from a column,
// the fit to the data, the colour classes, and the aspects the placeholder relies on.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, test as it } from "node:test"
import { geoBounds } from "d3-geo"

import {
  detectGeoMap,
  geoAspect,
  geoClassLimits,
  geoFitTarget,
  geoIndex,
  geoKey,
  geoMapNames,
  geoMaps,
  geoScale,
  geoShapes,
  joinGeoRows,
  pointRadius,
  type GeoMapName,
  type GeoShape,
} from "@/lib/core/geo-map"
import { countryAlpha3, regionCountry } from "@/lib/core/geo-names"

const shapesOf = (name: GeoMapName): GeoShape[] => geoShapes(JSON.parse(readFileSync(`lib/geo/${name}.json`, "utf8")))
const maps = Object.fromEntries(geoMapNames.map((name) => [name, shapesOf(name)])) as Record<GeoMapName, GeoShape[]>

describe("bundled maps", () => {
  it("have the expected regions, unique ids and names", () => {
    assert.equal(maps.germany.length, 16)
    assert.equal(maps.austria.length, 9)
    assert.equal(maps.switzerland.length, 26)
    assert.equal(maps.usa.length, 51)
    assert.ok(maps.world.length > 200)
    for (const name of geoMapNames) {
      const ids = maps[name].map((shape) => shape.id)
      assert.equal(new Set(ids).size, ids.length, `${name}: duplicate ids`)
      for (const shape of maps[name]) assert.ok(shape.properties.name, `${name}: ${shape.id} has no name`)
    }
  })

  it("keep small countries the 1:110m files drop", () => {
    const ids = new Set(maps.world.map((shape) => shape.id))
    for (const id of ["LUX", "MLT", "SGP", "FRA", "NOR", "KOS"]) assert.ok(ids.has(id), id)
  })

  it("measure the aspect the placeholder uses", () => {
    for (const name of geoMapNames) {
      const aspect = geoAspect(geoMaps[name].projection, maps[name])
      assert.ok(Math.abs(aspect - geoMaps[name].aspect) < 0.01, `${name}: measured ${aspect.toFixed(3)}, table ${geoMaps[name].aspect}`)
    }
  })

  it("are wound for d3: no shape covers the globe", () => {
    for (const name of geoMapNames) {
      for (const shape of maps[name]) {
        const [[west], [east]] = geoBounds(shape)
        assert.ok(!(west === -180 && east === 180) || name === "world" || shape.id === "US-AK", `${name}: ${shape.id} spans the globe`)
      }
    }
  })
})

describe("joining places to shapes", () => {
  const world = geoIndex(maps.world)
  const germany = geoIndex(maps.germany)
  const usa = geoIndex(maps.usa)
  const switzerland = geoIndex(maps.switzerland)
  const austria = geoIndex(maps.austria)

  it("finds countries by English and German names, alpha-2, alpha-3 and common short forms", () => {
    for (const value of ["Germany", "Deutschland", "DE", "DEU", " germany "]) assert.equal(world.find(value), "DEU", value)
    assert.equal(world.find("UK"), "GBR")
    assert.equal(world.find("EL"), "GRC")
    assert.equal(world.find("Österreich"), "AUT")
    assert.equal(world.find("Czech Republic"), "CZE")
    assert.equal(world.find("Atlantis"), undefined)
    assert.equal(world.find(null), undefined)
  })

  it("finds states by name, short code and forgiving spelling", () => {
    for (const value of ["Bayern", "Bavaria", "BY", "DE-BY"]) assert.equal(germany.find(value), "DE-BY", value)
    assert.equal(germany.find("Thueringen"), "DE-TH")
    assert.equal(germany.find("Thüringen"), "DE-TH")
    assert.equal(germany.find("BB"), "DE-BB")
    assert.equal(usa.find("CA"), "US-CA")
    assert.equal(usa.find("California"), "US-CA")
    assert.equal(switzerland.find("Zurich"), "CH-ZH")
    assert.equal(switzerland.find("Zürich"), "CH-ZH")
    assert.equal(switzerland.find("St. Gallen"), "CH-SG")
    assert.equal(austria.find("Wien"), "AT-9")
    assert.equal(austria.find("Vienna"), "AT-9")
  })

  it("joins rows and lists what did not match", () => {
    const rows = [{ c: "Germany", v: 1 }, { c: "France", v: 2 }, { c: "Narnia", v: 3 }, { c: "Deutschland", v: 4 }]
    const join = joinGeoRows(rows, "c", world)
    assert.equal(join.byId.get("DEU")?.v, 1)
    assert.equal(join.byId.get("FRA")?.v, 2)
    assert.deepEqual(join.unmatched, ["Narnia"])
  })

  it("folds spellings into one key", () => {
    assert.equal(geoKey("Baden-Württemberg"), geoKey("baden - wuerttemberg"))
    assert.equal(geoKey("Genève"), "geneve")
  })
})

describe("detecting the map", () => {
  it("picks the map the names belong to", () => {
    assert.equal(detectGeoMap(["Germany", "France", "Italy"]), "world")
    assert.equal(detectGeoMap(["DEU", "FRA", "ITA"]), "world")
    assert.equal(detectGeoMap(["Bayern", "Hessen", "Berlin", "Sachsen"]), "germany")
    assert.equal(detectGeoMap(["BY", "HE", "NW"]), "germany")
    assert.equal(detectGeoMap(["Wien", "Tirol", "Steiermark"]), "austria")
    assert.equal(detectGeoMap(["Zürich", "Bern", "Genf"]), "switzerland")
    assert.equal(detectGeoMap(["Texas", "Ohio", "California"]), "usa")
    assert.equal(detectGeoMap(["TX", "OH", "CA"]), "usa")
    assert.equal(detectGeoMap(["apples", "pears"]), undefined)
    assert.equal(detectGeoMap([]), undefined)
  })

  it("resolves single names", () => {
    assert.equal(countryAlpha3("Deutschland"), "DEU")
    assert.equal(countryAlpha3("de"), undefined)
    assert.equal(regionCountry("Kärnten"), "AT")
    assert.equal(regionCountry("Vaud"), "CH")
    assert.equal(regionCountry("Maine"), "US")
    assert.equal(regionCountry("Lyon"), undefined)
  })
})

describe("fit", () => {
  const eu = ["AUT", "BEL", "DEU", "FRA", "ITA", "ESP", "PRT", "SWE", "FIN", "POL"]
  it("zooms a world map to European data, ignoring France's overseas parts", () => {
    const target = geoFitTarget("auto", maps.world, new Set(eu))
    const [[west, south], [east, north]] = geoBounds(target)
    assert.ok(west > -15 && east < 40 && south > 30 && north < 75, `bounds ${[west, south, east, north].map((x) => x.toFixed(1))}`)
  })
  it("keeps the whole map for data all over it, and for `map`", () => {
    const spread = new Set(["USA", "BRA", "CHN", "AUS", "ZAF", "RUS"])
    assert.equal((geoFitTarget("auto", maps.world, spread) as { type: string }).type, "FeatureCollection")
    assert.equal((geoFitTarget("map", maps.world, new Set(eu)) as { type: string }).type, "FeatureCollection")
  })
})

describe("colour classes", () => {
  it("has round limits that cover the data", () => {
    assert.deepEqual(geoClassLimits(54.5, 86.4, 5), [50, 60, 70, 80, 90, 100])
    assert.deepEqual(geoClassLimits(74, 84, 5), [74, 76, 78, 80, 82, 84])
    assert.deepEqual(geoClassLimits(0, 1, 4), [0, 0.25, 0.5, 0.75, 1])
  })
  it("puts values in classes and colours them from faint to full", () => {
    const scale = geoScale([0, 100], { classes: 5 })
    assert.equal(scale.classOf(0), 0)
    assert.equal(scale.classOf(19.9), 0)
    assert.equal(scale.classOf(20), 1)
    assert.equal(scale.classOf(100), 4)
    assert.equal(scale.color(4), "var(--chart-1)")
    assert.match(scale.color(0), /color-mix\(in oklab, var\(--chart-1\) 28%, var\(--background\)\)/)
    const own = geoScale([1, 2], { limits: [0, 10, 5] })
    assert.deepEqual(own.limits, [0, 5, 10])
  })
  it("sizes points by area", () => {
    assert.equal(pointRadius(100, 100, 10), 10)
    assert.ok(Math.abs(pointRadius(25, 100, 10) - 5) < 1e-9)
    assert.equal(pointRadius(0, 100, 10), 2.5)
  })
})
