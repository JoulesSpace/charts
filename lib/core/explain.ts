/**
 * "Explain this chart": a plain-language summary built from the same numbers the chart draws, with fixed templates
 * in English and German. No AI and no guessing, so the text cannot drift from the data: trend and change for lines
 * and areas, extremes and ratios for bars, shares for pies, relationships for scatter plots. The facts behind the
 * sentences also feed the automatic insight callouts. Framework free.
 */
import type { Locale } from "@/lib/core/data-types"
import type { ChartContract, ChartName } from "@/lib/core/define"

/** The charts `explain` knows: the eight charts and the motion charts. */
export type ExplainKind = ChartName | "bar-race" | "line-race" | "tile-map"

/** The chart props `explain` reads: the same names the components take. */
export type ExplainProps = {
  config?: Record<string, { label?: unknown } | undefined>
  /** Category or time field (line, area, bar, radar, composed, races, tile map). */
  index?: string
  /** Value fields; for the composed chart the `series` items. Defaults to the keys of `config`. */
  series?: readonly (string | { key: string; axis?: string })[]
  /** The highlighted series (pie and radial: slice or ring): the text leads with it. */
  focus?: string | readonly string[]
  /** Pie and radial chart. */
  nameKey?: string
  valueKey?: string
  /** Scatter plot. */
  x?: string
  y?: string
  group?: string
  /** Area chart. */
  stack?: "none" | "stacked" | "percent"
  /** Bar chart. */
  stacked?: boolean
  /** Radial chart: the value of a full ring. */
  max?: number
  /** Diverging chart: the level on the centre line. */
  neutral?: string
}

export type ExplainOptions = {
  /** Language of the text. Default "en". */
  locale?: Locale
  /** Formats values as the chart does (its `valueFormatter`), so the text shows the numbers the chart shows. */
  format?: (value: number) => string
  /** Formats category or time labels as the chart does. */
  formatIndex?: (value: string) => string
  /** Display names of series, slices or regions; else the config labels, else the keys. */
  labels?: Record<string, string>
}

type At = { index: string; value: number; position: number }

/** One finding behind the text, in data terms. */
export type ExplainFact =
  | { kind: "change"; series: string; from: At; to: At; change: number; relative?: number }
  | { kind: "max" | "min"; series: string; index: string; value: number; position: number }
  | { kind: "jump"; series: string; from: At; to: At; change: number }
  | { kind: "cross"; series: string; other: string; index: string; value: number; position: number }
  | { kind: "share"; index: string; value: number; share: number; position: number; negative?: number }
  | { kind: "lead"; series: string; count: number; of: number }
  | { kind: "total"; value: number; from?: number; to?: number }
  | { kind: "correlation"; r: number; count: number; x: string; y: string }

export type Explanation = {
  /** The whole explanation: one to three sentences. */
  text: string
  sentences: string[]
  facts: ExplainFact[]
}

const isNumber = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value)

type Row = Record<string, unknown>

const CHART_KINDS: readonly ExplainKind[] = [
  "area",
  "bar",
  "line",
  "pie",
  "radar",
  "radial",
  "composed",
  "scatter",
  "pictogram",
  "slope",
  "dumbbell",
  "pyramid",
  "diverging",
  "bar-race",
  "line-race",
  "tile-map",
]

