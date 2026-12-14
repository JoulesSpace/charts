/**
 * Detection and ranking on the real open-data CSVs of this folder, compared with `expected.json`: the type an
 * analyst gives each column. Used by `real-csv.test.ts` and `scripts/real-csv-report.mjs`.
 */
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

import { DATA_TYPES, type DataType } from "@/lib/core/data-types"
import { detectColumns, type DetectionResult } from "@/lib/core/detect"
import { suggestCharts, type SuggestResult } from "@/lib/core/rank"

export const REAL_CSV_DIR = fileURLToPath(new URL(".", import.meta.url))

type Expected = Record<string, Record<string, string>>

export type Miss = { file: string; column: string; expected: DataType; detected: DataType | "missing" }

export type FileResult = { file: string; detection: DetectionResult; suggest: SuggestResult; expected: Record<string, DataType> }

export function expectedTypes(): Expected {
  return JSON.parse(readFileSync(join(REAL_CSV_DIR, "expected.json"), "utf8")) as Expected
}

export function csvFiles(): string[] {
  return readdirSync(REAL_CSV_DIR)
    .filter((name) => /\.(csv|tsv)$/.test(name))
    .sort()
}

export function runFile(file: string): FileResult {
  const text = readFileSync(join(REAL_CSV_DIR, file), "utf8")
  const detection = detectColumns(text)
  const suggest = suggestCharts(detection)
  const raw = expectedTypes()[file] ?? {}
  // header cells are read trimmed ("2020-Q1 " in the file is the column "2020-Q1")
  const expected = Object.fromEntries(Object.entries(raw).filter(([key]) => !key.startsWith("_") && key.trim() !== "").map(([key, type]) => [key.trim() || key, type])) as Record<string, DataType>
  return { file, detection, suggest, expected }
}

/** The chart kind of the analyst's note ("stacked area: Datum on x, ..."), the first chart name it mentions. */
export function analystChart(note: string): string | undefined {
  const head = note.toLowerCase().split(":")[0]
  return ["area", "bar", "line", "pie", "radar", "radial", "composed", "scatter"].find((name) => head.includes(name))
}

export function realCsvReport() {
  const results = csvFiles().map(runFile)
  const misses: Miss[] = []
  const detected = new Map<DataType, number>()
  const expected = new Map<DataType, number>()
  const hits = new Map<DataType, number>()
  let columns = 0
  for (const r of results) {
    for (const [column, want] of Object.entries(r.expected)) {
      const found = r.detection.columns.find((c) => c.key === column)
      columns++
      if (!found) {
        expected.set(want, (expected.get(want) ?? 0) + 1)
        misses.push({ file: r.file, column, expected: want, detected: "missing" })
        continue
      }
      detected.set(found.type, (detected.get(found.type) ?? 0) + 1)
      expected.set(want, (expected.get(want) ?? 0) + 1)
      if (found.type === want) hits.set(want, (hits.get(want) ?? 0) + 1)
      else misses.push({ file: r.file, column, expected: want, detected: found.type })
    }
  }
  const perType = DATA_TYPES.filter((type) => detected.has(type) || expected.has(type)).map((type) => ({
    type,
    detected: detected.get(type) ?? 0,
    expected: expected.get(type) ?? 0,
    precision: (hits.get(type) ?? 0) / (detected.get(type) ?? 0),
    recall: (hits.get(type) ?? 0) / (expected.get(type) ?? 0),
  }))
  const charts = results.map((r) => ({
    file: r.file,
    analyst: analystChart(String(expectedTypes()[r.file]?._chart ?? "")),
    top3: r.suggest.suggestions.map((x): string => x.chart),
    chart: r.suggest.suggestions[0]?.chart,
    props: r.suggest.suggestions[0]?.props,
    summary: r.suggest.suggestions[0]?.summary,
    issues: r.suggest.issues.map((i) => i.code),
  }))
  return { files: results.length, columns, correct: columns - misses.length, perType, misses, charts, results }
}
