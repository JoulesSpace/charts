/**
 * The texts of an example in another language. The example files stay in English (they are the code people
 * copy); a page in another language lays these texts over the chart it shows. Numbers stay as they are: only
 * titles, notes, labels and the names in text columns change, and only on screen, not in the code or the data.
 */
export type ExampleTexts = {
  title?: string
  subtitle?: string
  source?: string
  note?: string
  description?: string
  centerLabel?: string
  centerValue?: string
  /** The label of each `config` key. */
  labels?: Record<string, string>
  /** Names in text columns of the rows, by column: `{ planet: { Mercury: "Merkur" } }`. Other values stay. */
  values?: Record<string, Record<string, string>>
  /** Any other prop the language needs, such as a number format with its own units or decimal comma. */
  props?: Record<string, unknown>
}

type Props = Record<string, unknown>
type Config = Record<string, { label?: unknown } & Record<string, unknown>>

const textProps = ["title", "subtitle", "source", "note", "description", "centerLabel", "centerValue"] as const

/**
 * The props that put `texts` over an example whose own props are `own`: the texts, the config with the new
 * labels, and the extra props. Without texts: no props, so the example shows as written.
 */
export function localizedProps(own: Props, texts: ExampleTexts | undefined): Props {
  if (!texts) return {}
  const props: Props = {}
  for (const key of textProps) if (texts[key] !== undefined) props[key] = texts[key]

  const config = own.config as Config | undefined
  if (config && texts.labels) {
    props.config = Object.fromEntries(
      Object.entries(config).map(([key, entry]) => [key, key in texts.labels! ? { ...entry, label: texts.labels![key] } : entry])
    )
  }
  return { ...props, ...texts.props }
}

/** The rows with the names of `texts.values` replaced; rows without such a name are passed on as they are. */
export function localizedRows<TRow extends object>(rows: readonly TRow[], texts: ExampleTexts | undefined): TRow[] {
  const values = texts?.values
  if (!values) return rows as TRow[]
  return rows.map((row) => {
    let copy: Record<string, unknown> | null = null
    for (const [column, names] of Object.entries(values)) {
      const value = (row as Record<string, unknown>)[column]
      if (typeof value === "string" && Object.hasOwn(names, value)) {
        copy ??= { ...(row as Record<string, unknown>) }
        copy[column] = names[value]
      }
    }
    return (copy ?? row) as TRow
  })
}

/** German numbers: a decimal comma, a dot between thousands ("1.234,5"). */
export const deNumber = (value: number, digits = 2) => value.toLocaleString("de-DE", { maximumFractionDigits: digits })

/** German percent: "27,2 %". */
export const dePercent = (value: number) => `${deNumber(value)} %`
