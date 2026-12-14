/* Reference lists for the type detection: countries (ISO 3166-1 alpha-2 and alpha-3 codes with English and German
   names and common short forms), German, Austrian and Swiss states and US states (names and postal codes).
   Pure data and lookups; no React, no DOM. Matching is case-insensitive for names and exact (upper case) for codes.
   Use for: deciding whether a text column holds countries or regions. Not a geocoder: cities stay categories. */

/** one line per country: alpha-2, alpha-3, then names separated by "|" (English first, German, short forms) */
const COUNTRY_TABLE = `
AD AND Andorra
AE ARE United Arab Emirates|Vereinigte Arabische Emirate|UAE|VAE
AF AFG Afghanistan
AG ATG Antigua and Barbuda|Antigua und Barbuda
AL ALB Albania|Albanien
AM ARM Armenia|Armenien
AO AGO Angola
AR ARG Argentina|Argentinien
AT AUT Austria|Österreich|Oesterreich
AU AUS Australia|Australien
AZ AZE Azerbaijan|Aserbaidschan
BA BIH Bosnia and Herzegovina|Bosnien und Herzegowina|Bosnia
BB BRB Barbados
BD BGD Bangladesh|Bangladesch
BE BEL Belgium|Belgien
BF BFA Burkina Faso
BG BGR Bulgaria|Bulgarien
BH BHR Bahrain
BI BDI Burundi
BJ BEN Benin
BN BRN Brunei
BO BOL Bolivia|Bolivien
BR BRA Brazil|Brasilien
BS BHS Bahamas
BT BTN Bhutan
BW BWA Botswana|Botsuana
BY BLR Belarus
BZ BLZ Belize
CA CAN Canada|Kanada
CD COD Democratic Republic of the Congo|Demokratische Republik Kongo|DR Congo|DR Kongo
CF CAF Central African Republic|Zentralafrikanische Republik
CG COG Republic of the Congo|Republik Kongo|Congo|Kongo
CH CHE Switzerland|Schweiz
CI CIV Ivory Coast|Elfenbeinküste|Côte d'Ivoire
CL CHL Chile
CM CMR Cameroon|Kamerun
CN CHN China
CO COL Colombia|Kolumbien
CR CRI Costa Rica
CU CUB Cuba|Kuba
CV CPV Cape Verde|Kap Verde|Cabo Verde
CY CYP Cyprus|Zypern
CZ CZE Czechia|Tschechien|Czech Republic|Tschechische Republik
DE DEU Germany|Deutschland|Bundesrepublik Deutschland
DJ DJI Djibouti|Dschibuti
DK DNK Denmark|Dänemark|Daenemark
DM DMA Dominica
DO DOM Dominican Republic|Dominikanische Republik
DZ DZA Algeria|Algerien
EC ECU Ecuador
EE EST Estonia|Estland
EG EGY Egypt|Ägypten|Aegypten
ER ERI Eritrea
ES ESP Spain|Spanien
ET ETH Ethiopia|Äthiopien|Aethiopien
FI FIN Finland|Finnland
FJ FJI Fiji|Fidschi
FM FSM Micronesia|Mikronesien
FR FRA France|Frankreich
GA GAB Gabon|Gabun
GB GBR United Kingdom|Vereinigtes Königreich|Great Britain|Großbritannien|Grossbritannien|UK|Britain
GD GRD Grenada
GE GEO Georgia|Georgien
GH GHA Ghana
GM GMB Gambia
GN GIN Guinea
GQ GNQ Equatorial Guinea|Äquatorialguinea
GR GRC Greece|Griechenland
GT GTM Guatemala
GW GNB Guinea-Bissau
GY GUY Guyana
HK HKG Hong Kong|Hongkong
HN HND Honduras
HR HRV Croatia|Kroatien
HT HTI Haiti
HU HUN Hungary|Ungarn
ID IDN Indonesia|Indonesien
IE IRL Ireland|Irland
IL ISR Israel
IN IND India|Indien
IQ IRQ Iraq|Irak
IR IRN Iran
IS ISL Iceland|Island
IT ITA Italy|Italien
JM JAM Jamaica|Jamaika
JO JOR Jordan|Jordanien
JP JPN Japan
KE KEN Kenya|Kenia
KG KGZ Kyrgyzstan|Kirgisistan
KH KHM Cambodia|Kambodscha
KI KIR Kiribati
KM COM Comoros|Komoren
KN KNA Saint Kitts and Nevis|St. Kitts und Nevis
KP PRK North Korea|Nordkorea
KR KOR South Korea|Südkorea|Suedkorea|Korea
KW KWT Kuwait
KZ KAZ Kazakhstan|Kasachstan
LA LAO Laos
LB LBN Lebanon|Libanon
LC LCA Saint Lucia|St. Lucia
LI LIE Liechtenstein
LK LKA Sri Lanka
LR LBR Liberia
LS LSO Lesotho
LT LTU Lithuania|Litauen
LU LUX Luxembourg|Luxemburg
LV LVA Latvia|Lettland
LY LBY Libya|Libyen
MA MAR Morocco|Marokko
MC MCO Monaco
MD MDA Moldova|Moldau|Moldawien
ME MNE Montenegro
MG MDG Madagascar|Madagaskar
MH MHL Marshall Islands|Marshallinseln
MK MKD North Macedonia|Nordmazedonien|Macedonia|Mazedonien
ML MLI Mali
MM MMR Myanmar|Burma
MN MNG Mongolia|Mongolei
MR MRT Mauritania|Mauretanien
MT MLT Malta
MU MUS Mauritius
MV MDV Maldives|Malediven
MW MWI Malawi
MX MEX Mexico|Mexiko
MY MYS Malaysia
MZ MOZ Mozambique|Mosambik
NA NAM Namibia
NE NER Niger
NG NGA Nigeria
NI NIC Nicaragua
NL NLD Netherlands|Niederlande|Holland
NO NOR Norway|Norwegen
NP NPL Nepal
NR NRU Nauru
NZ NZL New Zealand|Neuseeland
OM OMN Oman
PA PAN Panama
PE PER Peru
PG PNG Papua New Guinea|Papua-Neuguinea
PH PHL Philippines|Philippinen
PK PAK Pakistan
PL POL Poland|Polen
PR PRI Puerto Rico
PS PSE Palestine|Palästina|Palaestina
PT PRT Portugal
PW PLW Palau
PY PRY Paraguay
QA QAT Qatar|Katar
RO ROU Romania|Rumänien|Rumaenien
RS SRB Serbia|Serbien
RU RUS Russia|Russland|Russian Federation|Russische Föderation
RW RWA Rwanda|Ruanda
SA SAU Saudi Arabia|Saudi-Arabien
SB SLB Solomon Islands|Salomonen
SC SYC Seychelles|Seychellen
SD SDN Sudan
SE SWE Sweden|Schweden
SG SGP Singapore|Singapur
SI SVN Slovenia|Slowenien
SK SVK Slovakia|Slowakei
SL SLE Sierra Leone
SM SMR San Marino
SN SEN Senegal
SO SOM Somalia
SR SUR Suriname
SS SSD South Sudan|Südsudan
ST STP São Tomé and Príncipe|São Tomé und Príncipe
SV SLV El Salvador
SY SYR Syria|Syrien
SZ SWZ Eswatini|Swaziland|Swasiland
TD TCD Chad|Tschad
TG TGO Togo
TH THA Thailand
TJ TJK Tajikistan|Tadschikistan
TL TLS Timor-Leste|Osttimor|East Timor
TM TKM Turkmenistan
TN TUN Tunisia|Tunesien
TO TON Tonga
TR TUR Turkey|Türkei|Tuerkei|Türkiye
TT TTO Trinidad and Tobago|Trinidad und Tobago
TV TUV Tuvalu
TW TWN Taiwan
TZ TZA Tanzania|Tansania
UA UKR Ukraine
UG UGA Uganda
US USA United States|Vereinigte Staaten|United States of America|Vereinigte Staaten von Amerika|USA|US|America|Amerika
UY URY Uruguay
UZ UZB Uzbekistan|Usbekistan
VA VAT Vatican City|Vatikanstadt|Vatikan|Holy See
VC VCT Saint Vincent and the Grenadines|St. Vincent und die Grenadinen
VE VEN Venezuela
VN VNM Vietnam|Viet Nam
VU VUT Vanuatu
WS WSM Samoa
XK XKX Kosovo
YE YEM Yemen|Jemen
ZA ZAF South Africa|Südafrika|Suedafrika
ZM ZMB Zambia|Sambia
ZW ZWE Zimbabwe|Simbabwe
`