/** Texts per language. Every template takes formatted strings, so numbers already look as they do in the chart. */
const TEXT = {
  en: {
    rose: (s: string, a: string, i: string, b: string, j: string, c: string) => `${s} rose from ${a} in ${i} to ${b} in ${j} (${c}).`,
    fell: (s: string, a: string, i: string, b: string, j: string, c: string) => `${s} fell from ${a} in ${i} to ${b} in ${j} (${c}).`,
    level: (s: string, b: string, i: string, j: string) => `${s} stayed about level at ${b} between ${i} and ${j}.`,
    roseShort: (s: string, a: string, b: string, c: string) => `${s} rose from ${a} to ${b} (${c})`,
    fellShort: (s: string, a: string, b: string, c: string) => `${s} fell from ${a} to ${b} (${c})`,
    levelShort: (s: string, b: string) => `${s} stayed about level at ${b}`,
    span: (i: string, j: string) => `Between ${i} and ${j}, `,
    peak: (v: string, i: string) => `It peaked at ${v} in ${i}`,
    low: (v: string, i: string) => `it was lowest at ${v} in ${i}`,
    lowAlone: (v: string, i: string) => `It was lowest at ${v} in ${i}`,
    endedHighest: (s: string, v: string, j: string) => `${s} ended highest, at ${v} in ${j}.`,
    endedLowest: (s: string, v: string, j: string) => `${s} ended lowest, at ${v} in ${j}.`,
    higherPart: (b: string, k: number, n: number) => `${b} in ${k} of ${n} categories`,
    higherThan: (a: string, parts: string) => `${a} is higher than ${parts}.`,
    tied: (a: string, b: string, k: number, n: number) => `${a} and ${b} are each highest in ${k} of ${n} categories.`,
    axesPart: (b: string, k: number, n: number) => `${b} on ${k} of ${n} axes`,
    pieFocus: (a: string, p: string, v: string, t: string) => `${a} makes up ${p} (${v}) of ${t}.`,
    pieRank: (k: number, n: number) => `It ranks ${k} of ${n} by size.`,
    overtook: (a: string, b: string, i: string) => `${a} overtook ${b} in ${i}.`,
    swapped: (a: string, b: string, n: string) => `${a} and ${b} swapped places ${n} times.`,
    many: (n: number, top: string, v: string, low: string, w: string) => `Of ${n} series, ${top} ended highest (${v}) and ${low} lowest (${w}).`,
    grewMost: (s: string, c: string) => `${s} changed most (${c}).`,
    together: (a: string, b: string, c: string) => `Together they went from ${a} to ${b} (${c}).`,
    shareEnd: (s: string, p: string, q: string) => `At the end, ${s} makes up ${p} of the total (${q} at the start).`,
    barMax: (a: string, v: string, b: string, w: string) => `${a} has the highest value (${v}), ${b} the lowest (${w}).`,
    barRatio: (r: string) => `The highest is ${r} times the lowest.`,
    barTotal: (n: number, t: string) => `${n} categories, ${t} in total.`,
    allEqual: (n: number, v: string) => `All ${n} have the same value (${v}).`,
    single: (a: string, v: string) => `${a}: ${v}.`,
    higherIn: (a: string, b: string, k: number, n: number) => `${a} is higher than ${b} in ${k} of ${n} categories.`,
    leadsIn: (a: string, k: number, n: number) => `${a} is highest in ${k} of ${n} categories.`,
    largestValue: (s: string, i: string, v: string) => `The largest single value is ${s} in ${i} (${v}).`,
    stackMax: (a: string, v: string, b: string, w: string) => `${a} has the largest total (${v}), ${b} the smallest (${w}).`,
    radarOne: (s: string, a: string, v: string, b: string, w: string) => `${s} is strongest on ${a} (${v}) and weakest on ${b} (${w}).`,
    radarTwo: (a: string, b: string, k: number, n: number) => `${a} scores higher than ${b} on ${k} of ${n} axes.`,
    radarMany: (a: string, k: number, n: number) => `${a} scores highest on ${k} of ${n} axes.`,
    strongest: (parts: string) => `Strongest axis: ${parts}.`,
    strongestPart: (s: string, a: string) => `${s} on ${a}`,
    pieTop: (a: string, p: string, v: string) => `${a} is the largest share at ${p} (${v})`,
    pieNext: (b: string, p: string) => `, followed by ${b} at ${p}.`,
    pieWhole: (a: string, v: string) => `${a} makes up the whole (${v}).`,
    pieSmall: (z: string, p: string, n: number, t: string) => `The smallest of ${n} slices is ${z} at ${p}; ${t} in total.`,
    radialTop: (a: string, v: string, b: string, w: string) => `${a} is highest at ${v}, ${b} lowest at ${w}.`,
    ofMax: (v: string, m: string, p: string) => `${v} of ${m} (${p})`,
    scatterPos: (x: string, y: string) => `The higher ${x}, the higher ${y}`,
    scatterNeg: (x: string, y: string) => `The higher ${x}, the lower ${y}`,
    scatterStrength: (s: string, r: string, n: number) => ` (${s} relationship, r = ${r}, ${n} points).`,
    scatterWeak: (x: string, y: string, r: string, n: number) => `${x} and ${y} are only weakly related (r = ${r}, ${n} points).`,
    scatterNone: (x: string, y: string, r: string, n: number) => `${x} and ${y} show no clear relationship (r = ${r}, ${n} points).`,
    scatterTop: (y: string, v: string, x: string, w: string) => `The highest ${y} is ${v}, at ${x} ${w}.`,
    strength: { strong: "strong", moderate: "moderate" } as Record<string, string>,
    positive: "positive",
    negative: "negative",
    raceSame: (a: string, i: string, j: string, v: string, w: string) => `${a} leads from ${i} to ${j}, from ${v} to ${w}.`,
    raceChange: (a: string, i: string, v: string, b: string, j: string, w: string) => `${a} leads at the start (${i}, ${v}); at the end (${j}) ${b} leads with ${w}.`,
    leadChanges: (n: number) => (n === 1 ? "The lead changes once." : `The lead changes ${n} times.`),
    mapLast: (j: string, a: string, v: string, b: string, w: string) => `In ${j}, ${a} has the highest value (${v}) and ${b} the lowest (${w}).`,
    value: "The value",
    pairsRose: (k: number, n: number, a: string, b: string) => `${k} of ${n} rose from ${a} to ${b}.`,
    roseMost: (s: string, a: string, b: string, c: string) => `${s} rose most, from ${a} to ${b} (${c}).`,
    fellMost: (s: string, a: string, b: string, c: string) => `${s} fell most, from ${a} to ${b} (${c}).`,
    allSame: (n: number) => `All ${n} stayed the same.`,
    gapLargest: (s: string, a: string, b: string) => `The gap is largest for ${s} (${a} against ${b})`,
    gapSmallest: (s: string, a: string, b: string) => `, smallest for ${s} (${a} against ${b}).`,
    gapOnly: (s: string, a: string, b: string) => `${s}: ${a} against ${b}.`,
    aboveIn: (a: string, b: string, k: number, n: number) => `${a} is above ${b} in ${k} of ${n} rows.`,
    groupTotals: (a: string, v: string, b: string, w: string) => `${a}: ${v} in all, ${b}: ${w}.`,
    largestBand: (i: string, a: string, v: string, b: string, w: string) => `The largest band is ${i} (${a} ${v}, ${b} ${w}).`,
    outnumber: (a: string, b: string, k: number, n: number) => `${a} outnumber ${b} in ${k} of ${n} bands.`,
    mostPositive: (a: string, p: string) => `${a} gets the most positive answers (${p})`,
    mostNegative: (b: string, q: string) => `, ${b} the most negative (${q}).`,
    onlyPositive: (a: string, p: string, q: string) => `${a}: ${p} positive, ${q} negative.`,
    pairFocus: (s: string, i: string, a: string, j: string, b: string, c: string) => `${s}: ${a} in ${i}, ${b} in ${j} (${c}).`,
    gapOf: (v: string) => `gap ${v}`,
    itemRank: (a: string, v: string, k: number, n: number) => `${a}: ${v}, ${k} of ${n} by size.`,
  },
  de: {
    // German: a user label (series, row, group) is never the grammatical subject of a conjugated verb, so the text
    // reads right for singular and plural labels alike ("Kosten: Anstieg ...", not "Kosten stieg ...")
    rose: (s: string, a: string, i: string, b: string, j: string, c: string) => `${s}: Anstieg von ${a} (${i}) auf ${b} (${j}), ${c}.`,
    fell: (s: string, a: string, i: string, b: string, j: string, c: string) => `${s}: Rückgang von ${a} (${i}) auf ${b} (${j}), ${c}.`,
    level: (s: string, b: string, i: string, j: string) => `${s}: zwischen ${i} und ${j} etwa gleich bei ${b}.`,
    roseShort: (s: string, a: string, b: string, c: string) => `Anstieg bei ${s} von ${a} auf ${b} (${c})`,
    fellShort: (s: string, a: string, b: string, c: string) => `Rückgang bei ${s} von ${a} auf ${b} (${c})`,
    levelShort: (s: string, b: string) => `kaum Veränderung bei ${s} (${b})`,
    span: (i: string, j: string) => `Zwischen ${i} und ${j}: `,
    peak: (v: string, i: string) => `Der Höchstwert war ${v} (${i})`,
    low: (v: string, i: string) => `der Tiefstwert ${v} (${i})`,
    lowAlone: (v: string, i: string) => `Der Tiefstwert war ${v} (${i})`,
    endedHighest: (s: string, v: string, j: string) => `Am Ende (${j}) vorn: ${s} mit ${v}.`,
    endedLowest: (s: string, v: string, j: string) => `Am Ende (${j}) hinten: ${s} mit ${v}.`,
    higherPart: (b: string, k: number, n: number) => `in ${k} von ${n} Kategorien über ${b}`,
    higherThan: (a: string, parts: string) => `${a}: ${parts}.`,
    tied: (a: string, b: string, k: number, n: number) => `${a} und ${b} liegen je in ${k} von ${n} Kategorien vorn.`,
    axesPart: (b: string, k: number, n: number) => `auf ${k} von ${n} Achsen über ${b}`,
    pieFocus: (a: string, p: string, v: string, t: string) => `Anteil von ${a}: ${p} (${v}) von ${t}.`,
    pieRank: (k: number, n: number) => `Nach Größe Platz ${k} von ${n}.`,
    overtook: (a: string, b: string, i: string) => `Überholt (${i}): ${a} jetzt vor ${b}.`,
    swapped: (a: string, b: string, n: string) => `${a} und ${b} tauschten ${n}-mal die Plätze.`,
    many: (n: number, top: string, v: string, low: string, w: string) => `Von ${n} Reihen am Ende am höchsten: ${top} (${v}), am niedrigsten: ${low} (${w}).`,
    grewMost: (s: string, c: string) => `Am stärksten verändert: ${s} (${c}).`,
    together: (a: string, b: string, c: string) => `Zusammen von ${a} auf ${b} (${c}).`,
    shareEnd: (s: string, p: string, q: string) => `Anteil von ${s} an der Summe: am Ende ${p} (zu Beginn ${q}).`,
    barMax: (a: string, v: string, b: string, w: string) => `Höchster Wert: ${a} (${v}), niedrigster: ${b} (${w}).`,
    barRatio: (r: string) => `Der höchste Wert ist ${r}-mal so groß wie der niedrigste.`,
    barTotal: (n: number, t: string) => `${n} Kategorien, zusammen ${t}.`,
    allEqual: (n: number, v: string) => `Alle ${n} haben denselben Wert (${v}).`,
    single: (a: string, v: string) => `${a}: ${v}.`,
    higherIn: (a: string, b: string, k: number, n: number) => `${a}: in ${k} von ${n} Kategorien über ${b}.`,
    leadsIn: (a: string, k: number, n: number) => `${a}: in ${k} von ${n} Kategorien vorn.`,
    largestValue: (s: string, i: string, v: string) => `Der größte Einzelwert ist ${s} bei ${i} (${v}).`,
    stackMax: (a: string, v: string, b: string, w: string) => `Größte Summe: ${a} (${v}), kleinste: ${b} (${w}).`,
    radarOne: (s: string, a: string, v: string, b: string, w: string) => `${s}: am stärksten bei ${a} (${v}), am schwächsten bei ${b} (${w}).`,
    radarTwo: (a: string, b: string, k: number, n: number) => `${a}: auf ${k} von ${n} Achsen über ${b}.`,
    radarMany: (a: string, k: number, n: number) => `${a}: auf ${k} von ${n} Achsen vorn.`,
    strongest: (parts: string) => `Stärkste Achse: ${parts}.`,
    strongestPart: (s: string, a: string) => `${s} bei ${a}`,
    pieTop: (a: string, p: string, v: string) => `Größter Anteil: ${a} mit ${p} (${v})`,
    pieNext: (b: string, p: string) => `, gefolgt von ${b} mit ${p}.`,
    pieWhole: (a: string, v: string) => `Einziger Teil: ${a} (${v}).`,
    pieSmall: (z: string, p: string, n: number, t: string) => `Der kleinste von ${n} Teilen ist ${z} mit ${p}; zusammen ${t}.`,
    radialTop: (a: string, v: string, b: string, w: string) => `Am höchsten: ${a} mit ${v}, am niedrigsten: ${b} mit ${w}.`,
    ofMax: (v: string, m: string, p: string) => `${v} von ${m} (${p})`,
    scatterPos: (x: string, y: string) => `Je höher ${x}, desto höher ${y}`,
    scatterNeg: (x: string, y: string) => `Je höher ${x}, desto niedriger ${y}`,
    scatterStrength: (s: string, r: string, n: number) => ` (${s} Zusammenhang, r = ${r}, ${n} Punkte).`,
    scatterWeak: (x: string, y: string, r: string, n: number) => `${x} und ${y} hängen nur schwach zusammen (r = ${r}, ${n} Punkte).`,
    scatterNone: (x: string, y: string, r: string, n: number) => `${x} und ${y} zeigen keinen klaren Zusammenhang (r = ${r}, ${n} Punkte).`,
    scatterTop: (y: string, v: string, x: string, w: string) => `Der höchste Wert für ${y} ist ${v}, bei ${x} ${w}.`,
    strength: { strong: "starker", moderate: "mittlerer" } as Record<string, string>,
    positive: "positiver",
    negative: "negativer",
    raceSame: (a: string, i: string, j: string, v: string, w: string) => `Vorn von ${i} bis ${j}: ${a}, von ${v} auf ${w}.`,
    raceChange: (a: string, i: string, v: string, b: string, j: string, w: string) => `Vorn zu Beginn (${i}): ${a} mit ${v}, am Ende (${j}): ${b} mit ${w}.`,
    leadChanges: (n: number) => (n === 1 ? "Die Führung wechselt einmal." : `Die Führung wechselt ${n}-mal.`),
    mapLast: (j: string, a: string, v: string, b: string, w: string) => `Zuletzt (${j}) höchster Wert: ${a} (${v}), niedrigster: ${b} (${w}).`,
    value: "Der Wert",
    pairsRose: (k: number, n: number, a: string, b: string) => `${k} von ${n} ${k === 1 ? "stieg" : "stiegen"} von ${a} bis ${b}.`,
    roseMost: (s: string, a: string, b: string, c: string) => `Am stärksten gestiegen: ${s}, von ${a} auf ${b} (${c}).`,
    fellMost: (s: string, a: string, b: string, c: string) => `Am stärksten gefallen: ${s}, von ${a} auf ${b} (${c}).`,
    allSame: (n: number) => `Alle ${n} blieben gleich.`,
    gapLargest: (s: string, a: string, b: string) => `Der Abstand ist bei ${s} am größten (${a} gegen ${b})`,
    gapSmallest: (s: string, a: string, b: string) => `, bei ${s} am kleinsten (${a} gegen ${b}).`,
    gapOnly: (s: string, a: string, b: string) => `${s}: ${a} gegen ${b}.`,
    aboveIn: (a: string, b: string, k: number, n: number) => `${a}: in ${k} von ${n} Zeilen über ${b}.`,
    groupTotals: (a: string, v: string, b: string, w: string) => `${a}: zusammen ${v}, ${b}: ${w}.`,
    largestBand: (i: string, a: string, v: string, b: string, w: string) => `Die größte Stufe ist ${i} (${a} ${v}, ${b} ${w}).`,
    outnumber: (a: string, b: string, k: number, n: number) => `${a}: in ${k} von ${n} Stufen über ${b}.`,
    mostPositive: (a: string, p: string) => `Am meisten Zustimmung: ${a} (${p})`,
    mostNegative: (b: string, q: string) => `, am meisten Ablehnung: ${b} (${q}).`,
    onlyPositive: (a: string, p: string, q: string) => `${a}: ${p} zustimmend, ${q} ablehnend.`,
    pairFocus: (s: string, i: string, a: string, j: string, b: string, c: string) => `${s}: ${a} (${i}), ${b} (${j}), ${c}.`,
    gapOf: (v: string) => `Abstand ${v}`,
    itemRank: (a: string, v: string, k: number, n: number) => `${a}: ${v}, nach Größe Platz ${k} von ${n}.`,
  },
} as const

