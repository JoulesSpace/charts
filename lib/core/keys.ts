/**
 * Safe field keys. The charts colour each series through a CSS variable named after its config key
 * (`--color-<key>`), so a key with spaces, dots or umlauts ("Einwohner in Tsd.") makes an invalid declaration and
 * the series draws black. Data from outside (CSV headers, user input) is renamed here before its column names
 * become config keys; the original names stay as labels.
 *
 * Pure: no React, no DOM.
 */

/** A key that works as a CSS variable name and a JS identifier as it is. */
export const isSafeKey = (key: string) => /^[A-Za-z_][A-Za-z0-9_]*$/.test(key)

/**
 * A safe version of a name: "Einwohner in Tsd." becomes "einwohner_in_tsd", "Größe" becomes "grosse".
 * Pass `taken` to keep keys unique ("a b" and "a.b" become "a_b" and "a_b_2"); the result is added to it.
 */
export function safeKey(name: string, taken: Set<string> = new Set()): string {
  if (isSafeKey(name) && !taken.has(name)) {
    taken.add(name)
    return name
  }
  let safe = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[^A-Za-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase()
  if (!safe || /^[0-9]/.test(safe)) safe = `field_${safe}`
  let unique = safe
  for (let i = 2; taken.has(unique); i++) unique = `${safe}_${i}`
  taken.add(unique)
  return unique
}

/** Chart props that name one field of the rows. */
export const FIELD_PROPS = ["index", "nameKey", "valueKey", "x", "y", "size", "group"] as const

type Row = Record<string, unknown>

export type SafeFields<P> = {
  /** the rows with safe keys */
  rows: Row[]
  /** the props with field names (and `series`, as names or `{ key }` objects) renamed */
  props: P
  /** original name by safe key, for config labels */
  labels: Record<string, string>
  /** safe key by original name */
  renamed: Map<string, string>
}

/**
 * Renames every column of the rows to a safe key and the field props that point at them, so the props can be
 * turned into a config whose keys are valid CSS variable names. Columns that are already safe keep their name.
 */
export function safeFields<P extends Record<string, unknown>>(rows: Row[], props: P): SafeFields<P> {
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))]
  const taken = new Set<string>()
  // safe names first, so a renamed column never takes the name of a column that is already safe
  for (const key of keys) if (isSafeKey(key)) taken.add(key)
  const renamed = new Map(keys.map((key) => [key, isSafeKey(key) ? key : safeKey(key, taken)]))
  const name = (key: unknown) => (typeof key === "string" ? (renamed.get(key) ?? key) : key)
  const next: Record<string, unknown> = { ...props }
  for (const prop of FIELD_PROPS) if (prop in next) next[prop] = name(next[prop])
  if (Array.isArray(next.series)) next.series = next.series.map((item) => (item && typeof item === "object" ? { ...item, key: name((item as { key: string }).key) } : name(item)))
  const labels: Record<string, string> = {}
  for (const [original, safe] of renamed) labels[safe] = original
  return {
    rows: rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [renamed.get(key) ?? key, value]))),
    props: next as P,
    labels,
    renamed,
  }
}
