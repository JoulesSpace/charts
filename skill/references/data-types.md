# Data types and how they are detected

Generated from `lib/core/data-types.ts` and the reasons of `lib/core/detect.ts`.

| Type | Means | Examples |
| --- | --- | --- |
| `quantitative` | number: A measured or counted amount you can add up or average. | `42`, `1,234.5`, `1.234,5`, `12 kg` |
| `currency` | amount of money: A number with a currency. | `€ 1.200,00`, `$1,200`, `1200 EUR` |
| `percent` | percent: A share, written as 0 to 1 or 0 to 100. | `12 %`, `0.12`, `12,5%` |
| `duration` | duration: A length of time. | `1:30`, `90 min`, `PT1H30M`, `250 ms` |
| `temporal` | point in time: A date or time, with a granularity from year to second. | `2026-03-01`, `01.03.2026`, `3/1/2026`, `2026-Q1`, `KW 9/2026`, `Mar 2026` |
| `ordinal` | level: Categories with an order: sizes, ratings, ranges. | `S, M, L`, `low, medium, high`, `18-29, 30-49, 50+`, `sehr gut, gut` |
| `nominal` | category: Groups without an order: products, teams, colors. | `Apples`, `North`, `Team B` |
| `boolean` | yes/no: Two values that mean yes and no. | `true / false`, `ja / nein`, `x / (empty)` |
| `geo` | place: A country, region, postal code, latitude or longitude. | `Germany`, `DE`, `Bayern`, `DE-BY`, `80331`, `48.137` |
| `id` | identifier: A key that names one row: never summed, never grouped. | `A-1043`, `0815`, `3f2b...-uuid`, `mail@example.com` |
| `text` | text: Free text such as comments. | `Delivery was late but friendly.` |
| `unknown` | unknown: Empty or unreadable. | - |

## Facets

- `temporal` granularity, coarse to fine: `year`, `quarter`, `month`, `week`, `day`, `hour`, `minute`, `second`.
- `geo` kind: `lat`, `lon`, `country`, `region`, `postal`.
- `currency`: an ISO 4217 code (`EUR`); missing when only the column name hints at money.
- `percent`: scale `0-1` or `0-100`.
- `duration` unit: `ms`, `s`, `min`, `h`, `d`; `quantitative` may carry a unit (`kg`).
- `ordinal`: the levels, lowest first.

## How detection decides

`detectColumns(input, options)` reads rows (array of objects), columns (`{ a: [...] }`), CSV text or an Arrow
table. Per column it returns `type`, `facets`, `confidence` (0 to 1), `cardinality`, `nulls`, `isUnique`,
`min`/`max`, `samples`, likely `roles` and the `reasons`, each with a stable code. The reasons it can give:

- `allEmpty`: The column is empty.
- `nameHint`: The column name “{column}” suggests {type}.
- `numbers`: {share} of the values are numbers.
- `numbersAsText`: The numbers are written as text, decimal separator “{decimal}”.
- `thousands`: The numbers have thousands separators.
- `currencySymbol`: The values carry a currency sign ({currency}).
- `currencyName`: The name sounds like an amount of money; currency unknown.
- `percentSign`: The values carry a percent sign.
- `percentRange`: The name sounds like a share and the values lie between {min} and {max}.
- `dateFormat`: {share} of the values are dates ({format}).
- `granularity`: Finest level of the points in time: {granularity}.
- `yearByName`: Whole numbers between {min} and {max} and the name “{column}”: years.
- `yearByRange`: Consecutive whole numbers between {min} and {max} look like years.
- `yearRejected`: The numbers lie in the range of years, but the name points to an amount.
- `unixSeconds`: Large whole numbers in the range of Unix timestamps in seconds.
- `unixMs`: Large whole numbers in the range of Unix timestamps in milliseconds.
- `excelSerial`: Numbers in the range of Excel date serials (option set).
- `uuid`: The values are UUIDs.
- `uniqueValues`: Each of the {count} values occurs only once.
- `sequentialIntegers`: The values count up without gaps, like a running number.
- `leadingZeros`: Some values start with 0; this is a code, not an amount.
- `postalCode`: Fixed digit strings and the name point to postal codes.
- `latRange`: Values between -90 and 90 and the name “{column}”: latitude.
- `lonRange`: Values between -180 and 180 and the name “{column}”: longitude.
- `countryValues`: {share} of the values are country names or country codes.
- `regionCodes`: The values are region codes or region names.
- `booleanTokens`: Only two values that mean yes and no ({values}).
- `binaryNumbers`: Only the numbers 0 and 1; read as yes or no. Override the type if it is an amount.
- `ordinalScale`: Known order of levels: {order}.
- `ordinalNumbered`: The levels are numbered (“{example}”).
- `ratingScale`: Small whole numbers from {min} to {max} and the name sounds like a rating.
- `longText`: Long texts ({length} characters on average).
- `fewValues`: {count} distinct values: good for grouping.
- `manyValues`: {count} distinct values: too many for grouping.
- `mixedValues`: {share} of the values do not fit the type.
- `durationClock`: The values are durations written as hours:minutes.
- `durationUnit`: The values are durations in {unit}.
- `unitSuffix`: The values carry the unit {unit}.
- `override`: Type from the schema: {spec}.
- `checkboxMarks`: Only the mark “{mark}” and empty cells: a checkbox, empty means no.
- `timeOfDay`: The values are times of day without a date.
- `durationIso`: The values are ISO 8601 durations (such as PT1H30M).
- `yyyymmdd`: Eight-digit numbers are valid dates written as YYYYMMDD.
- `yyyymm`: Six-digit numbers are months written as YYYYMM.
- `dateOrderAmbiguous`: No value tells day and month apart (such as {example}); read as {order}. Set it with the dayFirst option.
- `decimalAmbiguous`: “{example}” can be a whole number with a thousands point or a decimal fraction; read with decimal separator “{decimal}”.
- `mixedUnits`: The values carry different units ({units}); make them uniform before plotting.
- `censoredValues`: {count} values are limits such as “<0.5”; they count as numbers but are not plotted.
- `ordinalRanges`: The values are ranges, ordered by their lower bound: {order}.
- `decades`: The values are decades, ordered in time: {order}.
- `versionStrings`: The values are version numbers (such as {example}).
- `emailValues`: The values are e-mail addresses.
- `urlValues`: The values are web addresses.
- `jsonValues`: The values are JSON objects or lists.

Empty cells (`""`, `NA`, `n/a`, `-`, ...) count as nulls, not as values. German numbers (`1.234,5`) and dates
(`01.03.2026`) are read; after a `;` delimiter the decimal separator defaults to `,`.

## Options

- `schema`: override types, `{ revenue: "currency:EUR", month: "temporal:month", code: "nominal" }` or the same as one line of text
  (`"revenue: currency:EUR, month: temporal:month"`). Bad entries come back in `schemaErrors` with a suggestion.
- `dayFirst`: read `03/04/2026` as 3 April (default month first; German dotted dates are always day first).
- `decimal`: `","` or `"."` when the data cannot tell.
- `excelDates`: read integers 20000 to 80000 as Excel date serials (off by default).
- `locale`: `"en"` or `"de"` for the reasons.

## One-line schema syntax

`type` or `type:facet`: `temporal:month`, `currency:EUR`, `percent:0-1`, `percent:0-100`,
`geo:lat`, `geo:country`, `duration:min`, `quantitative:kg`, `ordinal:low|medium|high`.