type Text = (typeof TEXT)["en"]

/** Shared tools for one explanation: labels and number formats in the chart's language. */
function toolsFor(props: ExplainProps, options: ExplainOptions) {
  const locale: Locale = options.locale === "de" ? "de" : "en"
  const plain = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  const format = options.format ?? ((value: number) => plain.format(value))
  // a real minus sign, as in the signed amounts
  const percent = (value: number, sign = false) =>
    new Intl.NumberFormat(locale, {
      style: "percent",
      maximumFractionDigits: Math.abs(value) < 0.1 && value !== 0 ? 1 : 0,
      signDisplay: sign ? "exceptZero" : "auto",
    })
      .format(value)
      .replace("-", "−")
  const times = (value: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: value < 10 ? 1 : 0 }).format(value)
  const signed = (value: number) => (value > 0 ? `+${format(value)}` : value < 0 ? `−${format(-value)}` : format(0))
  const r2 = (value: number) => new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)

  const configLabel = (key: string) => {
    const label = props.config?.[key]?.label
    return typeof label === "string" || typeof label === "number" ? String(label) : undefined
  }
  const seriesLabel = (key: string) => options.labels?.[key] ?? configLabel(key) ?? key
  const indexLabel = (value: unknown) => {
    const text = String(value ?? "")
    return options.formatIndex?.(text) ?? options.labels?.[text] ?? configLabel(text) ?? text
  }
  return { locale, t: TEXT[locale] as Text, format, percent, times, signed, r2, seriesLabel, indexLabel }
}

type Tools = ReturnType<typeof toolsFor>

/** The keys of the value fields. */
function seriesKeys(props: ExplainProps): string[] {
  if (props.series?.length) return props.series.map((item) => (typeof item === "string" ? item : item.key))
  return Object.keys(props.config ?? {})
}

/** True when the series are measured on more than one value axis (composed chart with a right axis). */
function hasSeveralAxes(props: ExplainProps) {
  const axes = new Set((props.series ?? []).map((item) => (typeof item === "string" ? "left" : (item.axis ?? "left"))))
  return axes.size > 1
}

/** The one highlighted series the text should lead with, if there is exactly one among `keys`. */
function focusKey(props: ExplainProps, keys: readonly string[]) {
  const focus = props.focus === undefined ? [] : typeof props.focus === "string" ? [props.focus] : props.focus
  const found = focus.filter((key) => keys.includes(key))
  return found.length === 1 ? found[0] : undefined
}

/** "a, b and c" / "a, b und c". */
function listOf(parts: readonly string[], locale: Locale) {
  if (parts.length < 2) return parts[0] ?? ""
  return `${parts.slice(0, -1).join(", ")} ${locale === "de" ? "und" : "and"} ${parts[parts.length - 1]}`
}

/** Points of one series with a finite value, in row order. */
function pointsOf(rows: readonly Row[], index: string, key: string): At[] {
  const points: At[] = []
  rows.forEach((row, position) => {
    const value = row[key]
    if (isNumber(value)) points.push({ index: String(row[index] ?? ""), value, position })
  })
  return points
}

const extremes = (points: readonly At[]) => {
  let max = points[0]
  let min = points[0]
  for (const point of points) {
    if (point.value > max.value) max = point
    if (point.value < min.value) min = point
  }
  return { max, min }
}

/** The change from the first to the last point, relative only where the start is above zero. */
function changeOf(series: string, points: readonly At[]): Extract<ExplainFact, { kind: "change" }> | undefined {
  if (points.length < 2) return undefined
  const from = points[0]
  const to = points[points.length - 1]
  const change = to.value - from.value
  return { kind: "change", series, from, to, change, relative: from.value > 0 ? change / from.value : undefined }
}

/** True when a change is small against the spread of the values: "about level". */
function isLevel(change: number, points: readonly At[]) {
  const { max, min } = extremes(points)
  const scale = Math.max(Math.abs(max.value), Math.abs(min.value))
  return scale === 0 || Math.abs(change) <= scale * 0.02
}

/** Where `a` passed `b`: the positions at which the order of two series flipped. */
function crossings(rows: readonly Row[], index: string, a: string, b: string) {
  const found: { position: number; index: string; leader: string; value: number }[] = []
  let previous = 0
  rows.forEach((row, position) => {
    const va = row[a]
    const vb = row[b]
    if (!isNumber(va) || !isNumber(vb) || va === vb) return
    const sign = va > vb ? 1 : -1
    if (previous !== 0 && sign !== previous) {
      found.push({ position, index: String(row[index] ?? ""), leader: sign > 0 ? a : b, value: sign > 0 ? va : vb })
    }
    previous = sign
  })
  return found
}

/** The biggest step between two neighbouring points of any series. */
function biggestJump(rows: readonly Row[], index: string, keys: readonly string[]) {
  let jump: Extract<ExplainFact, { kind: "jump" }> | undefined
  for (const key of keys) {
    const points = pointsOf(rows, index, key)
    for (let i = 1; i < points.length; i += 1) {
      const change = points[i].value - points[i - 1].value
      if (change !== 0 && (!jump || Math.abs(change) > Math.abs(jump.change))) {
        jump = { kind: "jump", series: key, from: points[i - 1], to: points[i], change }
      }
    }
  }
  return jump
}

/** "rose from a in i to b in j (+n %)", in full or short. */
function changeText(tools: Tools, fact: Extract<ExplainFact, { kind: "change" }>, points: readonly At[], short: boolean) {
  const { t, format, percent, signed, seriesLabel, indexLabel } = tools
  const name = seriesLabel(fact.series)
  const a = format(fact.from.value)
  const b = format(fact.to.value)
  const amount = fact.relative !== undefined ? percent(fact.relative, true) : signed(fact.change)
  if (isLevel(fact.change, points)) {
    return short ? t.levelShort(name, b) : t.level(name, b, indexLabel(fact.from.index), indexLabel(fact.to.index))
  }
  if (short) return fact.change > 0 ? t.roseShort(name, a, b, amount) : t.fellShort(name, a, b, amount)
  const i = indexLabel(fact.from.index)
  const j = indexLabel(fact.to.index)
  return fact.change > 0 ? t.rose(name, a, i, b, j, amount) : t.fell(name, a, i, b, j, amount)
}

