/**
 * A forgiving CSV reader for pasted and uploaded tables. RFC 4180 style: quoted fields with "" escapes and line
 * breaks inside quotes, CRLF or LF, a byte order mark, and the delimiter ("," ";" tab "|") detected from the first
 * lines. Values stay text; the type detection reads numbers and dates.
 *
 * It never throws on bad input. Whatever is wrong ends up in `issues`, each with the line number in the file,
 * so a message can say "line 14 has 5 fields, the header has 4" instead of "parse error".
 * For files of more than some 100 000 rows, parse on a server.
 */

export type CsvDelimiter = "," | ";" | "\t" | "|"

/** Codes match the error catalogue (`catalogue.ts`). */
export type CsvIssueCode =
  | "DATA_E_CSV_EMPTY"
  | "DATA_E_CSV_UNCLOSED_QUOTE"
  | "DATA_W_CSV_FIELD_COUNT"
  | "DATA_W_CSV_HEADER_RENAMED"
  | "DATA_W_CSV_STRAY_QUOTE"

export type CsvIssue = {
  code: CsvIssueCode
  /** Line in the file, counted from 1 (a quoted field with line breaks spans several lines). */
  line?: number
  params: Record<string, string | number>
}

export type CsvResult = {
  header: string[]
  /** Rows keyed by the header; missing cells are "". */
  records: Record<string, string>[]
  /** The file line each record starts on, for messages about a value. */
  lines: number[]
  delimiter: CsvDelimiter
  /** The decimal separator that fits the delimiter: "," after ";", else ".". */
  decimalHint: "," | "."
  issues: CsvIssue[]
}

export type CsvOptions = {
  delimiter?: CsvDelimiter
  /** Stop after this many issues of one kind (default 20), so a broken file does not flood the list. */
  maxIssues?: number
}

const CANDIDATES: CsvDelimiter[] = [",", ";", "\t", "|"]

/** Picks the delimiter that splits the first lines into the same number of fields most consistently. */
export function guessDelimiter(text: string): CsvDelimiter {
  const lines: string[] = []
  let current = ""
  let inQuote = false
  for (let i = 0; i < text.length && lines.length < 10; i++) {
    const ch = text[i]
    if (ch === '"') inQuote = !inQuote
    if (!inQuote && (ch === "\n" || ch === "\r")) {
      if (current.trim()) lines.push(current)
      current = ""
      continue
    }
    current += inQuote ? (ch === '"' ? ch : " ") : ch
  }
  if (current.trim() && lines.length < 10) lines.push(current)
  let best: CsvDelimiter = ","
  let bestScore = -1
  for (const delimiter of CANDIDATES) {
    const counts = lines.map((line) => line.split(delimiter).length - 1)
    if (!counts.length || counts[0] === 0) continue
    const consistent = counts.filter((count) => count === counts[0]).length / counts.length
    const score = consistent * 10 + Math.min(counts[0], 9) / 10
    if (score > bestScore) {
      bestScore = score
      best = delimiter
    }
  }
  return best
}

/** Parses CSV text. The delimiter is detected when not given. */
export function parseCsv(input: string, options: CsvOptions = {}): CsvResult {
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input
  const delimiter = options.delimiter ?? guessDelimiter(text)
  const maxIssues = options.maxIssues ?? 20
  const issues: CsvIssue[] = []
  const counts = new Map<CsvIssueCode, number>()
  const report = (issue: CsvIssue) => {
    const count = (counts.get(issue.code) ?? 0) + 1
    counts.set(issue.code, count)
    if (count <= maxIssues) issues.push(issue)
  }

  const rows: { cells: string[]; line: number }[] = []
  let row: string[] = []
  let field = ""
  let inQuote = false
  let wasQuoted = false
  let line = 1
  let rowLine = 1
  let quoteLine = 1

  const endField = () => {
    row.push(wasQuoted ? field : field.trim())
    field = ""
    wasQuoted = false
  }
  const endRow = () => {
    endField()
    if (row.length > 1 || row[0] !== "") rows.push({ cells: row, line: rowLine })
    row = []
  }

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuote) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else inQuote = false
      } else {
        if (ch === "\n") line++
        else if (ch === "\r" && text[i + 1] !== "\n") line++
        field += ch
      }
      continue
    }
    if (ch === '"' && field.trim() === "" && !wasQuoted) {
      inQuote = true
      wasQuoted = true
      quoteLine = line
      field = ""
    } else if (ch === '"') {
      // a quote inside an unquoted field (5"3 or "a"b): kept as text
      report({ code: "DATA_W_CSV_STRAY_QUOTE", line, params: { line } })
      field += ch
    } else if (ch === delimiter) endField()
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++
      endRow()
      line++
      rowLine = line
    } else if (wasQuoted) {
      // text after a closing quote ("a" b): keep it, the field was meant as one
      field += ch
    } else field += ch
  }
  if (inQuote) {
    report({ code: "DATA_E_CSV_UNCLOSED_QUOTE", line: quoteLine, params: { line: quoteLine } })
  }
  if (field !== "" || row.length) endRow()

  const first = rows.shift()
  if (!first) {
    report({ code: "DATA_E_CSV_EMPTY", params: {} })
    return { header: [], records: [], lines: [], delimiter, decimalHint: delimiter === ";" ? "," : ".", issues }
  }

  // a header that ends with the delimiter ("a,b,") has no extra column
  if (first.cells.length > 1 && first.cells[first.cells.length - 1] === "") first.cells.pop()

  // empty or repeated header names get a stable unique name
  const seen = new Map<string, number>()
  const header = first.cells.map((name, i) => {
    const base = name.trim() || `column${i + 1}`
    const n = seen.get(base) ?? 0
    seen.set(base, n + 1)
    const unique = n ? `${base}_${n + 1}` : base
    if (unique !== name.trim()) {
      report({ code: "DATA_W_CSV_HEADER_RENAMED", line: first.line, params: { column: i + 1, name: name.trim(), renamed: unique } })
    }
    return unique
  })

  const records: Record<string, string>[] = []
  const lines: number[] = []
  for (const { cells, line: at } of rows) {
    if (cells.length !== header.length) {
      // a trailing delimiter gives one empty extra field; that is common and harmless
      const trailing = cells.length === header.length + 1 && cells[cells.length - 1] === ""
      if (!trailing) {
        report({
          code: "DATA_W_CSV_FIELD_COUNT",
          line: at,
          params: { line: at, found: cells.length, expected: header.length },
        })
      }
    }
    const record: Record<string, string> = {}
    header.forEach((name, i) => (record[name] = cells[i] ?? ""))
    records.push(record)
    lines.push(at)
  }

  for (const [code, count] of counts) {
    if (count > maxIssues) {
      const last = issues.findLast((issue) => issue.code === code)
      if (last) last.params = { ...last.params, more: count - maxIssues }
    }
  }

  return { header, records, lines, delimiter, decimalHint: delimiter === ";" ? "," : ".", issues }
}
