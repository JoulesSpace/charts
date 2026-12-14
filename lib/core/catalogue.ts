/**
 * The error catalogue: every problem the library can report, with a stable code, a message for the person
 * looking at the chart (`user`), a precise message for the developer (`dev`) and a fix hint, in English and
 * German. Validation results, console warnings, the CSV reader, the type detection and the docs page all use
 * these entries, so a code means the same everywhere.
 *
 * Codes: `CHART_` for chart props and data, `DATA_` for CSV, schemas and auto-select. The letter after it is the
 * severity: E error (the chart cannot be drawn as asked), W warning (drawn, but probably not as meant), I info.
 *
 * Replace any message per app or per chart: `{ CHART_E_FIELD_MISSING: { user: "Data is still being prepared." } }`.
 */
import { closest, type Locale, type Localized } from "@/lib/core/data-types"
import type { ChartName } from "@/lib/core/define"

export type Severity = "error" | "warning" | "info"

export type ErrorEntry = {
  severity: Severity
  /** What the check looks at. */
  area: "props" | "data" | "csv" | "schema" | "auto"
  /** The charts that can raise it; "all" for every chart, [] for problems outside a chart. */
  charts: "all" | readonly ChartName[]
  /** Placeholders the messages use. */
  params: readonly string[]
  user: Localized
  dev: Localized
  fix: Localized
}

const SERIES_CHARTS = ["area", "bar", "line", "radar", "composed", "slope", "dumbbell", "pyramid", "diverging"] as const

