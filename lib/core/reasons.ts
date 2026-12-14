/**
 * Why the type detection decided what it decided, in English and German. Every reason has a stable code, so
 * agents and tests match on the code and people read the sentence. Placeholders: {name}.
 */
import { DATA_TYPE_INFO, type DataType, type GeoKind, type Locale, type TemporalGranularity } from "@/lib/core/data-types"

export const REASON_CODES = [
  "allEmpty", "nameHint", "numbers", "numbersAsText", "thousands", "currencySymbol", "currencyName", "percentSign",
  "percentRange", "dateFormat", "granularity", "yearByName", "yearByRange", "yearRejected", "unixSeconds", "unixMs",
  "excelSerial", "uuid", "uniqueValues", "sequentialIntegers", "leadingZeros", "postalCode", "latRange", "lonRange",
  "countryValues", "regionCodes", "booleanTokens", "binaryNumbers", "ordinalScale", "ordinalNumbered", "ratingScale",
  "longText", "fewValues", "manyValues", "mixedValues", "durationClock", "durationUnit", "unitSuffix", "override",
  "checkboxMarks", "timeOfDay", "durationIso", "yyyymmdd", "yyyymm", "dateOrderAmbiguous", "decimalAmbiguous", "mixedUnits",
  "censoredValues", "ordinalRanges", "decades", "versionStrings", "emailValues", "urlValues", "jsonValues",
] as const
export type ReasonCode = (typeof REASON_CODES)[number]

export type MessageVars = Record<string, string | number | undefined>

type ReasonTexts = Record<ReasonCode, string>

const en: ReasonTexts = {
  allEmpty: "The column is empty.",
  nameHint: "The column name “{column}” suggests {type}.",
  numbers: "{share} of the values are numbers.",
  numbersAsText: "The numbers are written as text, decimal separator “{decimal}”.",
  thousands: "The numbers have thousands separators.",
  currencySymbol: "The values carry a currency sign ({currency}).",
  currencyName: "The name sounds like an amount of money; currency unknown.",
  percentSign: "The values carry a percent sign.",
  percentRange: "The name sounds like a share and the values lie between {min} and {max}.",
  dateFormat: "{share} of the values are dates ({format}).",
  granularity: "Finest level of the points in time: {granularity}.",
  yearByName: "Whole numbers between {min} and {max} and the name “{column}”: years.",
  yearByRange: "Consecutive whole numbers between {min} and {max} look like years.",
  yearRejected: "The numbers lie in the range of years, but the name points to an amount.",
  unixSeconds: "Large whole numbers in the range of Unix timestamps in seconds.",
  unixMs: "Large whole numbers in the range of Unix timestamps in milliseconds.",
  excelSerial: "Numbers in the range of Excel date serials (option set).",
  uuid: "The values are UUIDs.",
  uniqueValues: "Each of the {count} values occurs only once.",
  sequentialIntegers: "The values count up without gaps, like a running number.",
  leadingZeros: "Some values start with 0; this is a code, not an amount.",
  postalCode: "Fixed digit strings and the name point to postal codes.",
  latRange: "Values between -90 and 90 and the name “{column}”: latitude.",
  lonRange: "Values between -180 and 180 and the name “{column}”: longitude.",
  countryValues: "{share} of the values are country names or country codes.",
  regionCodes: "The values are region codes or region names.",
  booleanTokens: "Only two values that mean yes and no ({values}).",
  binaryNumbers: "Only the numbers 0 and 1; read as yes or no. Override the type if it is an amount.",
  ordinalScale: "Known order of levels: {order}.",
  ordinalNumbered: "The levels are numbered (“{example}”).",
  ratingScale: "Small whole numbers from {min} to {max} and the name sounds like a rating.",
  longText: "Long texts ({length} characters on average).",
  fewValues: "{count} distinct values: good for grouping.",
  manyValues: "{count} distinct values: too many for grouping.",
  mixedValues: "{share} of the values do not fit the type.",
  durationClock: "The values are durations written as hours:minutes.",
  durationUnit: "The values are durations in {unit}.",
  unitSuffix: "The values carry the unit {unit}.",
  override: "Type from the schema: {spec}.",
  checkboxMarks: "Only the mark “{mark}” and empty cells: a checkbox, empty means no.",
  timeOfDay: "The values are times of day without a date.",
  durationIso: "The values are ISO 8601 durations (such as PT1H30M).",
  yyyymmdd: "Eight-digit numbers are valid dates written as YYYYMMDD.",
  yyyymm: "Six-digit numbers are months written as YYYYMM.",
  dateOrderAmbiguous: "No value tells day and month apart (such as {example}); read as {order}. Set it with the dayFirst option.",
  decimalAmbiguous: "“{example}” can be a whole number with a thousands point or a decimal fraction; read with decimal separator “{decimal}”.",
  mixedUnits: "The values carry different units ({units}); make them uniform before plotting.",
  censoredValues: "{count} values are limits such as “<0.5”; they count as numbers but are not plotted.",
  ordinalRanges: "The values are ranges, ordered by their lower bound: {order}.",
  decades: "The values are decades, ordered in time: {order}.",
  versionStrings: "The values are version numbers (such as {example}).",
  emailValues: "The values are e-mail addresses.",
  urlValues: "The values are web addresses.",
  jsonValues: "The values are JSON objects or lists.",
}