/** Line, area, composed: change, extremes, leader at the end, crossings. */
function explainTrend(rows: readonly Row[], props: ExplainProps, tools: Tools): Explanation {
  const { t, format, percent, signed, seriesLabel, indexLabel } = tools
  const index = props.index ?? ""
  const keys = seriesKeys(props)
  const sentences: string[] = []
  const facts: ExplainFact[] = []
  const series = keys
    .map((key) => ({ key, points: pointsOf(rows, index, key) }))
    .filter((item) => item.points.length > 0)
  if (!series.length) return { text: "", sentences, facts }

  for (const item of series) {
    const { max, min } = extremes(item.points)
    facts.push({ kind: "max", series: item.key, ...max })
    facts.push({ kind: "min", series: item.key, ...min })
    const change = changeOf(item.key, item.points)
    if (change) facts.push(change)
  }
  // with a highlighted series, the biggest step of that series
  const highlighted = focusKey(props, series.map((item) => item.key))
  const jump = biggestJump(rows, index, highlighted ? [highlighted] : series.map((item) => item.key))
  if (jump) facts.push(jump)

  // series on different value axes (a composed chart with a right axis) measure different things: not compared
  const comparable = !hasSeveralAxes(props)
  const focus = focusKey(props, series.map((item) => item.key))

  /** The change of one series, and a peak or low in the middle where it adds something. */
  const describeOne = (key: string, points: readonly At[]) => {
    if (points.length === 1) return [t.single(indexLabel(points[0].index), format(points[0].value))]
    const out = [changeText(tools, changeOf(key, points)!, points, false)]
    const { max, min } = extremes(points)
    const last = points.length - 1
    const peakInside = max !== points[0] && max !== points[last] && max.value !== points[last].value
    const lowInside = min !== points[0] && min !== points[last] && min.value !== points[0].value
    if (peakInside && lowInside) out.push(`${t.peak(format(max.value), indexLabel(max.index))}; ${t.low(format(min.value), indexLabel(min.index))}.`)
    else if (peakInside) out.push(`${t.peak(format(max.value), indexLabel(max.index))}.`)
    else if (lowInside) out.push(`${t.lowAlone(format(min.value), indexLabel(min.index))}.`)
    return out
  }
  const endsOf = () =>
    [...series]
      .map(({ key, points }) => ({ key, end: points[points.length - 1] }))
      .sort((a, b) => b.end.value - a.end.value)

  if (series.length === 1 || focus) {
    // one series, or the highlighted one: its own story first, then how it stands against the others
    const item = series.find(({ key }) => key === focus) ?? series[0]
    sentences.push(...describeOne(item.key, item.points))
    if (focus && comparable && series.length > 1) {
      let lastCross: (ReturnType<typeof crossings>[number] & { other: string }) | undefined
      for (const other of series) {
        if (other.key === focus) continue
        for (const found of crossings(rows, index, focus, other.key)) {
          if (!lastCross || found.position > lastCross.position) lastCross = { ...found, other: other.key }
        }
      }
      if (lastCross) {
        const passed = lastCross.leader === focus ? lastCross.other : focus
        facts.push({ kind: "cross", series: lastCross.leader, other: passed, index: lastCross.index, value: lastCross.value, position: lastCross.position })
        sentences.push(t.overtook(seriesLabel(lastCross.leader), seriesLabel(passed), indexLabel(lastCross.index)))
      }
      const ends = endsOf()
      const rank = ends.findIndex(({ key }) => key === focus)
      const own = ends[rank]
      if (rank === 0) sentences.push(t.endedHighest(seriesLabel(focus), format(own.end.value), indexLabel(own.end.index)))
      else if (rank === ends.length - 1) sentences.push(t.endedLowest(seriesLabel(focus), format(own.end.value), indexLabel(own.end.index)))
    }
  } else if (series.length <= 3 || !comparable) {
    const parts = series
      .map(({ key, points }) => ({ change: changeOf(key, points), points }))
      .filter((item) => item.change)
      .map((item) => changeText(tools, item.change!, item.points, true))
    const first = series[0].points
    if (parts.length) {
      const span = t.span(indexLabel(first[0].index), indexLabel(first[first.length - 1].index))
      sentences.push(`${span}${parts.join(tools.locale === "de" ? "; " : ", ")}.`)
    }
    if (comparable) {
      const [top] = endsOf()
      sentences.push(t.endedHighest(seriesLabel(top.key), format(top.end.value), indexLabel(top.end.index)))
    }
  } else {
    const ends = series.map(({ key, points }) => ({ key, end: points[points.length - 1], change: changeOf(key, points) }))
    const top = ends.reduce((best, item) => (item.end.value > best.end.value ? item : best))
    const low = ends.reduce((best, item) => (item.end.value < best.end.value ? item : best))
    sentences.push(t.many(series.length, seriesLabel(top.key), format(top.end.value), seriesLabel(low.key), format(low.end.value)))
    const moved = ends
      .filter((item) => item.change)
      .reduce<(typeof ends)[number] | undefined>((best, item) => {
        const size = (x: (typeof ends)[number]) => Math.abs(x.change!.relative ?? 0)
        return !best || size(item) > size(best) ? item : best
      }, undefined)
    if (moved?.change?.relative !== undefined) sentences.push(t.grewMost(seriesLabel(moved.key), percent(moved.change.relative, true)))
  }

  // crossing of the two series that end highest: who overtook whom
  if (!focus && comparable && series.length >= 2) {
    const [a, b] = endsOf()
    const found = crossings(rows, index, a.key, b.key)
    if (found.length) {
      const lastCross = found[found.length - 1]
      const other = lastCross.leader === a.key ? b.key : a.key
      facts.push({ kind: "cross", series: lastCross.leader, other, index: lastCross.index, value: lastCross.value, position: lastCross.position })
      if (found.length === 1) sentences.push(t.overtook(seriesLabel(lastCross.leader), seriesLabel(other), indexLabel(lastCross.index)))
      else if (series.length <= 3) sentences.push(t.swapped(seriesLabel(a.key), seriesLabel(b.key), String(found.length)))
    }
  }

  // stacks: the total, or the share of the biggest part
  if ((props.stack === "stacked" || props.stack === "percent") && series.length >= 2) {
    const totals = rows
      .map((row, position) => ({ position, value: series.reduce((sum, { key }) => sum + (isNumber(row[key]) ? (row[key] as number) : 0), 0) }))
      .filter((item) => item.value !== 0)
    if (totals.length >= 2) {
      const from = totals[0]
      const to = totals[totals.length - 1]
      if (props.stack === "stacked") {
        const amount = from.value > 0 ? percent((to.value - from.value) / from.value, true) : signed(to.value - from.value)
        facts.push({ kind: "total", value: to.value, from: from.value, to: to.value })
        sentences.push(t.together(format(from.value), format(to.value), amount))
      } else {
        const lastRow = rows[to.position]
        const firstRow = rows[from.position]
        const biggest = series.reduce((best, item) => (Number(lastRow[item.key] ?? 0) > Number(lastRow[best.key] ?? 0) ? item : best))
        const end = Number(lastRow[biggest.key] ?? 0) / to.value
        const start = Number(firstRow[biggest.key] ?? 0) / from.value
        sentences.push(t.shareEnd(seriesLabel(biggest.key), percent(end), percent(start)))
      }
    }
  }

  return { text: sentences.join(" "), sentences, facts }
}