export const CATALOGUE = {
  CHART_E_DATA_NOT_ARRAY: {
    severity: "error",
    area: "data",
    charts: "all",
    params: ["chart", "found"],
    user: { en: "This chart could not read its data.", de: "Dieses Diagramm konnte seine Daten nicht lesen." },
    dev: { en: "`data` of the {chart} chart must be an array of rows, but it is {found}.", de: "`data` des Diagramms {chart} muss eine Liste von Zeilen sein, ist aber {found}." },
    fix: { en: "Pass one object per row: `data={[{ month: \"Jan\", sales: 12 }]}`. For CSV text, parse it first with `parseCsv` and `coerceRows`.", de: "Ein Objekt je Zeile übergeben: `data={[{ month: \"Jan\", sales: 12 }]}`. CSV-Text vorher mit `parseCsv` und `coerceRows` lesen." },
  },
  CHART_I_NO_ROWS: {
    severity: "info",
    area: "data",
    charts: "all",
    params: ["chart"],
    user: { en: "No data to show", de: "Keine Daten zum Anzeigen" },
    dev: { en: "The {chart} chart got an empty `data` array, so it shows its empty state.", de: "Das Diagramm {chart} hat eine leere `data`-Liste bekommen und zeigt seinen Leerzustand." },
    fix: { en: "Nothing to fix if there is no data yet. While data loads, set `loading` to show a placeholder instead; change the text with `emptyMessage`.", de: "Nichts zu tun, wenn es noch keine Daten gibt. Solange Daten laden, `loading` setzen, dann erscheint ein Platzhalter; den Text mit `emptyMessage` ändern." },
  },
  CHART_E_PROP_MISSING: {
    severity: "error",
    area: "props",
    charts: "all",
    params: ["chart", "prop", "accepts", "suggestion"],
    user: { en: "This chart is not set up completely yet.", de: "Dieses Diagramm ist noch nicht vollständig eingerichtet." },
    dev: { en: "The {chart} chart needs `{prop}`: the field with {accepts}.", de: "Das Diagramm {chart} braucht `{prop}`: das Feld mit {accepts}." },
    fix: { en: "Set `{prop}` to the name of a field in your rows.", de: "`{prop}` auf den Namen eines Felds in den Zeilen setzen." },
  },
  CHART_E_FIELD_MISSING: {
    severity: "error",
    area: "props",
    charts: "all",
    params: ["chart", "prop", "field", "fields", "suggestion"],
    user: { en: "This chart cannot find the data it needs.", de: "Dieses Diagramm findet die Daten nicht, die es braucht." },
    dev: { en: "`{prop}` of the {chart} chart is \"{field}\", but no row has a field \"{field}\". Fields in the data: {fields}.", de: "`{prop}` des Diagramms {chart} ist „{field}“, aber keine Zeile hat ein Feld „{field}“. Felder in den Daten: {fields}." },
    fix: { en: "Use one of the fields in your data, or rename the field in your rows.", de: "Eines der Felder aus den Daten verwenden, oder das Feld in den Zeilen umbenennen." },
  },
  CHART_E_CHANNEL_TYPE: {
    severity: "error",
    area: "data",
    charts: "all",
    params: ["chart", "prop", "field", "found", "accepts", "example"],
    user: { en: "Some values in this chart are not numbers, so it cannot be drawn.", de: "Einige Werte in diesem Diagramm sind keine Zahlen, deshalb kann es nicht gezeichnet werden." },
    dev: { en: "`{prop}` of the {chart} chart takes {accepts}, but the field \"{field}\" holds {found} (for example \"{example}\").", de: "`{prop}` des Diagramms {chart} nimmt {accepts}, aber das Feld „{field}“ enthält {found} (etwa „{example}“)." },
    fix: { en: "Pick a field with numbers for `{prop}`. Run `detectColumns(data)` to see the type of every field, or `suggestCharts` for a chart that fits.", de: "Für `{prop}` ein Feld mit Zahlen wählen. `detectColumns(data)` zeigt den Typ jedes Felds, `suggestCharts` ein passendes Diagramm." },
  },
  CHART_E_NUMBERS_AS_TEXT: {
    severity: "error",
    area: "data",
    charts: "all",
    params: ["chart", "prop", "field", "example"],
    user: { en: "The numbers in this chart are stored as text, so it cannot be drawn.", de: "Die Zahlen in diesem Diagramm sind als Text gespeichert, deshalb kann es nicht gezeichnet werden." },
    dev: { en: "The field \"{field}\" (`{prop}` of the {chart} chart) holds numbers written as text, such as \"{example}\". Charts need real numbers.", de: "Das Feld „{field}“ (`{prop}` des Diagramms {chart}) enthält Zahlen als Text, etwa „{example}“. Diagramme brauchen echte Zahlen." },
    fix: { en: "Convert the values before passing them: `coerceRows(data, detectColumns(data))` reads \"1.234,5\", \"€ 12\" and \"12 %\" correctly; `Number()` alone fails on German separators.", de: "Die Werte vorher umwandeln: `coerceRows(data, detectColumns(data))` liest „1.234,5“, „€ 12“ und „12 %“ richtig; `Number()` allein scheitert an deutschen Trennzeichen." },
  },
  CHART_W_MIXED_VALUES: {
    severity: "warning",
    area: "data",
    charts: "all",
    params: ["chart", "prop", "field", "count", "example"],
    user: { en: "Some values could not be shown.", de: "Einige Werte konnten nicht angezeigt werden." },
    dev: { en: "{count} values of \"{field}\" (`{prop}` of the {chart} chart) are not numbers, such as \"{example}\"; they are left out as gaps.", de: "{count} Werte von „{field}“ (`{prop}` des Diagramms {chart}) sind keine Zahlen, etwa „{example}“; sie bleiben als Lücken frei." },
    fix: { en: "Use `null` for missing values; convert numbers written as text with `coerceRows`.", de: "Für fehlende Werte `null` verwenden; Zahlen als Text mit `coerceRows` umwandeln." },
  },
  CHART_E_NO_SERIES: {
    severity: "error",
    area: "props",
    charts: SERIES_CHARTS,
    params: ["chart"],
    user: { en: "This chart has nothing to draw yet.", de: "Dieses Diagramm hat noch nichts zu zeichnen." },
    dev: { en: "The {chart} chart has no series: `series` is empty and `config` has no keys.", de: "Das Diagramm {chart} hat keine Reihen: `series` ist leer und `config` hat keine Schlüssel." },
    fix: { en: "Add one entry per value field to `config` (`{ sales: { label: \"Sales\", color: \"var(--chart-1)\" } }`), or list the fields in `series`.", de: "Einen Eintrag je Wertefeld in `config` anlegen (`{ sales: { label: \"Umsatz\", color: \"var(--chart-1)\" } }`) oder die Felder in `series` aufzählen." },
  },
  CHART_W_CONFIG_MISSING: {
    severity: "warning",
    area: "props",
    charts: SERIES_CHARTS,
    params: ["chart", "field"],
    user: { en: "Some series have no name or color.", de: "Einige Reihen haben keinen Namen oder keine Farbe." },
    dev: { en: "The series \"{field}\" of the {chart} chart has no entry in `config`, so it has no label and no color.", de: "Die Reihe „{field}“ des Diagramms {chart} hat keinen Eintrag in `config` und damit keine Beschriftung und keine Farbe." },
    fix: { en: "Add `{field}: { label: \"...\", color: \"var(--chart-2)\" }` to `config`.", de: "`{field}: { label: \"...\", color: \"var(--chart-2)\" }` in `config` ergänzen." },
  },
  CHART_W_TOO_MANY_SERIES: {
    severity: "warning",
    area: "props",
    charts: SERIES_CHARTS,
    params: ["chart", "count", "max"],
    user: { en: "This chart shows many series and may be hard to read.", de: "Dieses Diagramm zeigt viele Reihen und ist womöglich schwer zu lesen." },
    dev: { en: "The {chart} chart draws {count} series; it reads well up to {max}.", de: "Das Diagramm {chart} zeichnet {count} Reihen; gut lesbar ist es bis {max}." },
    fix: { en: "Show the most important series and group the rest, or split them into several small charts.", de: "Die wichtigsten Reihen zeigen und den Rest zusammenfassen, oder auf mehrere kleine Diagramme verteilen." },
  },
  CHART_E_TOO_FEW_SERIES: {
    severity: "error",
    area: "props",
    charts: ["slope", "dumbbell", "pyramid"],
    params: ["chart", "count", "min"],
    user: { en: "This chart needs one more column of values.", de: "Diesem Diagramm fehlt noch eine Spalte mit Werten." },
    dev: { en: "The {chart} chart needs {min} series (such as a start and an end), but it got {count}.", de: "Das Diagramm {chart} braucht {min} Reihen (etwa einen Anfang und ein Ende), hat aber {count}." },
    fix: { en: "Name {min} number fields in `series`, or give `config` one key per field; for a single series use a bar chart.", de: "In `series` {min} Zahlenfelder nennen, oder `config` einen Schlüssel je Feld geben; für eine einzelne Reihe ein Balkendiagramm nehmen." },
  },
  CHART_W_TOO_MANY_ICONS: {
    severity: "warning",
    area: "data",
    charts: ["pictogram"],
    params: ["chart", "count", "max", "unit"],
    user: { en: "This chart has too many symbols to count.", de: "Dieses Diagramm hat zu viele Symbole zum Zählen." },
    dev: { en: "The {chart} chart draws {count} icons at one icon per {unit}; it reads well up to {max}.", de: "Das Diagramm {chart} zeichnet {count} Symbole bei einem Symbol je {unit}; gut lesbar ist es bis {max}." },
    fix: { en: "Raise `unit`, so one icon stands for more, and say so in the subtitle (\"1 icon = 1 million people\").", de: "`unit` erhöhen, damit ein Symbol für mehr steht, und das im Untertitel sagen („1 Symbol = 1 Million Menschen“)." },
  },
  CHART_W_TOO_MANY_CATEGORIES: {
    severity: "warning",
    area: "data",
    charts: ["bar", "pie", "radar", "radial", "scatter", "pictogram", "slope", "dumbbell", "pyramid", "diverging"],
    params: ["chart", "prop", "field", "count", "max", "instead"],
    user: { en: "This chart has many parts and may be hard to read.", de: "Dieses Diagramm hat viele Teile und ist womöglich schwer zu lesen." },
    dev: { en: "\"{field}\" (`{prop}` of the {chart} chart) has {count} different values; the chart reads well up to {max}.", de: "„{field}“ (`{prop}` des Diagramms {chart}) hat {count} verschiedene Werte; gut lesbar ist das Diagramm bis {max}." },
    fix: { en: "Keep the {max} largest and group the rest as \"Other\", or use a {instead} chart.", de: "Die {max} größten behalten und den Rest als „Andere“ zusammenfassen, oder ein Diagramm vom Typ {instead} nehmen." },
  },
  CHART_W_TOO_FEW_CATEGORIES: {
    severity: "warning",
    area: "data",
    charts: ["pie", "radar"],
    params: ["chart", "prop", "field", "count", "min", "instead"],
    user: { en: "This chart needs more parts to be useful.", de: "Dieses Diagramm braucht mehr Teile, um aussagekräftig zu sein." },
    dev: { en: "\"{field}\" (`{prop}` of the {chart} chart) has only {count} different values; the chart needs at least {min}.", de: "„{field}“ (`{prop}` des Diagramms {chart}) hat nur {count} verschiedene Werte; das Diagramm braucht mindestens {min}." },
    fix: { en: "Add categories, or use a {instead} chart.", de: "Kategorien ergänzen, oder ein Diagramm vom Typ {instead} nehmen." },
  },
  CHART_W_NEGATIVE_SHARE: {
    severity: "warning",
    area: "data",
    charts: ["pie", "radial", "scatter", "pictogram"],
    params: ["chart", "prop", "field", "count", "example"],
    user: { en: "Values below zero are left out of this chart.", de: "Werte unter null fehlen in diesem Diagramm." },
    dev: { en: "\"{field}\" (`{prop}` of the {chart} chart) has {count} values below zero, such as {example}. They are left out: a part of a whole, a ring, a point size or a count of icons cannot be negative.", de: "„{field}“ (`{prop}` des Diagramms {chart}) hat {count} Werte unter null, etwa {example}. Sie fehlen: ein Anteil, ein Ring, eine Punktgröße oder eine Zahl von Symbolen kann nicht negativ sein." },
    fix: { en: "Use a bar chart, which has a zero line for negative values; for point sizes, use the absolute value or another field.", de: "Ein Balkendiagramm nehmen, es hat eine Nulllinie für negative Werte; für Punktgrößen den Betrag oder ein anderes Feld nehmen." },
  },
  CHART_W_ABOVE_MAX: {
    severity: "warning",
    area: "data",
    charts: ["radial"],
    params: ["chart", "field", "count", "max", "example"],
    user: { en: "Some rings are fuller than full.", de: "Einige Ringe sind voller als voll." },
    dev: { en: "{count} values of \"{field}\" are above `max` ({max}), such as {example}; their rings are cut at full.", de: "{count} Werte von „{field}“ liegen über `max` ({max}), etwa {example}; ihre Ringe enden bei voll." },
    fix: { en: "Raise `max` to the value of a full ring, or check the values.", de: "`max` auf den Wert eines vollen Rings erhöhen, oder die Werte prüfen." },
  },
  CHART_W_UNSORTED_TIME: {
    severity: "warning",
    area: "data",
    charts: ["line", "area"],
    params: ["chart", "field", "row", "value", "previous"],
    user: { en: "The points in time are out of order.", de: "Die Zeitpunkte sind nicht in der richtigen Reihenfolge." },
    dev: { en: "\"{field}\" (`index` of the {chart} chart) holds points in time out of order: row {row} (\"{value}\") comes after \"{previous}\". The line is drawn in row order and zigzags.", de: "„{field}“ (`index` des Diagramms {chart}) enthält Zeitpunkte durcheinander: Zeile {row} („{value}“) kommt nach „{previous}“. Die Linie folgt der Zeilenfolge und springt hin und her." },
    fix: { en: "Sort the rows by time before passing them.", de: "Die Zeilen vorher nach der Zeit sortieren." },
  },
  CHART_W_DUPLICATE_INDEX: {
    severity: "warning",
    area: "data",
    charts: ["area", "bar", "line", "radar", "composed", "pie", "radial", "pictogram", "slope", "dumbbell", "pyramid", "diverging"],
    params: ["chart", "prop", "field", "value", "count"],
    user: { en: "Some labels appear more than once.", de: "Einige Beschriftungen kommen mehrfach vor." },
    dev: { en: "\"{value}\" occurs {count} times in \"{field}\" (`{prop}` of the {chart} chart); each one gets its own mark with the same label.", de: "„{value}“ kommt {count}-mal in „{field}“ vor (`{prop}` des Diagramms {chart}); jedes Vorkommen bekommt eine eigene Markierung mit derselben Beschriftung." },
    fix: { en: "Sum or average the rows per value first, or use another field.", de: "Die Zeilen je Wert vorher summieren oder mitteln, oder ein anderes Feld nehmen." },
  },
  CHART_W_SERIES_EMPTY: {
    severity: "warning",
    area: "data",
    charts: "all",
    params: ["chart", "prop", "field"],
    user: { en: "One series has no values.", de: "Eine Reihe hat keine Werte." },
    dev: { en: "The field \"{field}\" (`{prop}` of the {chart} chart) has no numbers in any row, so nothing is drawn for it.", de: "Das Feld „{field}“ (`{prop}` des Diagramms {chart}) hat in keiner Zeile eine Zahl, deshalb wird dafür nichts gezeichnet." },
    fix: { en: "Check the field name and the values, or remove the series.", de: "Feldname und Werte prüfen, oder die Reihe entfernen." },
  },
  CHART_E_SETTING_VALUE: {
    severity: "error",
    area: "props",
    charts: "all",
    params: ["chart", "prop", "value", "allowed", "suggestion"],
    user: { en: "This chart is set up with an option it does not know.", de: "Dieses Diagramm ist mit einer Option eingerichtet, die es nicht kennt." },
    dev: { en: "`{prop}` of the {chart} chart is \"{value}\"; allowed: {allowed}.", de: "`{prop}` des Diagramms {chart} ist „{value}“; erlaubt: {allowed}." },
    fix: { en: "Use one of the allowed values.", de: "Einen der erlaubten Werte verwenden." },
  },
  CHART_W_ERROR_VALUE: {
    severity: "warning",
    area: "data",
    charts: ["bar", "line", "scatter"],
    params: ["chart", "prop", "field", "count", "example"],
    user: { en: "Some error bars could not be drawn.", de: "Einige Fehlerbalken konnten nicht gezeichnet werden." },
    dev: { en: "{count} values of \"{field}\" (`{prop}` of the {chart} chart) are neither a number nor a [below, above] pair, such as {example}.", de: "{count} Werte von „{field}“ (`{prop}` des Diagramms {chart}) sind weder eine Zahl noch ein Paar [unten, oben], etwa {example}." },
    fix: { en: "Write the error as a number (plus and minus the same) or as `[below, above]`.", de: "Den Fehler als Zahl (plus und minus gleich viel) oder als `[unten, oben]` angeben." },
  },
  DATA_E_CSV_EMPTY: {
    severity: "error",
    area: "csv",
    charts: [],
    params: [],
    user: { en: "The table is empty.", de: "Die Tabelle ist leer." },
    dev: { en: "The CSV text has no header line and no rows.", de: "Der CSV-Text hat keine Kopfzeile und keine Zeilen." },
    fix: { en: "Paste a table with a header line, such as `month,sales`.", de: "Eine Tabelle mit Kopfzeile einfügen, etwa `monat;umsatz`." },
  },
  DATA_E_CSV_UNCLOSED_QUOTE: {
    severity: "error",
    area: "csv",
    charts: [],
    params: ["line"],
    user: { en: "The table could not be read completely: a quotation mark in line {line} is never closed.", de: "Die Tabelle ließ sich nicht ganz lesen: ein Anführungszeichen in Zeile {line} wird nie geschlossen." },
    dev: { en: "A quoted field starts in line {line} and is never closed; everything after it was read as one field.", de: "Ein Feld in Anführungszeichen beginnt in Zeile {line} und wird nie geschlossen; alles danach wurde als ein Feld gelesen." },
    fix: { en: "Close the quote in line {line}, or write a quote inside a field as two quotes (\"\").", de: "Das Anführungszeichen in Zeile {line} schließen, oder ein Anführungszeichen im Feld doppelt schreiben (\"\")." },
  },
  DATA_W_CSV_FIELD_COUNT: {
    severity: "warning",
    area: "csv",
    charts: [],
    params: ["line", "found", "expected", "more"],
    user: { en: "Line {line} of the table has {found} values instead of {expected}.", de: "Zeile {line} der Tabelle hat {found} Werte statt {expected}." },
    dev: { en: "Line {line} has {found} fields, the header has {expected}; missing cells are empty, extra cells are dropped.", de: "Zeile {line} hat {found} Felder, die Kopfzeile {expected}; fehlende Zellen bleiben leer, überzählige fallen weg." },
    fix: { en: "Check the delimiter in line {line}: a comma inside a value needs quotes (\"1,5\").", de: "Das Trennzeichen in Zeile {line} prüfen: ein Komma im Wert braucht Anführungszeichen („1,5“)." },
  },
  DATA_W_CSV_HEADER_RENAMED: {
    severity: "warning",
    area: "csv",
    charts: [],
    params: ["column", "name", "renamed"],
    user: { en: "Column {column} had an empty or repeated name and is now called \"{renamed}\".", de: "Spalte {column} hatte einen leeren oder doppelten Namen und heißt jetzt „{renamed}“." },
    dev: { en: "Header cell {column} (\"{name}\") is empty or repeated; renamed to \"{renamed}\" so every field has a unique key.", de: "Kopfzelle {column} („{name}“) ist leer oder doppelt; umbenannt in „{renamed}“, damit jedes Feld einen eindeutigen Schlüssel hat." },
    fix: { en: "Give every column its own name in the header line.", de: "Jeder Spalte in der Kopfzeile einen eigenen Namen geben." },
  },
  DATA_I_CSV_LINES_SKIPPED: {
    severity: "info",
    area: "csv",
    charts: [],
    params: ["count", "line"],
    user: { en: "The first {count} lines are notes above the table and were left out.", de: "Die ersten {count} Zeilen sind Anmerkungen über der Tabelle und wurden weggelassen." },
    dev: { en: "Lines 1 to {count} hold titles, notes or comments above the table; the header was read from line {line}.", de: "Die Zeilen 1 bis {count} enthalten Titel, Anmerkungen oder Kommentare über der Tabelle; die Kopfzeile wurde aus Zeile {line} gelesen." },
    fix: { en: "Nothing to do if line {line} is the header. If not, remove the lines above the header from the file.", de: "Nichts zu tun, wenn Zeile {line} die Kopfzeile ist. Sonst die Zeilen über der Kopfzeile aus der Datei entfernen." },
  },
  DATA_W_CSV_STRAY_QUOTE: {
    severity: "warning",
    area: "csv",
    charts: [],
    params: ["line"],
    user: { en: "Line {line} of the table has a stray quotation mark.", de: "Zeile {line} der Tabelle hat ein einzelnes Anführungszeichen." },
    dev: { en: "A quote inside an unquoted field in line {line} was kept as text.", de: "Ein Anführungszeichen mitten in einem Feld ohne Anführungszeichen in Zeile {line} wurde als Text übernommen." },
    fix: { en: "Put the whole field in quotes and double the inner quote: \"5\"\" screen\".", de: "Das ganze Feld in Anführungszeichen setzen und das innere verdoppeln: \"5\"\" Bildschirm\"." },
  },
  DATA_E_SCHEMA_SYNTAX: {
    severity: "error",
    area: "schema",
    charts: [],
    params: ["input"],
    user: { en: "The column types could not be read.", de: "Die Spaltentypen ließen sich nicht lesen." },
    dev: { en: "The schema \"{input}\" could not be read.", de: "Das Schema „{input}“ ließ sich nicht lesen." },
    fix: { en: "Write it as `{ revenue: \"currency:EUR\", month: \"temporal:month\" }`.", de: "So schreiben: `{ umsatz: \"currency:EUR\", monat: \"temporal:month\" }`." },
  },
  DATA_E_SCHEMA_COLUMN: {
    severity: "error",
    area: "schema",
    charts: [],
    params: ["column", "columns", "suggestion"],
    user: { en: "A column type was set for a column that does not exist.", de: "Ein Spaltentyp wurde für eine Spalte gesetzt, die es nicht gibt." },
    dev: { en: "The schema names the column \"{column}\", which is not in the data. Columns: {columns}.", de: "Das Schema nennt die Spalte „{column}“, die es in den Daten nicht gibt. Spalten: {columns}." },
    fix: { en: "Use the column name exactly as in the header line.", de: "Den Spaltennamen genau wie in der Kopfzeile schreiben." },
  },
  DATA_E_SCHEMA_TYPE: {
    severity: "error",
    area: "schema",
    charts: [],
    params: ["column", "input", "allowed", "suggestion"],
    user: { en: "A column type is not known.", de: "Ein Spaltentyp ist unbekannt." },
    dev: { en: "\"{input}\" (for \"{column}\") is not a type. Allowed: {allowed}.", de: "„{input}“ (für „{column}“) ist kein Typ. Erlaubt: {allowed}." },
    fix: { en: "Use one of the data types listed in the docs, such as `quantitative`, `temporal` or `nominal`.", de: "Einen der Datentypen aus der Doku verwenden, etwa `quantitative`, `temporal` oder `nominal`." },
  },
  DATA_E_SCHEMA_FACET: {
    severity: "error",
    area: "schema",
    charts: [],
    params: ["column", "input", "type", "allowed", "suggestion"],
    user: { en: "A column type has a detail that does not fit.", de: "Ein Spaltentyp hat eine Angabe, die nicht passt." },
    dev: { en: "\"{input}\" does not fit {type} (for \"{column}\"). Allowed: {allowed}.", de: "„{input}“ passt nicht zu {type} (für „{column}“). Erlaubt: {allowed}." },
    fix: { en: "Write `type:detail`, such as `temporal:month`, `currency:EUR`, `percent:0-100`.", de: "`typ:angabe` schreiben, etwa `temporal:month`, `currency:EUR`, `percent:0-100`." },
  },
  DATA_E_NO_CHART_FITS: {
    severity: "error",
    area: "auto",
    charts: [],
    params: ["columns"],
    user: { en: "No chart fits this data yet: it needs at least one column with numbers.", de: "Zu diesen Daten passt noch kein Diagramm: es braucht mindestens eine Spalte mit Zahlen." },
    dev: { en: "No contract matches the detected columns ({columns}).", de: "Kein Vertrag passt zu den erkannten Spalten ({columns})." },
    fix: { en: "Add a column with numbers, or override a column type with the `schema` option if one was misread.", de: "Eine Spalte mit Zahlen ergänzen, oder einen falsch erkannten Spaltentyp mit der Option `schema` überschreiben." },
  },
  DATA_E_TOO_FEW_ROWS: {
    severity: "error",
    area: "auto",
    charts: [],
    params: ["rows", "min", "columns"],
    user: { en: "One row is not enough for a chart: it needs at least {min} rows to compare.", de: "Eine Zeile reicht für kein Diagramm: es braucht mindestens {min} Zeilen zum Vergleichen." },
    dev: { en: "The data has numbers but only {rows} row; every chart compares at least {min} rows or categories ({columns}).", de: "Die Daten haben Zahlen, aber nur {rows} Zeile; jedes Diagramm vergleicht mindestens {min} Zeilen oder Kategorien ({columns})." },
    fix: { en: "Add more rows, or show a single value as a number (a stat tile) instead of a chart.", de: "Weitere Zeilen ergänzen, oder einen einzelnen Wert als Zahl (Kennzahl-Kachel) statt als Diagramm zeigen." },
  },
  DATA_E_UNKNOWN_CHART: {
    severity: "error",
    area: "auto",
    charts: [],
    params: ["chart", "allowed", "suggestion"],
    user: { en: "The chosen chart type is not known.", de: "Der gewählte Diagrammtyp ist unbekannt." },
    dev: { en: "There is no chart \"{chart}\". Charts: {allowed}.", de: "Es gibt kein Diagramm „{chart}“. Diagramme: {allowed}." },
    fix: { en: "Use one of the chart names.", de: "Einen der Diagrammnamen verwenden." },
  },
  DATA_W_CHART_UNFIT: {
    severity: "warning",
    area: "auto",
    charts: [],
    params: ["chart", "best"],
    user: { en: "The chosen chart does not fit this data well.", de: "Das gewählte Diagramm passt nicht gut zu diesen Daten." },
    dev: { en: "The {chart} chart was asked for, but no field fits all of its required channels; showing the closest setup. Best fit: {best}.", de: "Das Diagramm {chart} wurde verlangt, aber nicht für alle nötigen Kanäle passt ein Feld; gezeigt wird die nächstbeste Belegung. Beste Wahl: {best}." },
    fix: { en: "Let the auto-select choose, or set the fields yourself.", de: "Die automatische Wahl entscheiden lassen, oder die Felder selbst setzen." },
  },
  DATA_E_PAYLOAD_INVALID: {
    severity: "error",
    area: "data",
    charts: [],
    params: ["problem"],
    user: { en: "This chart got data it cannot read.", de: "Dieses Diagramm hat Daten bekommen, die es nicht lesen kann." },
    dev: { en: "The chart payload is not valid: {problem}.", de: "Die Diagramm-Payload ist nicht gültig: {problem}." },
    fix: { en: "Build the payload with `buildPayload` (TypeScript) or `charts.build_payload` (Python), or check it against `/schema/payload.v1.schema.json`.", de: "Die Payload mit `buildPayload` (TypeScript) oder `charts.build_payload` (Python) bauen, oder gegen `/schema/payload.v1.schema.json` prüfen." },
  },
  DATA_E_PAYLOAD_VERSION: {
    severity: "error",
    area: "data",
    charts: [],
    params: ["found", "supported"],
    user: { en: "This chart got data in a format it does not know.", de: "Dieses Diagramm hat Daten in einem Format bekommen, das es nicht kennt." },
    dev: { en: "The chart payload has version {found}; this library reads version {supported}.", de: "Die Diagramm-Payload hat Version {found}; diese Bibliothek liest Version {supported}." },
    fix: { en: "Update the library on the side that is older, so server and browser speak the same payload version.", de: "Die Bibliothek auf der älteren Seite aktualisieren, damit Server und Browser dieselbe Version sprechen." },
  },
  DATA_E_PAYLOAD_FETCH: {
    severity: "error",
    area: "data",
    charts: [],
    params: ["status", "url"],
    user: { en: "The data for this chart could not be loaded.", de: "Die Daten für dieses Diagramm konnten nicht geladen werden." },
    dev: { en: "Loading the chart payload failed ({status}) for {url}.", de: "Das Laden der Diagramm-Payload ist fehlgeschlagen ({status}) für {url}." },
    fix: { en: "Check that the endpoint answers with the payload as JSON, and that the browser may reach it (CORS, credentials).", de: "Prüfen, dass der Endpunkt die Payload als JSON liefert und der Browser ihn erreichen darf (CORS, Anmeldung)." },
  },
  DATA_E_PAYLOAD_OPTION: {
    severity: "error",
    area: "data",
    charts: [],
    params: ["option", "problem"],
    user: { en: "This chart is not set up completely yet.", de: "Dieses Diagramm ist noch nicht vollständig eingerichtet." },
    dev: { en: "The payload builder cannot use `{option}`: {problem}.", de: "Der Payload-Builder kann `{option}` nicht verwenden: {problem}." },
    fix: { en: "Change the option as the message says; every option is listed on the docs page \"Backend data\".", de: "Die Option wie in der Meldung beschrieben ändern; alle Optionen stehen auf der Doku-Seite „Daten aus dem Backend“." },
  },
} as const satisfies Record<string, ErrorEntry>