/** a code that is used in practice although it is not the ISO code */
const EXTRA_COUNTRY_CODES = ["UK", "EL"]

const ALPHA2 = new Set<string>(EXTRA_COUNTRY_CODES)
const ALPHA3 = new Set<string>()
const COUNTRY_NAMES = new Set<string>()
/** alpha-2 code, alpha-3 code or lower-case name to the alpha-3 code */
const TO_ALPHA3 = new Map<string, string>([["UK", "GBR"], ["EL", "GRC"]])
for (const line of COUNTRY_TABLE.split("\n")) {
  const m = /^([A-Z]{2}) ([A-Z]{3}) (.+)$/.exec(line.trim())
  if (!m) continue
  ALPHA2.add(m[1])
  ALPHA3.add(m[2])
  TO_ALPHA3.set(m[1], m[2])
  TO_ALPHA3.set(m[2], m[2])
  for (const name of m[3].split("|")) {
    COUNTRY_NAMES.add(name.toLowerCase())
    TO_ALPHA3.set(name.toLowerCase(), m[2])
  }
}

/** how a value names a country: by name, by a two-letter or a three-letter code */
export type CountryMatch = "name" | "alpha2" | "alpha3"

/** whether a text names a country, and how */
export function countryMatch(value: string): CountryMatch | undefined {
  const s = value.trim()
  if (/^[A-Z]{2}$/.test(s)) return ALPHA2.has(s) ? "alpha2" : undefined
  if (/^[A-Z]{3}$/.test(s) && ALPHA3.has(s)) return "alpha3"
  return COUNTRY_NAMES.has(s.toLowerCase()) ? "name" : undefined
}