/** Bar chart: highest and lowest, ratio, total; with several series who leads where; stacked: the totals. */
function explainBars(rows: readonly Row[], props: ExplainProps, tools: Tools): Explanation {
  const { t, format, times, seriesLabel, indexLabel } = tools
  const index = props.index ?? ""
  const keys = seriesKeys(props)
  const sentences: string[] = []
  const facts: ExplainFact[] = []
  const series = keys.map((key) => ({ key, points: pointsOf(rows, index, key) })).filter((item) => item.points.length)
  if (!series.length) return { text: "", sentences, facts }

  for (const item of series) {
    const { max, min } = extremes(item.points)
    facts.push({ kind: "max", series: item.key, ...max })
    facts.push({ kind: "min", series: item.key, ...min })
  }

  if (series.length === 1 || props.stacked) {
    // one value per category: the series itself, or the stacked total
    const points =
      series.length === 1
        ? series[0].points
        : rows
            .map((row, position) => ({
              index: String(row[index] ?? ""),
              position,
              value: series.reduce((sum, { key }) => sum + (isNumber(row[key]) ? (row[key] as number) : 0), 0),
            }))
            .filter((point) => series.some(({ key }) => isNumber(rows[point.position][key])))
    if (points.length === 1) {
      sentences.push(t.single(indexLabel(points[0].index), format(points[0].value)))
      return { text: sentences.join(" "), sentences, facts }
    }
    const { max, min } = extremes(points)
    if (max.value === min.value) {
      sentences.push(t.allEqual(points.length, format(max.value)))
      return { text: sentences.join(" "), sentences, facts }
    }
    if (series.length === 1) sentences.push(t.barMax(indexLabel(max.index), format(max.value), indexLabel(min.index), format(min.value)))
    else sentences.push(t.stackMax(indexLabel(max.index), format(max.value), indexLabel(min.index), format(min.value)))
    if (min.value > 0 && max.value / min.value >= 1.5) sentences.push(t.barRatio(times(max.value / min.value)))
    if (series.length === 1 && points.every((point) => point.value >= 0)) {
      const total = points.reduce((sum, point) => sum + point.value, 0)
      facts.push({ kind: "total", value: total })
      sentences.push(t.barTotal(points.length, format(Number(total.toPrecision(12)))))
    }
    return { text: sentences.join(" "), sentences, facts }
  }

  // several series side by side: who is highest in how many categories
  const categories = rows.filter((row) => series.some(({ key }) => isNumber(row[key])))
  const wins = new Map<string, number>()
  for (const row of categories) {
    let best: string | undefined
    for (const { key } of series) {
      const value = row[key]
      if (isNumber(value) && (best === undefined || value > (row[best] as number))) best = key
    }
    if (best) wins.set(best, (wins.get(best) ?? 0) + 1)
  }
  const ranked = [...wins].sort((a, b) => b[1] - a[1])
  const leader = ranked[0]
  const focus = focusKey(props, series.map(({ key }) => key))
  if (leader) facts.push({ kind: "lead", series: leader[0], count: leader[1], of: categories.length })
  if (focus) {
    // the highlighted series against each of the others
    const parts = series
      .filter(({ key }) => key !== focus)
      .map(({ key }) => {
        const both = rows.filter((row) => isNumber(row[focus]) && isNumber(row[key]))
        const above = both.filter((row) => (row[focus] as number) > (row[key] as number)).length
        return t.higherPart(seriesLabel(key), above, both.length)
      })
    sentences.push(t.higherThan(seriesLabel(focus), listOf(parts, tools.locale)))
  } else if (leader && ranked[1] && ranked[1][1] === leader[1]) {
    sentences.push(t.tied(seriesLabel(leader[0]), seriesLabel(ranked[1][0]), leader[1], categories.length))
  } else if (leader) {
    if (series.length === 2) {
      const other = series.find(({ key }) => key !== leader[0])!.key
      sentences.push(t.higherIn(seriesLabel(leader[0]), seriesLabel(other), leader[1], categories.length))
    } else {
      sentences.push(t.leadsIn(seriesLabel(leader[0]), leader[1], categories.length))
    }
  }
  const top = facts
    .filter((fact): fact is Extract<ExplainFact, { kind: "max" | "min" }> => fact.kind === "max" && (!focus || fact.series === focus))
    .reduce((best, fact) => (fact.value > best.value ? fact : best))
  sentences.push(t.largestValue(seriesLabel(top.series), indexLabel(top.index), format(top.value)))
  return { text: sentences.join(" "), sentences, facts }
}

/** Radar: strongest and weakest axis; with several series who scores higher on how many axes. */
function explainRadar(rows: readonly Row[], props: ExplainProps, tools: Tools): Explanation {
  const { t, format, seriesLabel, indexLabel } = tools
  const index = props.index ?? ""
  const series = seriesKeys(props)
    .map((key) => ({ key, points: pointsOf(rows, index, key) }))
    .filter((item) => item.points.length)
  const sentences: string[] = []
  const facts: ExplainFact[] = []
  if (!series.length) return { text: "", sentences, facts }

  for (const item of series) {
    const { max, min } = extremes(item.points)
    facts.push({ kind: "max", series: item.key, ...max })
    facts.push({ kind: "min", series: item.key, ...min })
  }
  const focus = focusKey(props, series.map(({ key }) => key))
  if (series.length === 1 || focus) {
    const item = series.find(({ key }) => key === focus) ?? series[0]
    const { max, min } = extremes(item.points)
    if (max.value === min.value) sentences.push(t.allEqual(item.points.length, format(max.value)))
    else sentences.push(t.radarOne(seriesLabel(item.key), indexLabel(max.index), format(max.value), indexLabel(min.index), format(min.value)))
    if (focus && series.length > 1) {
      const parts = series
        .filter(({ key }) => key !== focus)
        .map(({ key }) => {
          const both = rows.filter((row) => isNumber(row[focus]) && isNumber(row[key]))
          const above = both.filter((row) => (row[focus] as number) > (row[key] as number)).length
          return t.axesPart(seriesLabel(key), above, both.length)
        })
      sentences.push(t.higherThan(seriesLabel(focus), listOf(parts, tools.locale)))
    }
    return { text: sentences.join(" "), sentences, facts }
  }

  const bars = explainBars(rows, { ...props, stacked: false }, tools)
  const lead = bars.facts.find((fact): fact is Extract<ExplainFact, { kind: "lead" }> => fact.kind === "lead")
  if (lead) {
    facts.push(lead)
    if (series.length === 2) {
      const other = series.find(({ key }) => key !== lead.series)!.key
      sentences.push(t.radarTwo(seriesLabel(lead.series), seriesLabel(other), lead.count, lead.of))
    } else sentences.push(t.radarMany(seriesLabel(lead.series), lead.count, lead.of))
  }
  const parts = series.slice(0, 3).map(({ key, points }) => t.strongestPart(seriesLabel(key), indexLabel(extremes(points).max.index)))
  sentences.push(t.strongest(parts.join(", ")))
  return { text: sentences.join(" "), sentences, facts }
}

/** Pie: the largest share and the next, the smallest, the total. */
function explainPie(rows: readonly Row[], props: ExplainProps, tools: Tools): Explanation {
  const { t, format, percent, indexLabel } = tools
  const nameKey = props.nameKey ?? props.index ?? ""
  const valueKey = props.valueKey ?? seriesKeys(props)[0] ?? ""
  // the slices the pie draws: values above zero
  const slices = pointsOf(rows, nameKey, valueKey).filter((point) => point.value > 0)
  const sentences: string[] = []
  const facts: ExplainFact[] = []
  if (!slices.length) return { text: "", sentences, facts }

  const total = Number(slices.reduce((sum, slice) => sum + slice.value, 0).toPrecision(12))
  const sorted = [...slices].sort((a, b) => b.value - a.value || a.position - b.position)
  for (const slice of sorted) facts.push({ kind: "share", index: slice.index, value: slice.value, share: slice.value / total, position: slice.position })
  facts.push({ kind: "total", value: total })
  facts.push({ kind: "max", series: valueKey, ...sorted[0] })
  facts.push({ kind: "min", series: valueKey, ...sorted[sorted.length - 1] })

  if (sorted.length === 1) {
    sentences.push(t.pieWhole(indexLabel(sorted[0].index), format(sorted[0].value)))
    return { text: sentences.join(" "), sentences, facts }
  }
  const focus = focusKey(props, sorted.map((slice) => slice.index))
  if (focus) {
    const rank = sorted.findIndex((slice) => slice.index === focus)
    const own = sorted[rank]
    sentences.push(t.pieFocus(indexLabel(own.index), percent(own.value / total), format(own.value), format(total)))
    sentences.push(t.pieRank(rank + 1, sorted.length))
    if (rank > 0) sentences.push(`${t.pieTop(indexLabel(sorted[0].index), percent(sorted[0].value / total), format(sorted[0].value))}.`)
    return { text: sentences.join(" "), sentences, facts }
  }
  const [a, b] = sorted
  sentences.push(t.pieTop(indexLabel(a.index), percent(a.value / total), format(a.value)) + t.pieNext(indexLabel(b.index), percent(b.value / total)))
  if (sorted.length >= 3) {
    const z = sorted[sorted.length - 1]
    sentences.push(t.pieSmall(indexLabel(z.index), percent(z.value / total), sorted.length, format(total)))
  }
  return { text: sentences.join(" "), sentences, facts }
}

/** Radial: highest and lowest ring, against the goal when there is one. */
function explainRadial(rows: readonly Row[], props: ExplainProps, tools: Tools): Explanation {
  const { t, format, percent, indexLabel } = tools
  const nameKey = props.nameKey ?? props.index ?? ""
  const valueKey = props.valueKey ?? seriesKeys(props)[0] ?? ""
  const points = pointsOf(rows, nameKey, valueKey)
  const sentences: string[] = []
  const facts: ExplainFact[] = []
  if (!points.length) return { text: "", sentences, facts }

  const { max, min } = extremes(points)
  facts.push({ kind: "max", series: valueKey, ...max })
  facts.push({ kind: "min", series: valueKey, ...min })
  const show = (value: number) => (isNumber(props.max) && props.max > 0 ? t.ofMax(format(value), format(props.max), percent(value / props.max)) : format(value))
  const focus = focusKey(props, points.map((point) => point.index))
  const own = points.find((point) => point.index === focus)
  if (own && points.length > 1) sentences.push(t.single(indexLabel(own.index), show(own.value)))
  if (points.length === 1) sentences.push(t.single(indexLabel(max.index), show(max.value)))
  else if (max.value === min.value) sentences.push(t.allEqual(points.length, show(max.value)))
  else sentences.push(t.radialTop(indexLabel(max.index), show(max.value), indexLabel(min.index), show(min.value)))
  return { text: sentences.join(" "), sentences, facts }
}