export type ErrorCode = keyof typeof CATALOGUE
export const ERROR_CODES = Object.keys(CATALOGUE) as ErrorCode[]

export type IssueParams = Record<string, string | number | undefined>

/** One problem found by a check: the code, how bad it is, and the values for the messages. */
export type Issue = {
  code: ErrorCode
  severity: Severity
  params: IssueParams
}

/** Replacement texts for one code: a string for every language, or one per language. */
export type MessageOverride = { user?: string | Partial<Localized>; dev?: string | Partial<Localized>; fix?: string | Partial<Localized> }
export type ErrorOverrides = Partial<Record<ErrorCode, MessageOverride>>

/** Where every code is explained; the anchor is the code in lower case with hyphens. */
export const DOCS_URL = "https://joulesspace.github.io/charts/docs/data/errors"
export const docsAnchor = (code: ErrorCode) => code.toLowerCase().replace(/_/g, "-")
export const docsLink = (code: ErrorCode) => `${DOCS_URL}#${docsAnchor(code)}`

export const severityOf = (code: ErrorCode): Severity => CATALOGUE[code].severity

/** The entries a chart can raise: only these need to ship with it. */
export function errorsFor(chart: ChartName): ErrorCode[] {
  return ERROR_CODES.filter((code) => {
    const charts: "all" | readonly ChartName[] = CATALOGUE[code].charts
    return charts === "all" || charts.includes(chart)
  })
}

