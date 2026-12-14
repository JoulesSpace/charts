/** Filters and search of the gallery page. Pure, so it runs the same in tests and in the browser. */
import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { DATA_TYPE_INFO, type DataType } from "@/lib/core/data-types"
import { detectColumns } from "@/lib/core/detect"
import type { ChartName } from "@/lib/core/define"
import { FORMAT_NAMES, type GalleryFormat, type GalleryMeta, sourceOf } from "@/lib/gallery/meta"

/** One card of the gallery: the entry, the data types of its rows and its preset. */
export type GalleryItem = {
  meta: GalleryMeta
  dataTypes: DataType[]
  preset?: string
}

export type GalleryFilter = {
  query: string
  charts: ChartName[]
  dataTypes: DataType[]
  formats: GalleryFormat[]
  presets: string[]
}

export const emptyFilter: GalleryFilter = { query: "", charts: [], dataTypes: [], formats: [], presets: [] }

/** The types of the columns of an entry's rows, as the detection reads them (the same types the contracts use). */
export function dataTypesOf(rows: Record<string, unknown>[]): DataType[] {
  const types = detectColumns(rows).columns.map((column) => column.type)
  return [...new Set(types)].filter((type) => type !== "unknown" && type !== "text")
}

/** Lower case without accents, so "Süß" finds "suss" and "Erdtage" finds "erdtage". */
const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ß/g, "ss")

/** Everything a search can match for one item, in both languages. */
export function searchText(item: GalleryItem): string {
  const { meta } = item
  const contract = CHART_CONTRACTS[meta.chart]
  return fold(
    [
      meta.slug,
      meta.title.en,
      meta.title.de,
      meta.description.en,
      meta.description.de,
      meta.chart,
      contract.title.en,
      contract.title.de,
      sourceOf(meta).name,
      item.preset ?? "",
      ...meta.formats.flatMap((format) => [FORMAT_NAMES[format].en, FORMAT_NAMES[format].de]),
      ...item.dataTypes.flatMap((type) => [type, DATA_TYPE_INFO[type].label.en, DATA_TYPE_INFO[type].label.de]),
    ].join(" ")
  )
}

/** True when the item passes every active filter; within one filter any chosen value passes. */
export function matches(item: GalleryItem, filter: GalleryFilter): boolean {
  if (filter.charts.length && !filter.charts.includes(item.meta.chart)) return false
  if (filter.formats.length && !filter.formats.some((format) => item.meta.formats.includes(format))) return false
  if (filter.dataTypes.length && !filter.dataTypes.some((type) => item.dataTypes.includes(type))) return false
  if (filter.presets.length && !filter.presets.includes(item.preset ?? "")) return false
  const words = fold(filter.query).split(/\s+/).filter(Boolean)
  if (!words.length) return true
  const text = searchText(item)
  return words.every((word) => text.includes(word))
}

/** How many items each value of a filter would leave, given the other filters: for the counts on the chips. */
export function countBy<T extends string>(items: GalleryItem[], filter: GalleryFilter, key: keyof Omit<GalleryFilter, "query">, value: T) {
  const probe = { ...filter, [key]: [value] }
  return items.filter((item) => matches(item, probe)).length
}