type Pair = { name: string; position: number; from: number; to: number }

/** Two values per row: the rows that have both, in row order. */
function pairsOf(rows: readonly Row[], index: string, a: string, b: string): Pair[] {
  const out: Pair[] = []
  rows.forEach((row, position) => {
    if (isNumber(row[a]) && isNumber(row[b])) out.push({ name: String(row[index] ?? ""), position, from: row[a] as number, to: row[b] as number })
  })
  return out
}

/** Slope and dumbbell: how many rose and who moved most (slope), where the gap is largest and smallest (dumbbell). */
function explainPairs(rows: readonly Row[], props: ExplainProps, tools: Tools, kind: "slope" | "dumbbell"): Explanation {
  const { t, format, percent, signed, seriesLabel, indexLabel } = tools
  const index = props.index ?? ""
  const [a, b] = seriesKeys(props)
  if (!a || !b) return explainBars(rows, props, tools)
  const pairs = pairsOf(rows, index, a, b)
  if (!pairs.length) return explainBars(rows, props, tools)
  const sentences: string[] = []
  const facts: ExplainFact[] = []
  for (const pair of pairs) {
    const change = pair.to - pair.from
    facts.push({ kind: "change", series: pair.name, from: { index: a, value: pair.from, position: pair.position }, to: { index: b, value: pair.to, position: pair.position }, change, relative: pair.from > 0 ? change / pair.from : undefined })
  }
  const top = pairs.reduce((best, pair) => (pair.to > best.to ? pair : best))
  const bottom = pairs.reduce((best, pair) => (pair.to < best.to ? pair : best))
  facts.push({ kind: "max", series: b, index: top.name, value: top.to, position: top.position })
  facts.push({ kind: "min", series: b, index: bottom.name, value: bottom.to, position: bottom.position })
  const amount = (pair: Pair) => (pair.from > 0 ? percent((pair.to - pair.from) / pair.from, true) : signed(pair.to - pair.from))

  if (kind === "slope") {
    const rose = pairs.filter((pair) => pair.to > pair.from)
    const fell = pairs.filter((pair) => pair.to < pair.from)
    if (!rose.length && !fell.length) {
      sentences.push(t.allSame(pairs.length))
      return { text: sentences.join(" "), sentences, facts }
    }
    if (pairs.length > 1) sentences.push(t.pairsRose(rose.length, pairs.length, seriesLabel(a), seriesLabel(b)))
    const up = rose.reduce<Pair | undefined>((best, pair) => (!best || pair.to - pair.from > best.to - best.from ? pair : best), undefined)
    const down = fell.reduce<Pair | undefined>((best, pair) => (!best || pair.to - pair.from < best.to - best.from ? pair : best), undefined)
    if (up) sentences.push(t.roseMost(indexLabel(up.name), format(up.from), format(up.to), amount(up)))
    if (down) sentences.push(t.fellMost(indexLabel(down.name), format(down.from), format(down.to), amount(down)))
    return { text: sentences.slice(0, 3).join(" "), sentences: sentences.slice(0, 3), facts }
  }

  const gap = (pair: Pair) => Math.abs(pair.to - pair.from)
  const widest = pairs.reduce((best, pair) => (gap(pair) > gap(best) ? pair : best))
  const narrowest = pairs.reduce((best, pair) => (gap(pair) < gap(best) ? pair : best))
  if (pairs.length === 1 || widest === narrowest) sentences.push(t.gapOnly(indexLabel(widest.name), format(widest.from), format(widest.to)))
  else sentences.push(t.gapLargest(indexLabel(widest.name), format(widest.from), format(widest.to)) + t.gapSmallest(indexLabel(narrowest.name), format(narrowest.from), format(narrowest.to)))
  if (pairs.length > 1) {
    const above = pairs.filter((pair) => pair.to > pair.from).length
    sentences.push(above >= pairs.length - above ? t.aboveIn(seriesLabel(b), seriesLabel(a), above, pairs.length) : t.aboveIn(seriesLabel(a), seriesLabel(b), pairs.length - above, pairs.length))
  }
  return { text: sentences.join(" "), sentences, facts }
}

/** Pyramid: the total of each group, the largest band and where one group outnumbers the other. */
function explainPyramid(rows: readonly Row[], props: ExplainProps, tools: Tools): Explanation {
  const { t, format, seriesLabel, indexLabel } = tools
  const index = props.index ?? ""
  const [a, b] = seriesKeys(props)
  if (!a || !b) return explainBars(rows, props, tools)
  // a left side given as negative numbers counts by its size
  const pairs = pairsOf(rows, index, a, b).map((pair) => ({ ...pair, from: Math.abs(pair.from), to: Math.abs(pair.to) }))
  if (!pairs.length) return explainBars(rows, props, tools)
  const sentences: string[] = []
  const facts: ExplainFact[] = []
  const sum = (values: number[]) => Number(values.reduce((total, value) => total + value, 0).toPrecision(12))
  const totalA = sum(pairs.map((pair) => pair.from))
  const totalB = sum(pairs.map((pair) => pair.to))
  facts.push({ kind: "total", value: totalA + totalB, from: totalA, to: totalB })
  if (pairs.length > 1) sentences.push(t.groupTotals(seriesLabel(a), format(totalA), seriesLabel(b), format(totalB)))
  const largest = pairs.reduce((best, pair) => (pair.from + pair.to > best.from + best.to ? pair : best))
  sentences.push(t.largestBand(indexLabel(largest.name), seriesLabel(a), format(largest.from), seriesLabel(b), format(largest.to)))
  const raw = rows[largest.position]
  if (isNumber(raw[a]) && Math.abs(raw[a] as number) === largest.from && (raw[a] as number) >= 0) facts.push({ kind: "max", series: a, index: largest.name, value: largest.from, position: largest.position })
  const more = pairs.filter((pair) => pair.from > pair.to).length
  const fewer = pairs.filter((pair) => pair.from < pair.to).length
  if (pairs.length > 1 && (more || fewer)) {
    sentences.push(more >= fewer ? t.outnumber(seriesLabel(a), seriesLabel(b), more, pairs.length) : t.outnumber(seriesLabel(b), seriesLabel(a), fewer, pairs.length))
  }
  return { text: sentences.join(" "), sentences, facts }
}

/** Diverging: with one field the bars; with levels the item with the most positive and the most negative answers. */
function explainDiverging(rows: readonly Row[], props: ExplainProps, tools: Tools): Explanation {
  const { t, percent, indexLabel } = tools
  const index = props.index ?? ""
  const keys = seriesKeys(props)
  if (keys.length < 2) return explainBars(rows, props, tools)
  const middle = props.neutral && keys.includes(props.neutral) ? props.neutral : keys.length % 2 === 1 ? keys[(keys.length - 1) / 2] : undefined
  const at = middle ? keys.indexOf(middle) : keys.length / 2
  const negative = keys.slice(0, Math.floor(at))
  const positive = keys.slice(middle ? at + 1 : Math.ceil(at))
  const sentences: string[] = []
  const facts: ExplainFact[] = []
  const items = rows
    .map((row, position) => {
      const total = keys.reduce((sum, key) => sum + (isNumber(row[key]) ? Math.abs(row[key] as number) : 0), 0)
      const part = (list: string[]) => list.reduce((sum, key) => sum + (isNumber(row[key]) ? Math.abs(row[key] as number) : 0), 0) / (total || 1)
      return { name: String(row[index] ?? ""), position, total, plus: part(positive), minus: part(negative) }
    })
    .filter((item) => item.total > 0)
  if (!items.length) return { text: "", sentences, facts }
  for (const item of items) facts.push({ kind: "share", index: item.name, value: item.plus, share: item.plus, position: item.position, negative: item.minus })
  if (items.length === 1) {
    sentences.push(t.onlyPositive(indexLabel(items[0].name), percent(items[0].plus), percent(items[0].minus)))
    return { text: sentences.join(" "), sentences, facts }
  }
  const best = items.reduce((top, item) => (item.plus > top.plus ? item : top))
  const worst = items.reduce((top, item) => (item.minus > top.minus ? item : top))
  sentences.push(t.mostPositive(indexLabel(best.name), percent(best.plus)) + t.mostNegative(indexLabel(worst.name), percent(worst.minus)))
  return { text: sentences.join(" "), sentences, facts }
}