function fill(template: string, params: IssueParams): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => (params[key] === undefined ? "" : String(params[key])))
}

function pick(text: string | Partial<Localized> | undefined, locale: Locale): string | undefined {
  if (text === undefined) return undefined
  return typeof text === "string" ? text : text[locale]
}

export type FormattedIssue = {
  code: ErrorCode
  severity: Severity
  user: string
  /** The developer message with the fix hint and the docs link. */
  dev: string
  fix: string
  docs: string
}

/** The messages of an issue in one language, with overrides applied. A suggestion becomes "Did you mean ...?". */
export function formatIssue(issue: Issue, options: { locale?: Locale; overrides?: ErrorOverrides } = {}): FormattedIssue {
  const locale = options.locale ?? "en"
  const entry = CATALOGUE[issue.code]
  const override = options.overrides?.[issue.code]
  const params = issue.params
  const user = fill(pick(override?.user, locale) ?? entry.user[locale], params)
  let dev = fill(pick(override?.dev, locale) ?? entry.dev[locale], params)
  if (typeof params.suggestion === "string" && params.suggestion) {
    dev += locale === "de" ? ` Meinten Sie „${params.suggestion}“?` : ` Did you mean "${params.suggestion}"?`
  }
  const fix = fill(pick(override?.fix, locale) ?? entry.fix[locale], params)
  return { code: issue.code, severity: issue.severity, user, dev, fix, docs: docsLink(issue.code) }
}

/** One line for the console or an agent: code, developer message, fix, docs link. */
export function issueText(issue: Issue, options: { locale?: Locale; overrides?: ErrorOverrides } = {}): string {
  const f = formatIssue(issue, options)
  const fixLabel = options.locale === "de" ? "Lösung" : "Fix"
  return `${f.code}: ${f.dev} ${fixLabel}: ${f.fix} ${f.docs}`
}

/** Checks a code typed by hand (in an override) and suggests the closest one. */
export function checkCode(code: string): { ok: true } | { ok: false; suggestion?: string } {
  return code in CATALOGUE ? { ok: true } : { ok: false, suggestion: closest(code, ERROR_CODES) }
}