const de: ReasonTexts = {
  allEmpty: "Die Spalte ist leer.",
  nameHint: "Der Spaltenname „{column}“ deutet auf {type} hin.",
  numbers: "{share} der Werte sind Zahlen.",
  numbersAsText: "Die Zahlen stehen als Text, Dezimaltrennzeichen „{decimal}“.",
  thousands: "Die Zahlen haben Tausendertrennzeichen.",
  currencySymbol: "Die Werte tragen ein Währungszeichen ({currency}).",
  currencyName: "Der Name klingt nach einem Geldbetrag; Währung unbekannt.",
  percentSign: "Die Werte tragen ein Prozentzeichen.",
  percentRange: "Der Name klingt nach einem Anteil und die Werte liegen zwischen {min} und {max}.",
  dateFormat: "{share} der Werte sind Datumsangaben ({format}).",
  granularity: "Feinste Stufe der Zeitpunkte: {granularity}.",
  yearByName: "Ganze Zahlen zwischen {min} und {max} und der Name „{column}“: Jahre.",
  yearByRange: "Fortlaufende ganze Zahlen zwischen {min} und {max} sehen nach Jahren aus.",
  yearRejected: "Die Zahlen liegen im Bereich von Jahren, der Name spricht aber für eine Menge.",
  unixSeconds: "Große ganze Zahlen im Bereich von Unix-Zeitstempeln in Sekunden.",
  unixMs: "Große ganze Zahlen im Bereich von Unix-Zeitstempeln in Millisekunden.",
  excelSerial: "Zahlen im Bereich von Excel-Datumszahlen (Option gesetzt).",
  uuid: "Die Werte sind UUIDs.",
  uniqueValues: "Jeder der {count} Werte kommt nur einmal vor.",
  sequentialIntegers: "Die Werte zählen lückenlos hoch, wie eine laufende Nummer.",
  leadingZeros: "Einige Werte beginnen mit 0; das ist ein Code, keine Menge.",
  postalCode: "Feste Ziffernfolgen und der Name sprechen für Postleitzahlen.",
  latRange: "Werte zwischen -90 und 90 und der Name „{column}“: Breitengrad.",
  lonRange: "Werte zwischen -180 und 180 und der Name „{column}“: Längengrad.",
  countryValues: "{share} der Werte sind Ländernamen oder Ländercodes.",
  regionCodes: "Die Werte sind Regionscodes oder Regionsnamen.",
  booleanTokens: "Nur zwei Werte, die ja und nein bedeuten ({values}).",
  binaryNumbers: "Nur die Zahlen 0 und 1; als Ja oder Nein gelesen. Bei einer Menge den Typ überschreiben.",
  ordinalScale: "Bekannte Stufenfolge: {order}.",
  ordinalNumbered: "Die Stufen sind nummeriert („{example}“).",
  ratingScale: "Kleine ganze Zahlen von {min} bis {max} und der Name klingt nach einer Bewertung.",
  longText: "Lange Texte (im Mittel {length} Zeichen).",
  fewValues: "{count} verschiedene Werte: geeignet zum Gruppieren.",
  manyValues: "{count} verschiedene Werte: zu viele zum Gruppieren.",
  mixedValues: "{share} der Werte passen nicht zum Typ.",
  durationClock: "Die Werte sind Zeitdauern im Format Stunden:Minuten.",
  durationUnit: "Die Werte sind Zeitdauern in {unit}.",
  unitSuffix: "Die Werte tragen die Einheit {unit}.",
  override: "Typ aus dem Schema: {spec}.",
  checkboxMarks: "Nur das Zeichen „{mark}“ und leere Zellen: ein Ankreuzfeld, leer heißt nein.",
  timeOfDay: "Die Werte sind Uhrzeiten ohne Datum.",
  durationIso: "Die Werte sind Zeitdauern nach ISO 8601 (etwa PT1H30M).",
  yyyymmdd: "Achtstellige Zahlen sind gültige Daten der Form JJJJMMTT.",
  yyyymm: "Sechsstellige Zahlen sind Monate der Form JJJJMM.",
  dateOrderAmbiguous: "Kein Wert trennt Tag und Monat (etwa {example}); gelesen als {order}. Mit der Option dayFirst festlegen.",
  decimalAmbiguous: "„{example}“ kann eine ganze Zahl mit Tausenderpunkt oder ein Dezimalbruch sein; gelesen mit Dezimalzeichen „{decimal}“.",
  mixedUnits: "Die Werte tragen verschiedene Einheiten ({units}); vor dem Zeichnen vereinheitlichen.",
  censoredValues: "{count} Werte sind Grenzangaben wie „<0,5“; sie zählen zur Zahl, werden aber nicht gezeichnet.",
  ordinalRanges: "Die Werte sind Bereiche, geordnet nach ihrer Untergrenze: {order}.",
  decades: "Die Werte sind Jahrzehnte, zeitlich geordnet: {order}.",
  versionStrings: "Die Werte sind Versionsnummern (etwa {example}).",
  emailValues: "Die Werte sind E-Mail-Adressen.",
  urlValues: "Die Werte sind Webadressen.",
  jsonValues: "Die Werte sind JSON-Objekte oder -Listen.",
}

