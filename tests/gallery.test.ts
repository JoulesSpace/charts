// The gallery: every entry is complete (source, licence, steps in both languages), its own rows remix into its own
// chart, share links survive the round trip, and the filters find what they should.
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { describe, test } from "node:test"

import { CHART_NAMES } from "@/lib/core/define"
import { dataTypesOf, emptyFilter, matches, type GalleryItem } from "@/lib/gallery/filter"
import { GALLERY_FORMATS, gallery, galleryEntry } from "@/lib/gallery/meta"
import { remix, remixCode, styleOf } from "@/lib/gallery/remix"
import { decodeRemix, encodeRemix, remixFromHash } from "@/lib/gallery/share"
import { gallerySources } from "@/lib/gallery/sources"

const dir = "components/gallery"
const files = readdirSync(dir)
  .filter((file) => file.endsWith(".tsx"))
  .map((file) => file.replace(/\.tsx$/, ""))

/** The rows of an example file: the literal after `export const sample =`. */
function sampleOf(file: string): Record<string, unknown>[] {
  const code = readFileSync(`${dir}/${file}.tsx`, "utf8").replace(/\r\n/g, "\n")
  const start = code.indexOf("export const sample = ") + "export const sample = ".length
  const end = code.indexOf("]\n\n", start) + 1
  return new Function(`return ${code.slice(start, end)}`)() as Record<string, unknown>[]
}

const toCsv = (rows: Record<string, unknown>[]) => {
  const keys = Object.keys(rows[0])
  const cell = (value: unknown) => (typeof value === "string" && /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : String(value))
  return [keys.join(","), ...rows.map((row) => keys.map((key) => cell(row[key])).join(","))].join("\n")
}

const texts = (value: unknown): string[] =>
  typeof value === "string" ? [value] : Array.isArray(value) ? value.flatMap(texts) : value && typeof value === "object" ? Object.values(value).flatMap(texts) : []

describe("gallery entries", () => {
  test("about 30 entries, one per file, every file listed once", () => {
    assert.ok(gallery.length >= 30)
    assert.deepEqual(gallery.map((entry) => entry.file).sort(), [...files].sort())
    assert.equal(new Set(gallery.map((entry) => entry.slug)).size, gallery.length)
    const index = readFileSync("lib/gallery/charts.ts", "utf8")
    for (const file of files) assert.ok(index.includes(`"${file}": {`), `${file} missing in lib/gallery/charts.ts`)
  })

  test("every entry has a known chart, formats, a source with licence and steps in both languages", () => {
    for (const entry of gallery) {
      assert.ok((CHART_NAMES as readonly string[]).includes(entry.chart), entry.file)
      assert.ok(entry.formats.length && entry.formats.every((format) => GALLERY_FORMATS.includes(format)), entry.file)
      const source = gallerySources[entry.source]
      assert.ok(source && source.url.startsWith("https://") && source.licence, entry.file)
      assert.ok(entry.steps.length >= 2, entry.file)
      for (const step of entry.steps) assert.ok(step.en && step.de && step.en !== step.de, `${entry.file}: ${step.en}`)
      assert.ok(entry.title.en && entry.title.de && entry.description.en && entry.description.de, entry.file)
      if (entry.formats.includes("makeover")) assert.ok(entry.makeover, `${entry.file} is a makeover without crime and fix`)
    }
    assert.ok(galleryEntry("planet-sizes"))
  })

  test("no long dashes in texts or example files", () => {
    for (const text of texts(gallery)) assert.ok(!/[\u2013\u2014]/.test(text), text)
    for (const file of files) assert.ok(!/[\u2013\u2014]/.test(readFileSync(`${dir}/${file}.tsx`, "utf8")), file)
  })

  test("every example names its source and licence on the chart and describes itself", () => {
    for (const file of files) {
      const code = readFileSync(`${dir}/${file}.tsx`, "utf8").replace(/\r\n/g, "\n")
      assert.match(code, /source="Source: [^"]+\((public domain|CC BY[^)]*|facts[^)]*|US government data[^)]*)\)"|source="Source: [^"]+; public domain"/, file)
      assert.match(code, /description="/, file)
      assert.match(code, /title="/, file)
    }
  })

  test("SOURCES.md lists every source", () => {
    const sources = readFileSync("content/gallery/SOURCES.md", "utf8")
    for (const source of Object.values(gallerySources)) assert.ok(sources.includes(source.url), source.url)
    for (const entry of gallery) assert.ok(sources.includes(`/gallery/${entry.slug}`), entry.slug)
  })
})

describe("every example remixes into its own chart", () => {
  for (const entry of gallery) {
    test(entry.slug, () => {
      const rows = sampleOf(entry.file)
      assert.ok(rows.length > 0)
      assert.ok(dataTypesOf(rows).length > 0)
      const result = remix(toCsv(rows), entry.chart, { preset: "research", title: "dropped" })
      assert.equal(result.status, "fit", result.status === "unfit" ? `${result.message} ${result.reason ?? ""}` : "")
      if (result.status !== "fit") return
      assert.equal(result.props.preset, "research")
      assert.equal(result.props.title, undefined)
      assert.equal((result.props.data as unknown[]).length, rows.length)
    })
  }
})

