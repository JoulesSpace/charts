/**
 * The gallery charts in German: titles, subtitles, notes, sources, labels and names, laid over the English example
 * files on German pages (see lib/example-texts.ts). The numbers stay as they are.
 */
import { deNumber, dePercent, type ExampleTexts } from "@/lib/example-texts"

const planets = {
  Mercury: "Merkur",
  Venus: "Venus",
  Earth: "Erde",
  Mars: "Mars",
  Jupiter: "Jupiter",
  Saturn: "Saturn",
  Uranus: "Uranus",
  Neptune: "Neptun",
}

const regions = {
  Africa: "Afrika",
  Asia: "Asien",
  Europe: "Europa",
  "Latin America": "Lateinamerika",
  "Northern America": "Nordamerika",
  Oceania: "Ozeanien",
  World: "Welt",
}

const regionLabels = {
  asia: "Asien",
  latinAmerica: "Lateinamerika",
  africa: "Afrika",
  europe: "Europa",
  northernAmerica: "Nordamerika",
  oceania: "Ozeanien",
}

const power = {
  coal: "Kohle",
  gas: "Gas",
  nuclear: "Kernkraft",
  wind: "Wind",
  solar: "Solar",
}

const owid = "Quelle: Ember und Energy Institute via Our World in Data (CC BY 4.0)"
const nasa = "Quelle: NASA, Planetary Fact Sheet (gemeinfrei)"
const lifeSource = "Quelle: UN WPP, HMD und andere via Our World in Data (CC BY 4.0)"
const usgs = "Quelle: USGS Water Science School, nach Gleick (1996) (gemeinfrei)"
const eurostat = "Quelle: Eurostat, nrg_ind_ren (CC BY 4.0)"
const wikipedia = "Quelle: Wikipedia (Fakten; Text CC BY-SA 4.0)"
const plus = (value: number) => `${value > 0 ? "+" : ""}${deNumber(value)}`