/** German Länder (names de/en, some short forms) */
const DE_REGIONS = [
  "baden-württemberg", "baden-wuerttemberg", "bayern", "bavaria", "berlin", "brandenburg", "bremen", "hamburg", "hessen", "hesse",
  "mecklenburg-vorpommern", "mecklenburg-western pomerania", "niedersachsen", "lower saxony", "nordrhein-westfalen", "north rhine-westphalia",
  "rheinland-pfalz", "rhineland-palatinate", "saarland", "sachsen", "saxony", "sachsen-anhalt", "saxony-anhalt", "schleswig-holstein",
  "thüringen", "thueringen", "thuringia",
]
/** Austrian Bundesländer */
const AT_REGIONS = [
  "wien", "vienna", "niederösterreich", "lower austria", "oberösterreich", "upper austria", "steiermark", "styria", "tirol", "tyrol",
  "kärnten", "carinthia", "salzburg", "vorarlberg", "burgenland",
]
/** Swiss cantons */
const CH_REGIONS = [
  "zürich", "zurich", "bern", "luzern", "lucerne", "uri", "schwyz", "obwalden", "nidwalden", "glarus", "zug", "freiburg", "fribourg",
  "solothurn", "basel-stadt", "basel-landschaft", "basel", "schaffhausen", "appenzell ausserrhoden", "appenzell innerrhoden",
  "st. gallen", "graubünden", "grisons", "aargau", "thurgau", "tessin", "ticino", "waadt", "vaud", "wallis", "valais", "neuenburg",
  "neuchâtel", "genf", "geneva", "genève", "jura",
]
/** German Länder, Austrian Bundesländer, Swiss cantons (names de/en, some short forms) */
const DACH_REGIONS = [...DE_REGIONS, ...AT_REGIONS, ...CH_REGIONS]

/** US states and the District of Columbia: postal code and name */
const US_STATE_TABLE = `
AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|FL Florida|GA Georgia|HI Hawaii|ID Idaho|
IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|
MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|
ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|
UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming|DC District of Columbia`

const US_CODES = new Set<string>()
const REGION_NAMES = new Set<string>(DACH_REGIONS)
for (const entry of US_STATE_TABLE.split("|")) {
  const m = /^([A-Z]{2}) (.+)$/.exec(entry.trim())
  if (!m) continue
  US_CODES.add(m[1])
  REGION_NAMES.add(m[2].toLowerCase())
}
/** German Länder short codes as used in tables (BW, BY, NW ...) */
const DE_STATE_CODES = new Set(["BW", "BY", "BE", "BB", "HB", "HH", "HE", "MV", "NI", "NW", "RP", "SL", "SN", "ST", "SH", "TH"])

/** a region name (German, Austrian, Swiss or US state) */
export const isRegionName = (value: string) => REGION_NAMES.has(value.trim().toLowerCase())
/** a two-letter US state code */
export const isUsStateCode = (value: string) => US_CODES.has(value.trim())
/** a two-letter code of a German Land */
export const isDeStateCode = (value: string) => DE_STATE_CODES.has(value.trim())

/** The ISO 3166-1 alpha-3 code of a country named by its name (English or German), alpha-2 or alpha-3 code. */
export function countryAlpha3(value: string): string | undefined {
  const s = value.trim()
  return TO_ALPHA3.get(/^[A-Z]{2,3}$/.test(s) ? s : s.toLowerCase())
}

const DE_NAMES = new Set(DE_REGIONS)
const AT_NAMES = new Set(AT_REGIONS)
const CH_NAMES = new Set(CH_REGIONS)

/**
 * The country whose first-level regions a value names: "DE" (German Land, name or short code), "AT", "CH" or
 * "US" (state name or postal code). Names that two countries share are not resolved further ("Bern" is Swiss).
 */
export function regionCountry(value: string): "DE" | "AT" | "CH" | "US" | undefined {
  const s = value.trim()
  const lower = s.toLowerCase()
  if (DE_NAMES.has(lower) || DE_STATE_CODES.has(s)) return "DE"
  if (AT_NAMES.has(lower)) return "AT"
  if (CH_NAMES.has(lower)) return "CH"
  if (US_CODES.has(s) || (REGION_NAMES.has(lower) && !DACH_REGIONS.includes(lower))) return "US"
  return undefined
}