/** Pearson's correlation of two lists of the same length. */
export function correlation(xs: readonly number[], ys: readonly number[]) {
  const n = Math.min(xs.length, ys.length)
  if (n < 3) return undefined
  let mx = 0
  let my = 0
  for (let i = 0; i < n; i += 1) {
    mx += xs[i]
    my += ys[i]
  }
  mx /= n
  my /= n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (let i = 0; i < n; i += 1) {
    sxy += (xs[i] - mx) * (ys[i] - my)
    sxx += (xs[i] - mx) ** 2
    syy += (ys[i] - my) ** 2
  }
  return sxx === 0 || syy === 0 ? undefined : sxy / Math.sqrt(sxx * syy)
}

/** Scatter: direction and strength of the relationship, and the highest point. */
function explainScatter(rows: readonly Row[], props: ExplainProps, tools: Tools): Explanation {
  const { t, format, r2, seriesLabel } = tools
  const x = props.x ?? ""
  const y = props.y ?? ""
  const points = rows
    .map((row, position) => ({ x: row[x], y: row[y], position }))
    .filter((point): point is { x: number; y: number; position: number } => isNumber(point.x) && isNumber(point.y))
  const sentences: string[] = []
  const facts: ExplainFact[] = []
  if (!points.length) return { text: "", sentences, facts }

  const xLabel = seriesLabel(x)
  const yLabel = seriesLabel(y)
  const r = correlation(points.map((point) => point.x), points.map((point) => point.y))
  if (r !== undefined) {
    facts.push({ kind: "correlation", r, count: points.length, x, y })
    const size = Math.abs(r)
    if (size >= 0.3) {
      const strength = t.strength[size >= 0.6 ? "strong" : "moderate"]
      const lead = r > 0 ? t.scatterPos(xLabel, yLabel) : t.scatterNeg(xLabel, yLabel)
      sentences.push(lead + t.scatterStrength(`${strength} ${r > 0 ? t.positive : t.negative}`, r2(r), points.length))
    } else if (size >= 0.1) sentences.push(t.scatterWeak(xLabel, yLabel, r2(r), points.length))
    else sentences.push(t.scatterNone(xLabel, yLabel, r2(r), points.length))
  }
  const top = points.reduce((best, point) => (point.y > best.y ? point : best))
  facts.push({ kind: "max", series: y, index: String(top.x), value: top.y, position: top.position })
  sentences.push(t.scatterTop(yLabel, format(top.y), xLabel, format(top.x)))
  return { text: sentences.join(" "), sentences, facts }
}

/** Races: who leads at the start and at the end, and how often the lead changed. */
function explainRace(rows: readonly Row[], props: ExplainProps, tools: Tools): Explanation {
  const { t, format, seriesLabel, indexLabel } = tools
  const index = props.index ?? ""
  const keys = seriesKeys(props)
  const sentences: string[] = []
  const facts: ExplainFact[] = []
  const leaderOf = (row: Row) => {
    let best: string | undefined
    for (const key of keys) if (isNumber(row[key]) && (best === undefined || (row[key] as number) > (row[best] as number))) best = key
    return best
  }
  const steps = rows.map((row, position) => ({ row, position, leader: leaderOf(row) })).filter((step) => step.leader)
  if (!steps.length) return { text: "", sentences, facts }

  const first = steps[0]
  const last = steps[steps.length - 1]
  let changes = 0
  for (let i = 1; i < steps.length; i += 1) if (steps[i].leader !== steps[i - 1].leader) changes += 1
  const start = first.row[first.leader!] as number
  const end = last.row[last.leader!] as number
  facts.push({ kind: "max", series: last.leader!, index: String(last.row[index] ?? ""), value: end, position: last.position })
  if (first.leader === last.leader && changes === 0) {
    sentences.push(t.raceSame(seriesLabel(first.leader!), indexLabel(first.row[index]), indexLabel(last.row[index]), format(start), format(end)))
  } else {
    sentences.push(
      t.raceChange(seriesLabel(first.leader!), indexLabel(first.row[index]), format(start), seriesLabel(last.leader!), indexLabel(last.row[index]), format(end))
    )
    if (changes > 0) sentences.push(t.leadChanges(changes))
  }
  return { text: sentences.join(" "), sentences, facts }
}

/** Tile map: highest and lowest region at the last point in time. */
function explainTileMap(rows: readonly Row[], props: ExplainProps, tools: Tools): Explanation {
  const { t, format, seriesLabel, indexLabel } = tools
  const index = props.index ?? ""
  const keys = props.series?.length
    ? seriesKeys(props)
    : [...new Set(rows.flatMap((row) => Object.keys(row)))].filter((key) => key !== index && rows.some((row) => isNumber(row[key])))
  const sentences: string[] = []
  const facts: ExplainFact[] = []
  const last = [...rows].reverse().find((row) => keys.some((key) => isNumber(row[key])))
  if (!last) return { text: "", sentences, facts }
  const values = keys.filter((key) => isNumber(last[key])).map((key) => ({ key, value: last[key] as number }))
  const max = values.reduce((best, item) => (item.value > best.value ? item : best))
  const min = values.reduce((best, item) => (item.value < best.value ? item : best))
  const position = rows.indexOf(last)
  facts.push({ kind: "max", series: max.key, index: String(last[index] ?? ""), value: max.value, position })
  facts.push({ kind: "min", series: min.key, index: String(last[index] ?? ""), value: min.value, position })
  sentences.push((t.mapLast(indexLabel(last[index]), seriesLabel(max.key), format(max.value), seriesLabel(min.key), format(min.value))))
  return { text: sentences.join(" "), sentences, facts }
}

/**
 * A plain-language explanation of a chart, from its data and props: the numbers in the text are the numbers the
 * chart draws (pass the chart's `valueFormatter` as `format` so they also look the same). `contract` is a chart
 * contract or the name of a chart. Returns an empty text when there is nothing to explain.
 *
 * @example explain(rows, lineContract, { index: "month", series: ["visitors"], config }, { locale: "de" }).text
 */
export function explain(
  data: readonly object[] | null | undefined,
  contract: ChartContract | ExplainKind,
  props: ExplainProps = {},
  options: ExplainOptions = {}
): Explanation {
  const rows = (Array.isArray(data) ? data : []).filter((row): row is Row => Boolean(row) && typeof row === "object")
  const kind = typeof contract === "string" ? contract : contract.name
  const tools = toolsFor(props, options)
  if (!CHART_KINDS.includes(kind)) return { text: "", sentences: [], facts: [] }
  const result =
    kind === "bar"
      ? explainBars(rows, props, tools)
      : kind === "pictogram"
        ? explainBars(rows, { ...props, index: props.nameKey ?? props.index, series: [props.valueKey ?? seriesKeys(props)[0] ?? ""] }, tools)
      : kind === "slope" || kind === "dumbbell"
        ? explainPairs(rows, props, tools, kind)
      : kind === "pyramid"
        ? explainPyramid(rows, props, tools)
      : kind === "diverging"
        ? explainDiverging(rows, props, tools)
      : kind === "radar"
        ? explainRadar(rows, props, tools)
        : kind === "pie"
          ? explainPie(rows, props, tools)
          : kind === "radial"
            ? explainRadial(rows, props, tools)
            : kind === "scatter"
              ? explainScatter(rows, props, tools)
              : kind === "bar-race" || kind === "line-race"
                ? explainRace(rows, props, tools)
                : kind === "tile-map"
                  ? explainTileMap(rows, props, tools)
                  : explainTrend(rows, props, tools)
  const lead = focusSentence(rows, kind, props, tools)
  const sentences = lead ? [lead, ...result.sentences.filter((sentence) => sentence !== lead)].slice(0, 3) : result.sentences
  return { ...result, sentences, text: sentences.join(" ") }
}

/**
 * The charts whose `highlight` names rows (items, categories, questions) rather than series: the text leads with
 * the highlighted row. Undefined when nothing, or more than one row, is highlighted.
 */
