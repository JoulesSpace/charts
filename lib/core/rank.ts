/**
 * Auto-select: matches the detected columns against the chart contracts and ranks the charts that fit, each with
 * the props to draw it and the reasons in plain words ("index: month (point in time by month)"). Charts that were
 * considered and dropped come back too, with the rule from the contract that ruled them out.
 *
 * Deterministic and explainable on purpose: the same data always gets the same chart, and every choice can be
 * overridden with `chart`, `props` or a type schema in the detection.
 */
import { formatIssue, type Issue } from "@/lib/core/catalogue"
import { CHART_CONTRACTS } from "@/lib/core/all-contracts"
import { closest, isCategory, isMeasure, type Locale } from "@/lib/core/data-types"
import { CHART_NAMES, INTENT_NAMES, type ChartName, type Intent } from "@/lib/core/define"
import { describeColumn, nameTokens, type DetectedColumn, type DetectionResult } from "@/lib/core/detect"

export type Suggestion = {
  chart: ChartName
  title: string
  /** 0 to 1; higher fits better. */
  score: number
  /** Props for the chart component, without `data` and `config`. */
  props: Record<string, unknown>
  /** The fields the chart draws, in the order of `props`. */
  fields: string[]
  /** One sentence per reason, the most important first. */
  reasons: string[]
  /** The reasons in one line, for a caption. */
  summary: string
}

export type Rejection = { chart: ChartName; title: string; reason: string }

export type SuggestResult = {
  suggestions: Suggestion[]
  rejected: Rejection[]
  issues: (Issue & { text: string })[]
}

export type SuggestOptions = {
  locale?: Locale
  /** How many suggestions to return (default 3). */
  limit?: number
  /** What the chart should show; boosts charts made for it. */
  intent?: Intent
  /** Put this chart first, whatever the score. */
  chart?: ChartName | string
  /** Props that replace the chosen ones, such as `{ index: "region" }`. */
  props?: Record<string, unknown>
  /** Charts to leave out. */
  exclude?: ChartName[]
}

type Draft = { chart: ChartName; score: number; props: Record<string, unknown>; fields: string[]; reasons: string[] }

const T = (locale: Locale, en: string, de: string) => (locale === "de" ? de : en)

/** Words in a column name that mark a code, a sort key, a footnote or a part of a date, not an amount to plot. */
const NOT_AMOUNT_WORDS = ["sort", "code", "nr", "no", "id", "footnote", "fussnote", "fußnote", "flag", "rank", "rang", "month", "monat", "year", "jahr", "day", "week", "woche", "hour", "stunde", "date", "datum"]

/**
 * How much a numeric column looks like the amount a chart should show: a name that says count, money or share
 * counts for it, decimals count for it, few whole numbers or a name such as "...Sort", "footnote" or "month"
 * count against it (codes and date parts written as numbers).
 */
function amountScore(c: DetectedColumn): number {
  let score = 0
  const hint = c.reasons.find((r) => r.code === "nameHint")
  if (hint && typeof hint.vars?.type === "string" && isMeasure(hint.vars.type as DetectedColumn["type"])) score += 2
  const tokens = nameTokens(c.key)
  if (tokens.some((t) => NOT_AMOUNT_WORDS.includes(t) || (t.length > 4 && t.endsWith("sort")))) score -= 3
  const whole = c.samples.length > 0 && c.samples.every((s) => /^-?\d+$/.test(s.trim()))
  if (whole && c.cardinality <= 12 && !hint) score -= 2
  if (c.samples.some((s) => /\d[.,]\d/.test(s))) score += 1
  return score
}

/** The measures, the most plottable first (stable for equal scores, so the file order breaks ties). */
/** The codes that mean "no chart can be drawn from this data". */
export const NO_FIT_CODES = ["DATA_E_NO_CHART_FITS", "DATA_E_TOO_FEW_ROWS"] as const
export const isNoFitCode = (code: string) => (NO_FIT_CODES as readonly string[]).includes(code)