describe("remix", () => {
  test("too many slices for a pie: the catalogue message and a better chart", () => {
    const csv = ["country,people", ...Array.from({ length: 12 }, (_, i) => `Country ${i + 1},${(i + 1) * 10}`)].join("\n")
    const result = remix(csv, "pie")
    assert.equal(result.status, "unfit")
    if (result.status !== "unfit") return
    assert.ok(result.message.length > 10)
    assert.equal(result.best?.chart, "bar")
  })

  test("German messages", () => {
    const result = remix("name,city\nAna,Berlin\nBo,Paris", "line", {}, "de")
    assert.notEqual(result.status, "fit")
    if (result.status === "unfit") assert.match(result.message, /Diagramm|Daten|Spalte/)
  })

  test("column names with spaces and umlauts get safe keys, labels keep the names", () => {
    const result = remix("Stadt;Einwohner in Tsd.\nBerlin;3685\nHamburg;1863\nMünchen;1505", "bar")
    assert.equal(result.status, "fit")
    if (result.status !== "fit") return
    assert.equal(result.props.index, "Stadt")
    assert.deepEqual(result.props.series, ["einwohner_in_tsd"])
    assert.deepEqual((result.props.config as Record<string, { label: string }>).einwohner_in_tsd.label, "Einwohner in Tsd.")
    assert.equal((result.props.data as Record<string, unknown>[])[0].einwohner_in_tsd, 3685)
    assert.ok(!result.reasons.includes("Chosen by you."))
  })

  test("nothing pasted", () => {
    assert.equal(remix("", "bar").status, "empty")
  })

  test("the look carries over, the data props do not", () => {
    assert.deepEqual(styleOf({ preset: "marketing", tone: "playful", index: "x", title: "t", valueFormatter: () => "", orientation: "horizontal" }), {
      preset: "marketing",
      tone: "playful",
      orientation: "horizontal",
    })
  })

  test("code of a remix holds the rows and the chart", () => {
    const result = remix("month,sales\nJan,10\nFeb,12\nMar,9", "bar", { preset: "business" })
    assert.equal(result.status, "fit")
    if (result.status !== "fit") return
    const code = remixCode("bar", { ...result.props, title: "Sales" })
    assert.match(code, /import \{ BarChart \} from "@\/components\/charts\/bar-chart"/)
    assert.match(code, /\{ month: "Jan", sales: 10 \}/)
    assert.match(code, /preset="business"/)
    assert.match(code, /title="Sales"/)
  })
})

describe("share links", () => {
  test("round trip with title and unicode", async () => {
    const state = { csv: "Planet;Größe\nMerkur;4879\nErde;12756", title: "Süß & sauer: 50 %" }
    const encoded = await encodeRemix(state)
    assert.match(encoded, /^1\.[A-Za-z0-9_-]+$/)
    assert.deepEqual(await decodeRemix(encoded), state)
    assert.equal(remixFromHash(`#remix=${encoded}`), encoded)
    assert.equal(remixFromHash("#other"), null)
  })

  test("compresses a typical CSV", async () => {
    const csv = ["year,value", ...Array.from({ length: 60 }, (_, i) => `${1960 + i},${(300 + i * 1.7).toFixed(2)}`)].join("\n")
    assert.ok((await encodeRemix({ csv })).length < csv.length)
  })

  test("broken links give null", async () => {
    assert.equal(await decodeRemix("1.%%%"), null)
    assert.equal(await decodeRemix("2.abc"), null)
    assert.equal(await decodeRemix("nonsense"), null)
  })
})

describe("filters", () => {
  const items: GalleryItem[] = gallery.map((meta) => ({ meta, dataTypes: dataTypesOf(sampleOf(meta.file)), preset: undefined }))

  test("no filter shows everything", () => {
    assert.equal(items.filter((item) => matches(item, emptyFilter)).length, gallery.length)
  })

  test("search in both languages and without accents", () => {
    const find = (query: string) => items.filter((item) => matches(item, { ...emptyFilter, query })).map((item) => item.meta.slug)
    assert.ok(find("jupiter").includes("weight-on-planets"))
    assert.ok(find("Süßwasser").includes("fresh-water"))
    assert.ok(find("susswasser").includes("fresh-water"))
    assert.ok(find("makeover").length >= 4)
    assert.deepEqual(find("zzzz"), [])
  })

  test("chart type, data type and format", () => {
    const pies = items.filter((item) => matches(item, { ...emptyFilter, charts: ["pie"] }))
    assert.ok(pies.length >= 3 && pies.every((item) => item.meta.chart === "pie"))
    const time = items.filter((item) => matches(item, { ...emptyFilter, dataTypes: ["temporal"] }))
    assert.ok(time.some((item) => item.meta.slug === "co2-mauna-loa"))
    const ladders = items.filter((item) => matches(item, { ...emptyFilter, formats: ["ladder"] }))
    assert.deepEqual(ladders.map((item) => item.meta.slug).sort(), ["planet-sizes", "skyscrapers"])
  })
})