function focusSentence(rows: readonly Row[], kind: ExplainKind, props: ExplainProps, tools: Tools): string | undefined {
  if (kind !== "pictogram" && kind !== "slope" && kind !== "dumbbell" && kind !== "diverging") return undefined
  const { t, format, percent, signed, seriesLabel, indexLabel } = tools
  const index = (kind === "pictogram" ? props.nameKey : props.index) ?? ""
  const names = rows.map((row) => String(row[index] ?? ""))
  const focus = focusKey(props, names)
  if (focus === undefined) return undefined
  const row = rows[names.indexOf(focus)]
  const keys = seriesKeys(props)

  if (kind === "pictogram") {
    const key = props.valueKey ?? keys[0] ?? ""
    const value = row[key]
    if (!isNumber(value)) return undefined
    const larger = rows.filter((other) => isNumber(other[key]) && (other[key] as number) > value).length
    const counted = rows.filter((other) => isNumber(other[key])).length
    return t.itemRank(indexLabel(focus), format(value), larger + 1, counted)
  }
  if (kind === "diverging") {
    if (keys.length < 2) {
      const value = row[keys[0] ?? ""]
      return isNumber(value) ? t.single(indexLabel(focus), signed(value)) : undefined
    }
    const middle = props.neutral && keys.includes(props.neutral) ? props.neutral : keys.length % 2 === 1 ? keys[(keys.length - 1) / 2] : undefined
    const at = middle ? keys.indexOf(middle) : keys.length / 2
    const sum = (list: readonly string[]) => list.reduce((total, key) => total + (isNumber(row[key]) ? Math.abs(row[key] as number) : 0), 0)
    const total = sum(keys)
    if (!total) return undefined
    return t.onlyPositive(indexLabel(focus), percent(sum(keys.slice(middle ? at + 1 : Math.ceil(at))) / total), percent(sum(keys.slice(0, Math.floor(at))) / total))
  }
  const [a, b] = keys
  if (!a || !b || !isNumber(row[a]) || !isNumber(row[b])) return undefined
  const from = row[a] as number
  const to = row[b] as number
  const tail = kind === "dumbbell" ? t.gapOf(format(Math.abs(to - from))) : from > 0 ? percent((to - from) / from, true) : signed(to - from)
  return t.pairFocus(indexLabel(focus), seriesLabel(a), format(from), seriesLabel(b), format(to), tail)
}

/** What the automatic insight callouts can point at. */
export const INSIGHT_KINDS = ["max", "min", "change", "cross"] as const
export type InsightKind = (typeof INSIGHT_KINDS)[number]

/** The insights a chart type shows when `insights` is `true`. */
export function defaultInsights(kind: ExplainKind): InsightKind[] {
  if (kind === "line" || kind === "area" || kind === "composed") return ["max", "change", "cross"]
  if (kind === "bar" || kind === "radar" || kind === "diverging") return ["max", "min"]
  if (kind === "slope" || kind === "dumbbell") return ["change"]
  return ["max"]
}

const INSIGHT_TEXT = {
  en: {
    max: "Peak",
    min: "Low",
    highest: "Highest",
    lowest: "Lowest",
    largest: "Largest",
    rise: "biggest rise",
    drop: "biggest drop",
    cross: (a: string, b: string) => `${a} passes ${b}`,
    gap: "Largest gap",
    mostPositive: "Most positive",
    mostNegative: "Most negative",
  },
  de: {
    max: "Höchstwert",
    min: "Tiefstwert",
    highest: "Höchster Wert",
    lowest: "Niedrigster Wert",
    largest: "Größter Anteil",
    rise: "größter Anstieg",
    drop: "größter Rückgang",
    cross: (a: string, b: string) => `${a} jetzt vor ${b}`,
    gap: "Größter Abstand",
    mostPositive: "Am meisten Zustimmung",
    mostNegative: "Am meisten Ablehnung",
  },
} as const

/** An automatic callout: a point annotation and the fact it comes from. */
export type InsightAnnotation = {
  type: "point"
  x: string | number
  y?: number
  series?: string
  label: string
  priority: number
  insight: InsightKind
}

/**
 * Point annotations for the most telling facts of an explanation: the maximum, the minimum, the biggest change
 * between neighbours, the last crossing of the two leading series. Short labels in the chart's language. Leave `y`
 * out so the chart places the callout on its own mark (the top of a stack, for example); scatter plots get `y`.
 */
export function insightAnnotations(
  explanation: Explanation,
  kind: ExplainKind,
  kinds: readonly InsightKind[] = defaultInsights(kind),
  options: ExplainOptions & ExplainProps = {}
): InsightAnnotation[] {
  const tools = toolsFor(options, options)
  const words = INSIGHT_TEXT[tools.locale]
  const { format, signed, seriesLabel } = tools
  const keys = new Set(explanation.facts.flatMap((fact) => ("series" in fact ? [fact.series] : [])))
  // slope and dumbbell: the facts name rows, not series; one pair of values per row
  const paired = kind === "slope" || kind === "dumbbell"
  const many = keys.size > 1 && kind !== "pie" && kind !== "radial" && !paired
  const named = (series: string, text: string) => (many ? `${seriesLabel(series)}: ${text}` : text)
  const out: InsightAnnotation[] = []
  const at = (index: string) => (kind === "scatter" ? Number(index) : index)
  // over time a maximum is a peak; across categories it is the highest value
  const overTime = kind === "line" || kind === "area" || kind === "composed" || kind === "line-race"
  const maxWord = overTime ? words.max : words.highest
  const minWord = overTime ? words.min : words.lowest

  // with a highlighted series, its own extremes
  const focus = kind === "pie" || kind === "radial" || paired ? undefined : focusKey(options, [...keys])
  const pick = (which: "max" | "min") => {
    const found = explanation.facts.filter(
      (fact): fact is Extract<ExplainFact, { kind: "max" | "min" }> => fact.kind === which && (!focus || fact.series === focus)
    )
    if (!found.length) return undefined
    return found.reduce((best, fact) => (which === "max" ? fact.value > best.value : fact.value < best.value) ? fact : best)
  }

  // a scale of answers: the rows with the most positive and the most negative share, on the side they measure
  const shares = explanation.facts.filter((fact): fact is Extract<ExplainFact, { kind: "share" }> => fact.kind === "share")
  if (kind === "diverging" && shares.length) {
    const percent = (value: number) => new Intl.NumberFormat(tools.locale, { style: "percent", maximumFractionDigits: 0 }).format(value)
    if (kinds.includes("max")) {
      const best = shares.reduce((top, fact) => (fact.share > top.share ? fact : top))
      out.push({ type: "point", x: best.index, series: "positive", label: `${words.mostPositive} ${percent(best.share)}`, priority: 3, insight: "max" })
    }
    if (kinds.includes("min")) {
      const worst = shares.reduce((top, fact) => ((fact.negative ?? 0) > (top.negative ?? 0) ? fact : top))
      if (worst.negative) out.push({ type: "point", x: worst.index, series: "negative", label: `${words.mostNegative} ${percent(worst.negative)}`, priority: 2, insight: "min" })
    }
    return out
  }

  if (kinds.includes("max")) {
    const max = pick("max")
    if (max) {
      const share = explanation.facts.find((fact): fact is Extract<ExplainFact, { kind: "share" }> => fact.kind === "share")
      const label =
        kind === "pie" && share
          ? `${words.largest} ${new Intl.NumberFormat(tools.locale, { style: "percent", maximumFractionDigits: 0 }).format(share.share)}`
          : named(max.series, `${maxWord} ${format(max.value)}`)
      out.push({ type: "point", x: at(max.index), series: max.series, y: kind === "scatter" ? max.value : undefined, label, priority: 3, insight: "max" })
    }
  }
  if (kinds.includes("min")) {
    const min = pick("min")
    const max = pick("max")
    if (min && !(max && min.index === max.index && min.series === max.series)) {
      out.push({ type: "point", x: at(min.index), series: min.series, label: named(min.series, `${minWord} ${format(min.value)}`), priority: 1, insight: "min" })
    }
  }
  if (kinds.includes("change") && paired) {
    // the row that moved most (slope) or has the widest gap (dumbbell), at its second value
    const changes = explanation.facts.filter((fact): fact is Extract<ExplainFact, { kind: "change" }> => fact.kind === "change")
    const most = changes.length ? changes.reduce((best, fact) => (Math.abs(fact.change) > Math.abs(best.change) ? fact : best)) : undefined
    if (most && most.change !== 0 && !out.some((item) => item.x === most.series)) {
      const text = kind === "dumbbell" ? `${words.gap} ${format(Math.abs(most.change))}` : `${signed(most.change)}, ${most.change > 0 ? words.rise : words.drop}`
      out.push({ type: "point", x: most.series, series: most.to.index, label: text, priority: 2, insight: "change" })
    }
  }
  if (kinds.includes("change") && !paired) {
    const jump = explanation.facts.find((fact): fact is Extract<ExplainFact, { kind: "jump" }> => fact.kind === "jump")
    if (jump && !out.some((item) => item.x === jump.to.index && item.series === jump.series)) {
      const text = `${signed(jump.change)}, ${jump.change > 0 ? words.rise : words.drop}`
      out.push({ type: "point", x: jump.to.index, series: jump.series, label: named(jump.series, text), priority: 2, insight: "change" })
    }
  }
  if (kinds.includes("cross")) {
    const crossing = explanation.facts.find((fact): fact is Extract<ExplainFact, { kind: "cross" }> => fact.kind === "cross")
    if (crossing) {
      out.push({
        type: "point",
        x: crossing.index,
        series: crossing.series,
        label: words.cross(seriesLabel(crossing.series), seriesLabel(crossing.other)),
        priority: 2,
        insight: "cross",
      })
    }
  }
  return out
}