const measuresOf = (columns: DetectedColumn[]) =>
  columns
    .filter((c) => isMeasure(c.type) && c.cardinality > 0)
    .map((c, i) => ({ c, i, score: amountScore(c) }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map(({ c }) => c)

/** A column name that is a point in time: wide tables put one year or quarter per column. */
const TIME_KEY = /^(?:1[6-9]|20)\d{2}(?:\s*-?\s*(?:Q[1-4]|M?\d{2}|W\d{2}))?$/i
const groupsOf = (columns: DetectedColumn[], max = 50) =>
  columns.filter((c) => (isCategory(c.type) || (c.type === "geo" && (c.facets.geo === "country" || c.facets.geo === "region"))) && c.cardinality >= 2 && c.cardinality <= max)

/** Columns measured in the same unit can share one value axis. */
const unitOf = (c: DetectedColumn) => `${c.type}:${c.facets.currency ?? c.facets.unit ?? c.facets.percentScale ?? ""}`
const size = (c: DetectedColumn) => Math.max(Math.abs(typeof c.max === "number" ? c.max : 0), Math.abs(typeof c.min === "number" ? c.min : 0))
/** Same unit and roughly the same size (within ten times): otherwise the smaller series looks flat. */
const sameUnit = (columns: DetectedColumn[]) =>
  columns.filter((c) => {
    const first = columns[0]
    if (unitOf(c) !== unitOf(first)) return false
    const [a, b] = [size(c), size(first)]
    return !a || !b || Math.max(a, b) / Math.min(a, b) <= 10
  })

/** The values add up to about 1 or 100: shares of a whole. */
const isShareLike = (c: DetectedColumn) => (c.negatives ?? 0) === 0 && c.sum !== undefined && (Math.abs(c.sum - 1) < 0.02 || Math.abs(c.sum - 100) < 2)

/** Words in two column names that make them a pair of groups (women and men, plan and actual). */
const SEX_WORDS = [["female", "male"], ["women", "men"], ["woman", "man"], ["girls", "boys"], ["frauen", "männer"], ["weiblich", "männlich"], ["w", "m"], ["f", "m"]]
const PAIR_WORDS = [["min", "max"], ["low", "high"], ["plan", "actual"], ["plan", "ist"], ["soll", "ist"], ["target", "actual"], ["urban", "rural"], ["stadt", "land"]]
/** Words in two column names that make them a start and an end. */
const CHANGE_WORDS = [["before", "after"], ["then", "now"], ["start", "end"], ["old", "new"], ["vorher", "nachher"], ["alt", "neu"], ["damals", "heute"], ["first", "last"]]
/** A column named like a point in time: 2020, y2020, FY2020, 2020-Q1. */
const YEAR_KEY = /^(?:[a-z]{0,3}[\s_-]?)?(?:1[6-9]|20)\d{2}(?:\s*-?\s*(?:Q[1-4]|M?\d{2}|W\d{2}))?$/i
/** Levels of an answer scale in column names; the sign says on which side of the centre they go. */
const LIKERT_NEGATIVE = /disagree|dissatisfied|unsatisfied|unlikely|\bpoor\b|\bbad\b|\bnever\b|\brarely\b|ablehn|lehne|unzufrieden|nicht zufrieden|\bschlecht|\bnie\b|selten|unwahrscheinlich|stimme nicht|stimme eher nicht|stimme gar nicht/i
const LIKERT_POSITIVE = /agree|satisfied|likely|\bgood\b|excellent|\bgreat\b|\balways\b|\boften\b|zustimm|stimme zu|stimme voll|stimme eher zu|zufrieden|\bgut\b|sehr gut|\bimmer\b|\boft\b|häufig|wahrscheinlich/i
const LIKERT_NEUTRAL = /neutral|neither|undecided|unsure|weder|teils|unentschieden|weiß nicht/i
/** Words in a name that make a count of people: one icon per person reads well. */
const PEOPLE_WORDS = ["people", "persons", "population", "residents", "inhabitants", "users", "patients", "students", "children", "employees", "staff", "voters", "visitors", "deaths", "menschen", "personen", "einwohner", "bevölkerung", "nutzer", "patienten", "kinder", "beschäftigte", "mitarbeitende", "schüler", "wähler", "besucher", "todesfälle"]
/** Words in a name that make the bands of a pyramid. */
const BAND_WORDS = ["age", "ages", "alter", "altersgruppe", "altersklasse", "band", "cohort", "jahrgang", "bracket", "stufe", "klasse"]

const hasPair = (a: DetectedColumn, b: DetectedColumn, pairs: string[][]) => {
  const [x, y] = [nameTokens(a.key), nameTokens(b.key)]
  return pairs.some(([one, two]) => (x.includes(one) && y.includes(two)) || (x.includes(two) && y.includes(one)))
}
/** The side of a scale level: -1 left of the centre, 0 on it, 1 right; undefined for no level. ("disagree" holds "agree": negative first.) */
const likertSide = (c: DetectedColumn) => (LIKERT_NEGATIVE.test(c.key) ? -1 : LIKERT_NEUTRAL.test(c.key) ? 0 : LIKERT_POSITIVE.test(c.key) ? 1 : undefined)
const isLikertLevel = (c: DetectedColumn) => likertSide(c) !== undefined
/** One unit per icon at most 100 icons in all: 1, 2, 5, 10, 20, 50 ... */
function iconUnit(total: number) {
  const raw = total / 100
  if (raw <= 1) return 1
  const power = 10 ** Math.floor(Math.log10(raw))
  return ([1, 2, 5, 10].find((factor) => factor * power >= raw) ?? 10) * power
}

function line(locale: Locale, channel: string, column: DetectedColumn) {
  return `${channel}: ${column.key} (${describeColumn(column, locale)})`
}

function seriesLine(locale: Locale, columns: DetectedColumn[]) {
  const names = columns.map((c) => `${c.key} (${describeColumn(c, locale)})`).join(", ")
  return `${T(locale, "series", "Reihen")}: ${names}`
}

/** Draft encodings per chart; undefined when the chart cannot be built from the columns. */
function drafts(d: DetectionResult, locale: Locale): { drafts: Draft[]; rejected: Rejection[] } {
  const columns = d.columns
  const measures = measuresOf(columns)
  const temporal = columns.filter((c) => c.type === "temporal")
  const groups = groupsOf(columns)
  const out: Draft[] = []
  const rejected: Rejection[] = []
  const contract = (name: ChartName) => CHART_CONTRACTS[name]
  const rule = (name: ChartName, i: number) => contract(name).useFor[i][locale]
  const avoid = (name: ChartName, i: number) => contract(name).avoidFor[i].when[locale]
  const reject = (name: ChartName, reason: string) => rejected.push({ chart: name, title: contract(name).title[locale], reason })

  // a wide table: the columns are points in time (2005, 2006, ... or 2020-Q1, ...)
  const wide = columns.filter((c) => isMeasure(c.type) && TIME_KEY.test(c.key.trim()))
  const isWide = wide.length >= 3 && wide.length >= measures.length / 2
  if (isWide) {
    const label = columns.find((c) => !isMeasure(c.type) && c.isUnique && c.type !== "unknown" && c.type !== "temporal") ?? columns.find((c) => !isMeasure(c.type) && c.type !== "unknown")
    if (label) {
      const latest = wide[wide.length - 1]
      const span = `${wide[0].key.trim()} ${T(locale, "to", "bis")} ${latest.key.trim()}`
      const reasons = [
        line(locale, "index", label),
        seriesLine(locale, [latest]),
        T(locale, `The columns ${span} are points in time: the bars show the latest, ${latest.key.trim()}. For the trend, reshape to one row per point in time and draw a line.`, `Die Spalten ${span} sind Zeitpunkte: die Balken zeigen den letzten, ${latest.key.trim()}. Für den Verlauf in eine Zeile je Zeitpunkt umformen und eine Linie zeichnen.`),
      ]
      if (label.cardinality > 30) reasons.push(avoid("bar", 1))
      out.push({ chart: "bar", score: 0.9, props: { index: label.key, series: [latest.key], orientation: "horizontal" }, fields: [label.key, latest.key], reasons })
    }
  }

  // a time axis: line and area
  // one point in time (every row the same date) is no axis
  const time = temporal.find((c) => c.isUnique && c.cardinality >= 2) ?? temporal.find((c) => c.cardinality >= 2)
  const ordered = time ?? columns.find((c) => c.type === "ordinal" && c.isUnique)
  if (ordered && measures.length) {
    const series = sameUnit(measures.filter((m) => m.key !== ordered.key)).slice(0, 8)
    if (series.length) {
      const isTime = ordered.type === "temporal"
      const reasons = [line(locale, "index", ordered), seriesLine(locale, series), rule("line", isTime ? 0 : 2)]
      const smaller = measures.filter((m) => m.key !== ordered.key && unitOf(m) === unitOf(series[0]) && !series.includes(m))
      if (smaller.length) {
        const names = smaller.map((m) => m.key).join(", ")
        reasons.push(T(locale, `Left out: ${names}, at a very different size it would look flat on the same axis; add it with series, or use the composed chart.`, `Weggelassen: ${names}, bei ganz anderer Größe läge es flach auf derselben Achse; mit series hinzufügen, oder das kombinierte Diagramm nehmen.`))
      }
      if (!ordered.isUnique) reasons.push(T(locale, "Points in time repeat; sum them per period first, or draw one line per group.", "Zeitpunkte wiederholen sich; vorher je Zeitraum summieren, oder eine Linie je Gruppe zeichnen."))
      const many = d.rows > 24
      // repeated points in time (a long table): the line needs the data summed or split first
      const repeats = ordered.isUnique ? 0 : 0.2
      out.push({ chart: "line", score: (isTime ? 0.9 : 0.7) + (many ? 0.06 : 0) - (series.length > 5 ? 0.15 : 0) - repeats, props: { index: ordered.key, series: series.map((s) => s.key) }, fields: [ordered.key, ...series.map((s) => s.key)], reasons })

      const negatives = series.some((s) => (s.negatives ?? 0) > 0)
      const areaSeries = series.slice(0, 6)
      const stacked = areaSeries.length >= 2 && !negatives
      const areaReasons = [line(locale, "index", ordered), seriesLine(locale, areaSeries), rule("area", stacked ? 1 : 0)]
      if (negatives) areaReasons.push(avoid("area", 1))
      out.push({ chart: "area", score: negatives ? 0.3 : (isTime ? 0.84 : 0.62) + (stacked ? 0.02 : 0) - repeats, props: { index: ordered.key, series: areaSeries.map((s) => s.key), ...(stacked ? { stack: "stacked" } : {}) }, fields: [ordered.key, ...areaSeries.map((s) => s.key)], reasons: areaReasons })
    }
  } else if (measures.length) {
    reject("line", avoid("line", 0))
  }

  // categories: bar, pie, radial, radar
  const group = groups.find((g) => g.isUnique) ?? groups[0]
  if (group && measures.length) {
    const series = sameUnit(measures).slice(0, 6)
    const avgLength = group.samples.reduce((sum, s) => sum + s.length, 0) / Math.max(1, group.samples.length)
    const horizontal = avgLength > 12 || group.cardinality > 10
    const reasons = [line(locale, "index", group), seriesLine(locale, series), rule("bar", horizontal ? 1 : 0)]
    if (horizontal) reasons.push(T(locale, `${group.cardinality} categories with long names: lying bars keep them readable.`, `${group.cardinality} Kategorien mit langen Namen: liegende Balken halten sie lesbar.`))
    if (group.cardinality > 30) reasons.push(avoid("bar", 1))
    out.push({ chart: "bar", score: (group.cardinality <= 30 ? 0.88 : 0.55) + (group.isUnique ? 0.02 : -0.2), props: { index: group.key, series: series.map((s) => s.key), ...(horizontal ? { orientation: "horizontal" } : {}) }, fields: [group.key, ...series.map((s) => s.key)], reasons })

    const value = measures.find((m) => m.type === "percent") ?? measures.find(isShareLike) ?? measures[0]
    const negative = (value.negatives ?? 0) > 0
    if (group.isUnique && group.cardinality <= 6 && !negative) {
      const share = value.type === "percent" || isShareLike(value)
      const pieReasons = [line(locale, "nameKey", group), line(locale, "valueKey", value), rule("pie", 0)]
      if (share) pieReasons.push(T(locale, `The values of ${value.key} add up to a whole.`, `Die Werte von ${value.key} ergeben ein Ganzes.`))
      out.push({ chart: "pie", score: share ? 0.93 : measures.length === 1 ? 0.62 : 0.5, props: { nameKey: group.key, valueKey: value.key }, fields: [group.key, value.key], reasons: pieReasons })
    } else if (group.cardinality > 6) reject("pie", avoid("pie", 1))
    else if (negative) reject("pie", avoid("pie", 3))

    if (group.isUnique && group.cardinality <= 5 && !negative) {
      const progress = value.type === "percent" && (typeof value.max !== "number" || value.max <= 100)
      if (progress) {
        out.push({ chart: "radial", score: 0.7, props: { nameKey: group.key, valueKey: value.key, ...(typeof value.max === "number" && value.max <= 1 ? { max: 1 } : {}) }, fields: [group.key, value.key], reasons: [line(locale, "nameKey", group), line(locale, "valueKey", value), rule("radial", 0)] })
      }
    }

    if (group.isUnique && group.cardinality >= 3 && group.cardinality <= 12) {
      const profiles = measures.slice(0, 3)
      const maxes = profiles.map((p) => (typeof p.max === "number" ? Math.abs(p.max) : 0)).filter((m) => m > 0)
      const sameScale = maxes.length > 0 && Math.max(...maxes) / Math.min(...maxes) < 5
      out.push({ chart: "radar", score: profiles.length >= 2 && sameScale ? 0.6 : 0.4, props: { index: group.key, series: profiles.map((p) => p.key) }, fields: [group.key, ...profiles.map((p) => p.key)], reasons: [line(locale, "index", group), seriesLine(locale, profiles), rule("radar", 0)] })
    }
  }

  // the newer types: each one fires only on its own signals (an age band, a pair of years, levels of a scale), so the
  // classic charts keep the data they were made for
  const unique = groups.find((g) => g.isUnique)
  if (unique && measures.length) {
    const others = measures.filter((m) => m.key !== unique.key)
    const pair = others.length === 2 ? sameUnit(others) : []
    const [first, second] = pair.length === 2 ? pair : []

    // two groups over ordered bands: a population pyramid
    const bandLike = unique.type === "ordinal" || nameTokens(unique.key).some((t) => BAND_WORDS.includes(t)) || unique.reasons.some((r) => r.code === "ordinalRanges")
    if (first && second && bandLike && unique.cardinality >= 3 && unique.cardinality <= 25) {
      const sexes = hasPair(first, second, SEX_WORDS)
      const reasons = [line(locale, "index", unique), seriesLine(locale, [first, second]), rule("pyramid", sexes ? 0 : 1)]
      reasons.push(sexes ? T(locale, `${first.key} and ${second.key} are two groups: one grows left, the other right, over the ordered bands of ${unique.key}.`, `${first.key} und ${second.key} sind zwei Gruppen: eine wächst nach links, die andere nach rechts, über die geordneten Stufen von ${unique.key}.`) : T(locale, `${unique.key} has an order, so two groups can stand back to back.`, `${unique.key} hat eine Reihenfolge, so können zwei Gruppen Rücken an Rücken stehen.`))
      out.push({ chart: "pyramid", score: sexes ? 0.95 : 0.68, props: { index: unique.key, series: [first.key, second.key] }, fields: [unique.key, first.key, second.key], reasons })
    }

    // a start and an end per item: slope, or a dumbbell for many items and for two groups
    if (first && second) {
      const years = YEAR_KEY.test(first.key.trim()) && YEAR_KEY.test(second.key.trim())
      const change = years || hasPair(first, second, CHANGE_WORDS)
      const [start, end] = years && Number(second.key.replace(/\D/g, "")) < Number(first.key.replace(/\D/g, "")) ? [second, first] : [first, second]
      if (change && unique.cardinality <= 20) {
        const reasons = [line(locale, "index", unique), seriesLine(locale, [start, end]), rule("slope", 0), T(locale, `${start.key} and ${end.key} are a start and an end: one line per item shows who rose, who fell and who overtook whom.`, `${start.key} und ${end.key} sind ein Anfang und ein Ende: eine Linie je Element zeigt, wer stieg, wer fiel und wer wen überholte.`)]
        out.push({ chart: "slope", score: 0.91, props: { index: unique.key, series: [start.key, end.key] }, fields: [unique.key, start.key, end.key], reasons })
      } else if (change) {
        reject("slope", avoid("slope", 1))
      }
      const groupsPair = hasPair(first, second, SEX_WORDS) || hasPair(first, second, PAIR_WORDS)
      const many = unique.cardinality >= 10
      const reasons = [line(locale, "index", unique), seriesLine(locale, [start, end]), rule("dumbbell", change ? 1 : groupsPair ? 0 : 2)]
      if (many) reasons.push(T(locale, `${unique.cardinality} categories: two dots per row take less room than two bars.`, `${unique.cardinality} Kategorien: zwei Punkte je Zeile brauchen weniger Platz als zwei Balken.`))
      const score = change && unique.cardinality > 20 ? 0.92 : 0.7 + (many ? 0.1 : 0) + (groupsPair || change ? 0.06 : 0)
      if (!bandLike || !hasPair(first, second, SEX_WORDS)) {
        out.push({ chart: "dumbbell", score, props: { index: unique.key, series: [start.key, end.key], ...(change ? { arrow: true } : {}) }, fields: [unique.key, start.key, end.key], reasons })
      }
    } else if (others.length === 3 && measures.every((m) => YEAR_KEY.test(m.key.trim()))) {
      reject("slope", avoid("slope", 0))
    }

    // levels of an answer scale: a Likert chart; one value with both signs: a diverging bar
    const found = sameUnit(others.filter(isLikertLevel))
    // the chart reads the levels from negative to positive; a table that starts with "agree" is turned around
    const levels = likertSide(found[0] ?? measures[0]) === 1 && likertSide(found[found.length - 1] ?? measures[0]) === -1 ? [...found].reverse() : found
    if (levels.length >= 3 && levels.length <= 7 && levels.every((m) => (m.negatives ?? 0) === 0) && unique.cardinality <= 20) {
      const reasons = [line(locale, "index", unique), seriesLine(locale, levels), rule("diverging", 0), T(locale, "The columns are levels of an answer scale: the negative ones go left of the centre line, the positive ones right.", "Die Spalten sind Stufen einer Antwortskala: die ablehnenden gehen links der Mittellinie, die zustimmenden rechts.")]
      out.push({ chart: "diverging", score: 0.94, props: { index: unique.key, series: levels.map((m) => m.key) }, fields: [unique.key, ...levels.map((m) => m.key)], reasons })
    }
    const signed = others.length === 1 && (others[0].negatives ?? 0) > 0 && typeof others[0].max === "number" && others[0].max > 0
    if (signed && unique.cardinality <= 20) {
      const value = others[0]
      out.push({ chart: "diverging", score: 0.86, props: { index: unique.key, series: [value.key] }, fields: [unique.key, value.key], reasons: [line(locale, "index", unique), seriesLine(locale, [value]), rule("diverging", 2)] })
    }

    // a few counts: a pictogram, one icon per unit
    const count = others.find((m) => (m.negatives ?? 0) === 0 && m.type !== "percent" && m.samples.length > 0 && m.samples.every((x) => /^\d[\d.,'’\s]*$/.test(x.trim())))
    if (count && unique.cardinality <= 8 && others.length <= 2) {
      const people = nameTokens(count.key).some((t) => PEOPLE_WORDS.includes(t))
      const unit = iconUnit(typeof count.sum === "number" ? count.sum : typeof count.max === "number" ? count.max * unique.cardinality : 100)
      const reasons = [line(locale, "nameKey", unique), line(locale, "valueKey", count), rule("pictogram", people ? 0 : 1), T(locale, `One icon stands for ${unit.toLocaleString("en")}, so the largest row stays countable.`, `Ein Symbol steht für ${unit.toLocaleString("de")}, so bleibt die längste Reihe zählbar.`)]
      out.push({ chart: "pictogram", score: people ? 0.8 : 0.56, props: { nameKey: unique.key, valueKey: count.key, unit }, fields: [unique.key, count.key], reasons })
    }
  }

  // a few points in time, each counting on its own: bars too
  if (!group && time && measures.length && time.cardinality <= 24) {
    const series = sameUnit(measures.filter((m) => m.key !== time.key)).slice(0, 6)
    if (series.length) {
      out.push({ chart: "bar", score: 0.66, props: { index: time.key, series: series.map((s) => s.key) }, fields: [time.key, ...series.map((s) => s.key)], reasons: [line(locale, "index", time), seriesLine(locale, series), rule("bar", 3)] })
    }
  }

  // two measures in different units over the same axis: composed
  const axis = ordered ?? group
  if (axis && measures.length >= 2) {
    const [first, second] = measures.filter((m) => m.key !== axis.key)
    if (first && second && !sameUnit([first, second]).includes(second)) {
      const units = unitOf(first) !== unitOf(second)
      out.push({
        chart: "composed",
        // two units over time read best as bars plus a line on its own axis; one unit at two sizes less so, and
        // repeated points in time need summing first
        score: (axis.type === "temporal" ? (units ? 0.93 : 0.72) : 0.7) - (axis.isUnique ? 0 : 0.2),
        props: { index: axis.key, series: [{ key: first.key, type: "bar" }, { key: second.key, type: "line", axis: "right" }] },
        fields: [axis.key, first.key, second.key],
        reasons: [line(locale, "index", axis), line(locale, T(locale, "bars", "Balken"), first), line(locale, T(locale, "line, right axis", "Linie, rechte Achse"), second), rule("composed", 2)],
      })
    }
  }

  // two measures: scatter
  if (measures.length >= 2) {
    const [x, y, size] = measures
    const color = groupsOf(columns, 8).find((g) => g.key !== group?.key || !group?.isUnique)
    const reasons = [line(locale, "x", x), line(locale, "y", y)]
    if (size) reasons.push(line(locale, T(locale, "size", "Größe"), size))
    if (color) reasons.push(line(locale, T(locale, "group", "Gruppe"), color))
    reasons.push(rule("scatter", 0))
    const many = d.rows >= 12
    out.push({ chart: "scatter", score: (temporal.length ? 0.5 : 0.72) + (many ? 0.12 : 0) - (d.rows < 3 ? 0.4 : 0) - (isWide ? 0.4 : 0), props: { x: x.key, y: y.key, ...(size ? { size: size.key } : {}), ...(color ? { group: color.key } : {}) }, fields: [x.key, y.key, ...(size ? [size.key] : []), ...(color ? [color.key] : [])], reasons })
  } else if (measures.length === 1) reject("scatter", avoid("scatter", 2))

  return { drafts: out, rejected }
}

/** Ranks the charts for a detected data set. */
export function suggestCharts(detection: DetectionResult, options: SuggestOptions = {}): SuggestResult {
  const locale = options.locale ?? "en"
  const limit = options.limit ?? 3
  const issues: SuggestResult["issues"] = []
  const addIssue = (item: Issue) => issues.push({ ...item, text: formatIssue(item, { locale }).dev })
  const { drafts: list, rejected } = drafts(detection, locale)
  let ranked = list.filter((d) => !options.exclude?.includes(d.chart))

  if (options.intent) {
    for (const d of ranked) {
      const at = CHART_CONTRACTS[d.chart].intents.indexOf(options.intent)
      if (at >= 0) {
        d.score += at === 0 ? 0.15 : 0.08
        d.reasons.push(T(locale, `Fits the intent “${INTENT_NAMES[options.intent].en}”.`, `Passt zur Absicht „${INTENT_NAMES[options.intent].de}“.`))
      } else d.score -= 0.1
    }
  }
  // one draft per chart, the best
  const best = new Map<ChartName, Draft>()
  for (const d of ranked) if (!best.has(d.chart) || best.get(d.chart)!.score < d.score) best.set(d.chart, d)
  ranked = [...best.values()].sort((a, b) => b.score - a.score || CHART_NAMES.indexOf(a.chart) - CHART_NAMES.indexOf(b.chart))

  if (options.chart) {
    const wanted = options.chart
    if (!(CHART_NAMES as readonly string[]).includes(wanted)) {
      addIssue({ code: "DATA_E_UNKNOWN_CHART", severity: "error", params: { chart: wanted, allowed: CHART_NAMES.join(", "), suggestion: closest(wanted, CHART_NAMES) } })
    } else {
      const found = ranked.find((d) => d.chart === wanted)
      if (found) {
        ranked = [found, ...ranked.filter((d) => d !== found)]
        found.reasons.unshift(T(locale, "Chosen by you.", "Von Ihnen gewählt."))
      } else {
        addIssue({ code: "DATA_W_CHART_UNFIT", severity: "warning", params: { chart: wanted, best: ranked[0]?.chart ?? "-" } })
      }
    }
  }

  if (options.props && ranked[0]) {
    ranked[0].props = { ...ranked[0].props, ...options.props }
    ranked[0].reasons.unshift(T(locale, "Fields set by you.", "Felder von Ihnen gesetzt."))
  }

  if (!ranked.length) {
    const columns = detection.columns.map((c) => `${c.key}: ${c.type}`).join(", ") || "-"
    // numbers but a single row: say so, instead of asking for a column with numbers
    if (detection.rows === 1 && detection.columns.some((c) => isMeasure(c.type))) addIssue({ code: "DATA_E_TOO_FEW_ROWS", severity: "error", params: { rows: 1, min: 2, columns } })
    else addIssue({ code: "DATA_E_NO_CHART_FITS", severity: "error", params: { columns } })
  }

  const suggestions = ranked.slice(0, limit).map((d) => ({
    chart: d.chart,
    title: CHART_CONTRACTS[d.chart].title[locale],
    score: Math.max(0, Math.min(1, Math.round(d.score * 100) / 100)),
    props: d.props,
    fields: d.fields,
    reasons: d.reasons,
    summary: d.reasons.join(" · "),
  }))
  return { suggestions, rejected: rejected.filter((r) => !best.has(r.chart)), issues }
}

const CONFIG_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]

/**
 * The `config` for a suggestion: a label and a theme color per drawn field (and per group of a scatter chart).
 * `labels` names the fields when the props use renamed, safe keys (see `safeFields`).
 */
export function suggestionConfig(
  suggestion: Pick<Suggestion, "chart" | "props">,
  rows: readonly Record<string, unknown>[],
  labels: Record<string, string> = {}
): Record<string, { label: string; color?: string }> {
  const config: Record<string, { label: string; color?: string }> = {}
  const props = suggestion.props
  const fields: string[] =
    suggestion.chart === "scatter"
      ? [String(props.y), String(props.x), ...(props.size ? [String(props.size)] : [])]
      : suggestion.chart === "composed"
        ? (props.series as { key: string }[]).map((s) => s.key)
        : Array.isArray(props.series)
          ? (props.series as string[])
          : []
  // the levels of a diverging chart take its own palette, from negative to positive
  const ownColors = suggestion.chart === "diverging" && fields.length > 1
  fields.forEach((field, i) => (config[field] = ownColors ? { label: labels[field] ?? field } : { label: labels[field] ?? field, color: CONFIG_COLORS[i % CONFIG_COLORS.length] }))
  if (suggestion.chart === "scatter" && props.group) {
    // group values are config keys too; scatter reads their color directly, so they keep their text
    const groups = [...new Set(rows.map((row) => String(row[String(props.group)])))]
    groups.forEach((group, i) => (config[group] = { label: group, color: CONFIG_COLORS[i % CONFIG_COLORS.length] }))
  }
  return config
}