export const REASON_TEXTS: Record<Locale, ReasonTexts> = { en, de }

export const GRANULARITY_NAMES: Record<Locale, Record<TemporalGranularity, string>> = {
  en: { year: "year", quarter: "quarter", month: "month", week: "week", day: "day", hour: "hour", minute: "minute", second: "second" },
  de: { year: "Jahr", quarter: "Quartal", month: "Monat", week: "Woche", day: "Tag", hour: "Stunde", minute: "Minute", second: "Sekunde" },
}

export const GEO_NAMES: Record<Locale, Record<GeoKind, string>> = {
  en: { lat: "latitude", lon: "longitude", country: "country", region: "region", postal: "postal code" },
  de: { lat: "Breitengrad", lon: "Längengrad", country: "Land", region: "Region", postal: "Postleitzahl" },
}

export const typeName = (type: DataType, locale: Locale) => DATA_TYPE_INFO[type].label[locale]

/** Fills {placeholders}; missing values become an empty string. */
export function fillMessage(template: string, vars: MessageVars = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => (vars[key] === undefined ? "" : String(vars[key])))
}

/** A reason: stable code, its values, and the sentence in one language. */
export type Reason = { code: ReasonCode; vars?: MessageVars; text: string }

export function reason(locale: Locale, code: ReasonCode, vars?: MessageVars): Reason {
  const localised = vars ? localiseVars(vars, locale) : undefined
  const text = fillMessage(REASON_TEXTS[locale][code], localised)
  return vars ? { code, vars, text } : { code, text }
}

/** Type and granularity names inside reason values in the language of the text. */
function localiseVars(vars: MessageVars, locale: Locale): MessageVars {
  const out: MessageVars = { ...vars }
  if (typeof out.type === "string" && out.type in DATA_TYPE_INFO) out.type = typeName(out.type as DataType, locale)
  if (typeof out.granularity === "string" && out.granularity in GRANULARITY_NAMES[locale]) {
    out.granularity = GRANULARITY_NAMES[locale][out.granularity as TemporalGranularity]
  }
  return out
}

/** A share as a short percent text ("85 %"). */
export const shareText = (share: number) => `${Math.round(share * 100)} %`

/** "a, b or c" / "a, b oder c" */
export function joinOr(items: string[], locale: Locale): string {
  if (items.length <= 1) return items.join("")
  return `${items.slice(0, -1).join(", ")} ${locale === "de" ? "oder" : "or"} ${items[items.length - 1]}`
}