/** German texts of every gallery chart, by file name in components/gallery/. */
export const galleryGerman: Record<string, ExampleTexts> = {
  "area-chart-germany-power-mix": {
    title: "In Deutschland haben Wind und Sonne Kohle und Kernkraft abgelöst",
    subtitle: "Anteil an der Stromerzeugung nach Quelle, 2000 bis 2025, in %",
    source: owid,
    description:
      "Kohle fiel von 52 % des deutschen Stroms im Jahr 2000 auf 21 % im Jahr 2025, Kernkraft von 30 % auf null, während Wind von 2 % auf 27 % und Solar von 0 auf 18 % stieg.",
    labels: { ...power, other: "Bioenergie, Wasser, Öl, Sonstige" },
  },
  "area-chart-world-solar-wind": {
    title: "Sonne und Wind lieferten 2025 17 % des weltweiten Stroms",
    subtitle: "Anteil an der weltweiten Stromerzeugung, 2000 bis 2025, in %",
    source: owid,
    description: "Wind wuchs von 0,2 % des weltweiten Stroms im Jahr 2000 auf 8,5 % im Jahr 2025, Solar von fast nichts auf 8,7 %.",
    labels: { wind: "Wind", solar: "Solar" },
    props: { valueFormatter: dePercent },
  },
  "bar-chart-billion-milestones": {
    title: "Die 2. Milliarde Menschen brauchte 123 Jahre, die 8. nur 11",
    subtitle: "Jahre, bis die Weltbevölkerung um eine weitere Milliarde wuchs",
    note: "1 Milliarde wurde um 1804 erreicht.",
    source: "Quelle: UN DESA, World Population Prospects (CC BY 3.0 IGO)",
    description:
      "Von 1 auf 2 Milliarden dauerte es 123 Jahre (1804 bis 1927), dann 33, 14, 13, 12, 12 und 11 Jahre bis zu 8 Milliarden im Jahr 2022.",
    labels: { years: "Jahre für eine Milliarde mehr" },
    values: {
      milestone: {
        "2 bn (1927)": "2 Mrd. (1927)",
        "3 bn (1960)": "3 Mrd. (1960)",
        "4 bn (1974)": "4 Mrd. (1974)",
        "5 bn (1987)": "5 Mrd. (1987)",
        "6 bn (1999)": "6 Mrd. (1999)",
        "7 bn (2011)": "7 Mrd. (2011)",
        "8 bn (2022)": "8 Mrd. (2022)",
      },
    },
  },
  "bar-chart-coal-then-now": {
    title: "Polen und Deutschland haben ihren Kohlestrom gesenkt, die Welt kaum",
    subtitle: "Anteil des Stroms aus Kohle, in %, 2000 und 2025",
    source: owid,
    description:
      "Kohleanteil am Strom: Polen 94,9 % im Jahr 2000 und 50,4 % im Jahr 2025, Deutschland 52,1 % und 20,6 %, Welt 38,0 % und 33,0 %, Frankreich 5,1 % und 0,3 %, Norwegen keiner.",
    values: { country: { Poland: "Polen", Germany: "Deutschland", World: "Welt", France: "Frankreich", Norway: "Norwegen" } },
    props: { valueFormatter: dePercent },
  },
  "bar-chart-day-and-year": {
    title: "Auf dem Merkur dauert ein Tag zwei Jahre",
    subtitle: "Länge eines Sonnentags und eines Jahres, in Erdtagen",
    note: "Mars: Ein Tag dauert 24,7 Stunden, gerundet also 1,0 Erdtage.",
    source: nasa,
    description:
      "Merkur: ein Tag von 175,9 Erdtagen und ein Jahr von 88,0. Venus: 116,8 und 224,7. Erde: 1 und 365,2. Mars: 1,0 und 687,0.",
    labels: { day: "Ein Tag (Sonnenaufgang bis Sonnenaufgang)", year: "Ein Jahr (ein Umlauf)" },
    values: { planet: planets },
    props: { valueFormatter: (value: number) => `${deNumber(value)} T` },
  },
  "bar-chart-eu-renewables": {
    title: "Schweden deckt zwei Drittel seiner Energie aus Erneuerbaren, Belgien weniger als ein Sechstel",
    subtitle: "Anteil Erneuerbarer am Bruttoendenergieverbrauch, EU-Länder, 2025, in %",
    source: eurostat,
    description:
      "Schweden 67,4 %, Finnland 54,2 % und Lettland 48,2 % liegen vorn; der EU-Schnitt ist 26,7 %; Irland 17,3 %, die Slowakei 16,9 % und Belgien 14,9 % liegen hinten.",
    labels: { share: "Erneuerbare (%)" },
    values: {
      country: {
        Sweden: "Schweden",
        Finland: "Finnland",
        Latvia: "Lettland",
        Denmark: "Dänemark",
        Austria: "Österreich",
        Estonia: "Estland",
        Lithuania: "Litauen",
        Portugal: "Portugal",
        Croatia: "Kroatien",
        Spain: "Spanien",
        EU: "EU",
        Romania: "Rumänien",
        Slovenia: "Slowenien",
        Germany: "Deutschland",
        France: "Frankreich",
        Greece: "Griechenland",
        Bulgaria: "Bulgarien",
        Netherlands: "Niederlande",
        Cyprus: "Zypern",
        Italy: "Italien",
        Luxembourg: "Luxemburg",
        Hungary: "Ungarn",
        Malta: "Malta",
        Czechia: "Tschechien",
        Poland: "Polen",
        Ireland: "Irland",
        Slovakia: "Slowakei",
        Belgium: "Belgien",
      },
    },
    props: { valueFormatter: dePercent },
  },
  "bar-chart-life-expectancy-regions": {
    title: "Ein Kind in Afrika kann 16 Jahre weniger erwarten als eines in Nordamerika",
    subtitle: "Lebenserwartung bei Geburt nach Region, 2023, in Jahren",
    source: lifeSource,
    description: "Nordamerika 79,6 Jahre, Ozeanien und Europa 79,1, Lateinamerika 75,7, Asien 74,6, Afrika 63,8.",
    labels: { years: "Lebenserwartung (Jahre)" },
    values: { region: regions },
    props: { valueFormatter: (value: number) => deNumber(value) },
  },
  "bar-chart-life-expectancy-spread": {
    title: "Zwei von drei Ländern haben heute eine Lebenserwartung von 70 oder mehr",
    subtitle: "Länder und Gebiete mit über 1 Million Menschen, nach Lebenserwartung bei Geburt 2023 (Jahre)",
    source: lifeSource,
    description:
      "Von 160 Ländern und Gebieten haben 104 eine Lebenserwartung von 70 Jahren oder mehr; am häufigsten ist die Spanne von 75 bis 79 Jahren (37), am seltensten 50 bis 54 (1).",
    labels: { countries: "Länder und Gebiete" },
  },
  "bar-chart-life-expectancy-then-now": {
    title: "Menschen leben 27 Jahre länger als 1950",
    subtitle: "Lebenserwartung bei Geburt in Jahren, 1950 und 2023",
    source: lifeSource,
    description:
      "Die Lebenserwartung der Welt stieg von 46,4 Jahren 1950 auf 73,2 im Jahr 2023; in Afrika von 37,2 auf 63,8, in Asien von 42,0 auf 74,6, in Europa von 62,0 auf 79,1.",
    values: { region: regions },
    props: { valueFormatter: (value: number) => deNumber(value) },
  },
  "bar-chart-planet-mass": {
    title: "Jupiter hat 71 % der Masse aller Planeten",
    subtitle: "Anteil an der Gesamtmasse der acht Planeten, in %",
    source: nasa,
    description:
      "Jupiter 71,18 %, Saturn 21,30 %, Neptun 3,83 %, Uranus 3,26 %; Erde, Venus, Mars und Merkur zusammen haben weniger als ein halbes Prozent.",
    labels: { share: "Anteil an der Masse aller Planeten (%)" },
    values: { planet: planets },
    props: { valueFormatter: dePercent },
  },
  "bar-chart-planet-moons": {
    title: "Saturn hat mehr Monde als alle anderen Planeten zusammen",
    subtitle: "Bekannte Monde je Planet, Stand November 2026",
    note: "Die Zahlen wachsen, weil Teleskope weitere kleine Monde finden.",
    source: nasa,
    description: "Saturn 274, Jupiter 95, Uranus 28, Neptun 16, Mars 2, Erde 1, Venus und Merkur keinen.",
    labels: { moons: "Bekannte Monde" },
    values: { planet: planets },
  },
  "bar-chart-planet-sizes": {
    title: "Jupiter ist 29-mal so breit wie Merkur",
    subtitle: "Durchmesser der Planeten in tausend km, kleinster zuerst",
    source: nasa,
    description: "Die Balken steigen von Merkur (4.879 km) über Mars, Venus, Erde, Neptun, Uranus und Saturn bis Jupiter (142.984 km).",
    labels: { diameter: "Durchmesser (km)" },
    values: { planet: planets },
    props: { valueFormatter: (value: number) => deNumber(value / 1000, value < 10000 ? 1 : 0) },
  },
  "bar-chart-planet-temperatures": {
    title: "Venus ist heißer als Merkur, obwohl sie fast doppelt so weit von der Sonne entfernt ist",
    subtitle: "Mittlere Temperatur in °C, Planeten in der Reihenfolge ab der Sonne",
    note: "Die dichte Kohlendioxid-Atmosphäre der Venus hält die Wärme fest.",
    source: nasa,
    description:
      "Mittlere Temperaturen: Merkur 167 °C, Venus 464 °C, Erde 15 °C, Mars -65 °C, Jupiter -110 °C, Saturn -140 °C, Uranus -195 °C, Neptun -200 °C.",
    labels: { temperature: "Mittlere Temperatur (°C)" },
    values: { planet: planets },
  },
  "bar-chart-seven-summits": {
    title: "Der Everest ist 1.888 m höher als der höchste Gipfel des nächsten Kontinents",
    subtitle: "Höchster Berg jedes Kontinents, in m über dem Meer",
    source: wikipedia,
    description: "Everest 8.849 m, Aconcagua 6.961, Denali 6.190, Kilimandscharo 5.895, Elbrus 5.642, Vinson 4.892, Puncak Jaya 4.884.",
    labels: { height: "Höhe (m)" },
    values: {
      mountain: {
        "Everest (Asia)": "Everest (Asien)",
        "Aconcagua (South America)": "Aconcagua (Südamerika)",
        "Denali (North America)": "Denali (Nordamerika)",
        "Kilimanjaro (Africa)": "Kilimandscharo (Afrika)",
        "Elbrus (Europe)": "Elbrus (Europa)",
        "Vinson (Antarctica)": "Vinson (Antarktika)",
        "Puncak Jaya (Oceania)": "Puncak Jaya (Ozeanien)",
      },
    },
    props: { valueFormatter: (value: number) => deNumber(value) },
  },
  "bar-chart-skyscrapers": {
    title: "Der Burj Khalifa ist fast doppelt so hoch wie das Empire State Building",
    subtitle: "Höhe bis zur architektonischen Spitze in m, kleinstes zuerst",
    source: wikipedia,
    description:
      "Acht Türme vom Willis Tower (442 m) und dem Empire State Building (443 m) bis zu Merdeka 118 (679 m) und dem Burj Khalifa (828 m).",
    labels: { height: "Höhe (m)" },
  },
  "bar-chart-warming-by-decade": {
    title: "Seit den 1970ern war jedes Jahrzehnt wärmer als das davor",
    subtitle: "Globale Oberflächentemperatur je Jahrzehnt, gegenüber dem Mittel 1951-1980, in °C",
    note: "Das letzte Jahrzehnt bisher: 2020 bis 2025.",
    source: "Quelle: NASA GISS, GISTEMP v4 (gemeinfrei)",
    description:
      "Die Jahrzehnte bleiben bis in die 1970er zwischen -0,33 und +0,04 °C, dann steigen sie auf +0,25, +0,39, +0,59, +0,81 und +1,07 °C in den 2020ern.",
    labels: { anomaly: "Abweichung von 1951-1980 (°C)" },
    props: { valueFormatter: (value: number) => `${plus(value)}°` },
  },
  "bar-chart-weight-on-planets": {
    title: "Auf dem Jupiter würde die Waage bei 70 kg 165 kg zeigen",
    subtitle: "Was eine Personenwaage für einen Menschen mit 70 kg auf jedem Planeten zeigt",
    note: "70 kg mal die Schwerkraft des Planeten geteilt durch die der Erde. Gasriesen haben keine Oberfläche: ihre Schwerkraft gilt an der Wolkenobergrenze.",
    source: nasa,
    description:
      "Ein Mensch mit 70 kg würde auf dem Jupiter 165 kg ablesen, auf dem Neptun 78,6, auf der Erde 70, auf Saturn, Venus und Uranus etwa 62 bis 64 und auf Merkur und Mars 26,4.",
    labels: { scale: "Auf der Waage (kg)" },
    values: { planet: planets },
    props: { valueFormatter: (value: number) => `${deNumber(value)} kg` },
  },
  "composed-chart-world-population": {
    title: "So viele Menschen wie nie, aber das Wachstum hat sich seit dem Höchststand 1963 mehr als halbiert",
    subtitle: "Weltbevölkerung in Milliarden (Balken) und ihr Wachstum pro Jahr in % (Linie), alle 10 Jahre",
    note: "Das Wachstum erreichte 1963 mit 2,3 % pro Jahr seinen Höchststand.",
    source: "Quelle: HYDE, Gapminder, UN WPP via Our World in Data (CC BY 4.0)",
    description:
      "Die Bevölkerung wuchs von 2,6 Milliarden 1953 auf 8,1 Milliarden 2023, während das jährliche Wachstum von 2,28 % 1963 auf 0,87 % 2023 fiel.",
    labels: { population: "Bevölkerung (Milliarden)", growthRate: "Wachstum pro Jahr (%)" },
    props: { valueFormatter: (value: number) => `${deNumber(value)} Mrd.`, rightValueFormatter: dePercent },
  },
  "line-chart-co2-mauna-loa": {
    title: "Der CO₂-Gehalt der Luft ist seit 1960 um mehr als ein Drittel gestiegen",
    subtitle: "Jahresmittel des CO₂ am Mauna Loa, Hawaii, in Teilen pro Million, alle 5 Jahre",
    source: "Quelle: NOAA Global Monitoring Laboratory (Daten der US-Regierung, frei nutzbar mit Nennung)",
    description: "Kohlendioxid stieg stetig von 316,9 ppm im Jahr 1960 auf 427,4 ppm im Jahr 2025.",
    labels: { co2: "CO₂ (ppm)" },
    props: { valueFormatter: (value: number) => deNumber(value) },
  },
  "line-chart-life-expectancy": {
    title: "Asien hat am meisten gewonnen: 30 Lebensjahre mehr seit 1953",
    subtitle: "Lebenserwartung bei Geburt nach Region, in Jahren, alle 10 Jahre; Asien in Farbe, die anderen Regionen in Grau",
    source: lifeSource,
    description:
      "Die Lebenserwartung in Asien stieg von 44,9 Jahren 1953 auf 74,6 im Jahr 2023, mehr als in Lateinamerika und Afrika (+25), Ozeanien (+16), Europa (+15) oder Nordamerika (+11).",
    labels: regionLabels,
    props: { valueFormatter: (value: number) => deNumber(value) },
  },
  "line-chart-solar-prices": {
    title: "Solarmodule kosten 99,9 % weniger als 1976",
    subtitle: "Preis von Photovoltaik-Modulen in US$ pro Watt, in Dollar von 2025",
    source: "Quelle: IRENA, Nemet (2009), Farmer und Lafond (2016) via Our World in Data (CC BY 4.0)",
    description: "Der Preis pro Watt fiel von 99,60 $ im Jahr 1976 auf 6,50 $ im Jahr 2000, 2,51 $ im Jahr 2010 und 0,12 $ im Jahr 2025.",
    labels: { price: "Modulpreis (US$ pro Watt)" },
    props: { valueFormatter: (value: number) => `${deNumber(value)} $` },
  },
  "pie-chart-fresh-water": {
    title: "Über zwei Drittel des Süßwassers der Erde sind gefroren",
    subtitle: "Wo das Süßwasser der Erde ist, in %",
    source: usgs,
    centerLabel: "Süßwasser",
    description: "Gletscher und Eiskappen halten 68,7 % des Süßwassers, Grundwasser 30,1 %, Seen, Flüsse, Boden und Luft 1,2 %.",
    labels: { ice: "Gletscher und Eiskappen", groundwater: "Grundwasser", surface: "Seen, Flüsse und Sonstiges" },
    props: { valueFormatter: dePercent },
  },
  "pie-chart-germany-power-2025": {
    title: "Wind und Sonne lieferten 2025 45 % des deutschen Stroms",
    subtitle: "Anteil an der Stromerzeugung nach Quelle, in %",
    source: owid,
    description: "Wind 27,2 %, Kohle 20,6 %, Solar 17,9 %, Gas 16,5 %, Bioenergie 10,1 %, Wasser, Öl und Sonstige 7,7 %.",
    labels: { ...power, bioenergy: "Bioenergie", other: "Wasser, Öl, Sonstige" },
    props: { valueFormatter: dePercent },
  },
  "pie-chart-population-by-region": {
    title: "Fast 6 von 10 Menschen leben in Asien",
    subtitle: "Weltbevölkerung nach Region, 2023, in Millionen",
    source: "Quelle: UN WPP 2024 via Our World in Data (CC BY 4.0)",
    description:
      "Von 8,1 Milliarden Menschen leben 4.778 Millionen in Asien, 1.481 Millionen in Afrika, 746 Millionen in Europa, 659 Millionen in Lateinamerika, 383 Millionen in Nordamerika und 46 Millionen in Ozeanien.",
    labels: regionLabels,
    props: { valueFormatter: (value: number) => `${deNumber(value)} Mio.` },
  },
  "radar-chart-earth-twins": {
    title: "Venus ist fast so groß wie die Erde, Mars nur halb so breit",
    subtitle: "Venus und Mars in % der Erde (Erde = 100)",
    source: nasa,
    description: "Venus erreicht bei Durchmesser, Masse, Schwerkraft, Dichte und Fluchtgeschwindigkeit 82 bis 95 Prozent der Erde, Mars 11 bis 71 Prozent.",
    labels: { venus: "Venus", mars: "Mars", earth: "Erde" },
    values: {
      measure: {
        Diameter: "Durchmesser",
        Mass: "Masse",
        Gravity: "Schwerkraft",
        Density: "Dichte",
        "Escape velocity": "Fluchtgeschwindigkeit",
      },
    },
    props: { valueFormatter: dePercent },
  },
  "radial-chart-eu-renewables-target": {
    title: "Die EU hat 63 % des Wegs zu ihrem Erneuerbaren-Ziel für 2030 geschafft",
    subtitle: "Erneuerbare am Bruttoendenergieverbrauch, 2025, gegenüber dem EU-weiten Ziel von 42,5 % für 2030",
    note: "Ein voller Ring ist das EU-Ziel von 42,5 %; die nationalen Ziele sind andere.",
    source: eurostat,
    centerValue: "63 %",
    centerLabel: "des EU-Ziels",
    description:
      "Erneuerbare erreichten 2025 26,7 % des Energieverbrauchs der EU, 63 % des Ziels von 42,5 %; Spanien 27,0 %, Deutschland 24,4 %, Frankreich 23,9 %, Italien 21,1 %.",
    labels: { spain: "Spanien", eu: "EU", germany: "Deutschland", france: "Frankreich", italy: "Italien" },
    props: { valueFormatter: dePercent },
  },
  "radial-chart-fresh-water-share": {
    title: "Nur 2,5 % des Wassers der Erde sind Süßwasser",
    subtitle: "Süßwasser als Anteil an allem Wasser der Erde",
    note: "Die übrigen 97,5 % sind Salzwasser, fast alles davon in den Ozeanen.",
    source: usgs,
    centerValue: "2,5 %",
    centerLabel: "ist Süßwasser",
    description: "Ein Ring, zu 2,5 Prozent gefüllt: der Anteil des Süßwassers an allem Wasser der Erde.",
    labels: { fresh: "Süßwasser" },
    props: { valueFormatter: dePercent },
  },
  "scatter-chart-co2-and-temperature": {
    title: "Jahre mit mehr CO₂ in der Luft waren wärmer",
    subtitle: "CO₂ in ppm gegen die Abweichung der globalen Temperatur von 1951-1980, alle 5 Jahre von 1960 bis 2025",
    source: "Quelle: NOAA GML (CO₂), NASA GISS GISTEMP v4 (Temperatur); gemeinfrei",
    description:
      "Vierzehn Punkte von 1960 (317 ppm, -0,02 °C) bis 2025 (427 ppm, +1,19 °C) steigen gemeinsam von links unten nach rechts oben.",
    labels: { co2: "CO₂ am Mauna Loa (ppm)", temperature: "Abweichung von 1951-1980 (°C)" },
    props: { xFormatter: (value: number) => deNumber(value), yFormatter: (value: number) => `${plus(value)} °C` },
  },
  "scatter-chart-orbits": {
    title: "Je weiter draußen, desto langsamer: Neptun braucht 164 Jahre für einen Umlauf",
    subtitle: "Mittlerer Abstand zur Sonne (Millionen km) gegen die Zeit für einen Umlauf (Erdjahre)",
    note: "Drittes Keplersches Gesetz: Das Quadrat der Umlaufzeit wächst mit der dritten Potenz des Abstands.",
    source: nasa,
    description: "Acht Punkte krümmen sich nach oben, von Merkur (58 Millionen km, 0,24 Jahre) bis Neptun (4.515 Millionen km, 164 Jahre).",
    labels: { distance: "Abstand zur Sonne (Millionen km)", period: "Umlaufzeit (Jahre)" },
    props: { xFormatter: (value: number) => deNumber(value), yFormatter: (value: number) => deNumber(value) },
  },
  "scatter-chart-wealth-and-health": {
    title: "Reichere Länder leben länger, bis etwa 30.000 $ pro Kopf",
    subtitle: "Die 30 bevölkerungsreichsten Länder 2022: BIP pro Kopf gegen Lebenserwartung; die Blasengröße ist die Bevölkerung",
    source: "Quelle: Maddison Project Database 2023, UN WPP und andere via Our World in Data (CC BY 4.0)",
    description:
      "Die Lebenserwartung steigt steil von der DR Kongo (844 $, 61 Jahre) bis etwa 20.000 $ pro Kopf und flacht darüber ab: Japan (38.269 $) erreicht 84 Jahre, die USA (58.487 $) 78.",
    labels: {
      income: "BIP pro Kopf (int. $, Preise von 2011)",
      lifeExpectancy: "Lebenserwartung (Jahre)",
      population: "Bevölkerung (Millionen)",
      Asia: "Asien",
      Africa: "Afrika",
      Europe: "Europa",
      "North America": "Nordamerika",
      "South America": "Südamerika",
    },
    props: {
      xFormatter: (value: number) => `${deNumber(value / 1000, 0)} Tsd. $`,
      yFormatter: (value: number) => deNumber(value),
    },
  },
  "pictogram-chart-people-by-region": {
    title: "Fast sechs von zehn Menschen leben in Asien",
    subtitle: "Bevölkerung nach Region, 2023; eine Figur sind 100 Millionen Menschen",
    source: "Quelle: UN WPP 2024 via Our World in Data (CC BY 4.0)",
    description:
      "Weltbevölkerung nach Region 2023: Asien 4,78 Milliarden, Afrika 1,48 Milliarden, Europa 746 Millionen, Lateinamerika 659 Millionen, Nordamerika 383 Millionen, Ozeanien 46 Millionen.",
    labels: regions,
    props: {
      unitLabel: "100 Millionen Menschen",
      valueFormatter: (value: number) => (value >= 1000 ? `${deNumber(Math.round(value / 100) / 10)} Mrd.` : `${deNumber(Math.round(value))} Mio.`),
    },
  },
  "slope-chart-coal-power": {
    title: "Polen und Deutschland haben ihren Kohlestrom halbiert oder stärker gesenkt, die Welt kaum",
    subtitle: "Anteil des Stroms aus Kohle, in %, 2000 und 2025",
    source: owid,
    description:
      "Kohleanteil am Strom von 2000 bis 2025: Polen von 94,9 % auf 50,4 %, Deutschland von 52,1 % auf 20,6 %, Welt von 38 % auf 33 %, Frankreich von 5,1 % auf 0,3 %.",
    values: { country: { Poland: "Polen", Germany: "Deutschland", World: "Welt", France: "Frankreich" } },
    props: { valueFormatter: dePercent, highlight: ["Polen", "Deutschland"] },
  },
  "dumbbell-chart-life-expectancy-gains": {
    title: "Asien hat seit 1950 33 Lebensjahre gewonnen, Nordamerika etwa 12",
    subtitle: "Lebenserwartung bei Geburt in Jahren, 1950 und 2023, nach dem Zugewinn sortiert",
    source: lifeSource,
    description:
      "Lebenserwartung von 1950 bis 2023: Asien von 42 auf 74,6 Jahre, Lateinamerika von 48,7 auf 75,7, Afrika von 37,2 auf 63,8, Welt von 46,4 auf 73,2, Ozeanien von 61,6 auf 79,1, Europa von 62 auf 79,1, Nordamerika von 68,1 auf 79,6.",
    values: { region: regions },
    props: { valueFormatter: (value: number) => deNumber(Math.round(value)) },
  },
  "pyramid-chart-eu-population": {
    title: "Die EU ist keine Pyramide mehr: die breiteste Stufe sind die 55- bis 59-Jährigen",
    subtitle: "Bevölkerung der EU nach Alter und Geschlecht, 1. Januar 2024, in Millionen",
    source: "Quelle: Eurostat, demo_pjangroup (CC BY 4.0)",
    description:
      "Bevölkerung der EU nach Fünfjahresstufen 2024. Jede Stufe unter 20 hat je etwa 10 bis 12 Millionen Frauen und Männer; die Stufen wachsen bis zu 16,3 Millionen Frauen und 15,9 Millionen Männern bei 55 bis 59 und schrumpfen dann. Über 85 leben 9,1 Millionen Frauen und 4,6 Millionen Männer.",
    labels: { women: "Frauen", men: "Männer" },
    props: { valueFormatter: (value: number) => `${deNumber(Math.round(value))} Mio.` },
  },
  "diverging-chart-eu-renewables-gap": {
    title: "Die nordischen und baltischen Länder liegen bei Erneuerbaren weit vor der EU",
    subtitle: "Anteil Erneuerbarer am Endenergieverbrauch, 2025: Punkte über oder unter dem EU-Wert von 26,7 %, die zehn höchsten und zehn niedrigsten",
    source: eurostat,
    note: "Berechnet als Anteil des Landes minus Anteil der EU.",
    description:
      "Anteil Erneuerbarer minus EU-Wert von 26,7 % im Jahr 2025: Schweden plus 40,7 Punkte, Finnland plus 27,5, Lettland plus 21,5, Dänemark plus 20,8, bis Spanien plus 0,3; unter dem EU-Wert liegen Zypern mit minus 4,7 bis Belgien mit minus 11,8.",
    labels: { gap: "Punkte über oder unter der EU" },
    values: {
      country: {
        Sweden: "Schweden",
        Finland: "Finnland",
        Latvia: "Lettland",
        Denmark: "Dänemark",
        Austria: "Österreich",
        Estonia: "Estland",
        Lithuania: "Litauen",
        Portugal: "Portugal",
        Croatia: "Kroatien",
        Spain: "Spanien",
        Cyprus: "Zypern",
        Italy: "Italien",
        Luxembourg: "Luxemburg",
        Hungary: "Ungarn",
        Malta: "Malta",
        Czechia: "Tschechien",
        Poland: "Polen",
        Ireland: "Irland",
        Slovakia: "Slowakei",
        Belgium: "Belgien",
      },
    },
    props: { valueFormatter: (value: number) => `${value > 0 ? "+" : ""}${deNumber(value)}` },
  },
}

/** German texts of the "before" charts of the makeovers, by gallery slug. */
export const beforeGerman: Record<string, ExampleTexts> = {
  "life-expectancy": { title: "Lebenserwartung nach Region", labels: regionLabels },
  "planet-mass": {
    title: "Masse der Planeten",
    labels: Object.fromEntries(Object.entries(planets)),
  },
  "co2-and-temperature": { title: "CO₂ und Temperatur", labels: { co2: "CO₂ (ppm)", temperature: "Temperatur (°C)" } },
  "life-expectancy-regions": {
    title: "Lebenserwartung nach Region, 2023",
    labels: { years: "Lebenserwartung (Jahre)" },
    values: { region: regions },
  },
}
