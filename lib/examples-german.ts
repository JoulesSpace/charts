/**
 * The examples of the docs in German, laid over the English example files on German pages (see
 * lib/example-texts.ts). By file name in components/examples/. Made-up names (cities, teams) stay.
 */
import { germanTimelinePlayerLabels } from "@/lib/chart-labels-german"
import type { ExampleTexts } from "@/lib/example-texts"
import { chartExamplesGerman } from "@/lib/examples-german-charts"

/** The buttons of the timeline player. */
export const germanPlayerLabels = germanTimelinePlayerLabels

const madeUpCities = "Quelle: erfundene Städte und Zahlen für dieses Beispiel"
const madeUpTeams = "Quelle: erfundene Mannschaften und Ergebnisse für dieses Beispiel"
const player = { labels: germanPlayerLabels }

/** German texts of the examples, by file name in components/examples/: the chart examples and the motion ones. */
export const examplesGerman: Record<string, ExampleTexts> = {
  ...chartExamplesGerman,
  "motion-chart-demo": { props: { label: "Vier Elemente wechseln über drei Zustände den Rang", labels: germanPlayerLabels } },
  "bar-race-demo": {
    title: "Riverton wuchs in 25 Jahren von der kleinsten zur größten Stadt",
    subtitle: "Einwohner in Tausend",
    source: madeUpCities,
    props: player,
  },
  "bar-race-stepped": {
    title: "Riverton wuchs in 25 Jahren von der kleinsten zur größten Stadt",
    subtitle: "Einwohner in Tausend, ein Jahr nach dem anderen",
    source: madeUpCities,
    props: player,
  },
  "bar-race-annotations": {
    title: "Riverton wuchs, nachdem die Bahnlinie eröffnet wurde",
    subtitle: "Einwohner in Tausend",
    source: "Quelle: erfundene Städte, Zahlen und Ereignisse für dieses Beispiel",
    props: {
      ...player,
      annotations: [
        { label: "Die neue Bahnlinie wird eröffnet", from: 2006, to: 2010, target: "riverton" },
        { label: "Riverton wird Hauptstadt der Region", from: 2014, to: 2018 },
        { label: "Größte Stadt", from: 2021, to: 2024, target: "riverton" },
      ],
    },
  },
  "bar-race-portrait": { title: "Riverton ist jetzt die größte Stadt", source: madeUpCities, props: player },
  "bar-race-marketing": { title: "Riverton ist jetzt die größte Stadt", source: madeUpCities, props: player },
  "bar-race-research": { title: "Einwohner von sieben Städten, 2000 bis 2024", source: madeUpCities, props: player },
  "bar-race-ladder": {
    title: "Von Pluto bis Jupiter, kleinster zuerst",
    subtitle: "Durchmesser am Äquator, in km",
    source: "Quelle: NASA Planetary Fact Sheet",
    labels: { diameter: "Durchmesser in km" },
    values: {
      body: {
        Jupiter: "Jupiter",
        Earth: "Erde",
        Mercury: "Merkur",
        Saturn: "Saturn",
        Pluto: "Pluto",
        Venus: "Venus",
        Neptune: "Neptun",
        Mars: "Mars",
        Moon: "Mond",
        Uranus: "Uranus",
      },
    },
    props: player,
  },
  "line-race-demo": {
    title: "Rovers übernahmen am letzten Spieltag die Führung",
    subtitle: "Punkte nach jedem Spieltag",
    source: madeUpTeams,
    props: player,
  },
  "line-race-annotations": {
    title: "Rovers übernahmen nach der Winterpause die Führung",
    subtitle: "Punkte nach jedem Spieltag",
    source: "Quelle: erfundene Mannschaften, Ergebnisse und Ereignisse für dieses Beispiel",
    props: {
      ...player,
      annotations: [
        { label: "Winterpause", from: 10, at: 10, to: 20 },
        { label: "Neuer Stürmer", from: 12, to: 16, target: "rovers" },
      ],
    },
  },
  "line-race-stepped": {
    title: "Rovers übernahmen am letzten Spieltag die Führung",
    subtitle: "Punkte nach jedem Spieltag, ein Spieltag nach dem anderen",
    source: madeUpTeams,
    props: player,
  },
  "tile-map-demo": {
    title: "Von sechs Gründern zu 27 Mitgliedern",
    subtitle: "Mitglieder der Europäischen Gemeinschaften und der EU, jedes Jahr seit 1958",
    source: "Quelle: Europäische Union, EU-Länder und ihre Beitrittsdaten (europa.eu); Kachelraster eigenes",
    values: {
      event: {
        "Six countries found the European Economic Community": "Sechs Länder gründen die Europäische Wirtschaftsgemeinschaft",
        "Denmark, Ireland and the United Kingdom join": "Dänemark, Irland und das Vereinigte Königreich treten bei",
        "Greece joins": "Griechenland tritt bei",
        "Spain and Portugal join": "Spanien und Portugal treten bei",
        "The European Union is founded": "Die Europäische Union wird gegründet",
        "Austria, Finland and Sweden join": "Österreich, Finnland und Schweden treten bei",
        "Ten countries join at once": "Zehn Länder treten auf einmal bei",
        "Bulgaria and Romania join": "Bulgarien und Rumänien treten bei",
        "Croatia joins": "Kroatien tritt bei",
        "The United Kingdom leaves": "Das Vereinigte Königreich tritt aus",
      },
    },
    props: { ...player, legend: { title: "Jahre als Mitglied", empty: "Kein Mitglied" } },
  },
}
