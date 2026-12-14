/**
 * The gallery: one entry per file in components/gallery/. The file holds the chart and its data (what people copy);
 * this list holds what the gallery says about it: the card title, the formats it shows, the source and the steps
 * to build it. Plain data, so server pages, the client and the tests can all read it.
 */
import type { ChartName } from "@/lib/core/define"
import type { Translated } from "@/lib/languages"
import { gallerySources, type GallerySource, type GallerySourceId } from "@/lib/gallery/sources"

/** What a chart is made to show; the "question" filter of the gallery. */
export const GALLERY_FORMATS = [
  "ladder",
  "ranking",
  "comparison",
  "share",
  "trend",
  "distribution",
  "relationship",
  "progress",
  "profile",
  "before-after",
  "makeover",
] as const
export type GalleryFormat = (typeof GALLERY_FORMATS)[number]

export const FORMAT_NAMES: Record<GalleryFormat, Translated> = {
  ladder: { en: "Smallest first", de: "Kleinstes zuerst" },
  ranking: { en: "Ranking", de: "Rangfolge" },
  comparison: { en: "Comparison", de: "Vergleich" },
  share: { en: "Parts of a whole", de: "Anteile" },
  trend: { en: "Over time", de: "Über die Zeit" },
  distribution: { en: "Distribution", de: "Verteilung" },
  relationship: { en: "Relationship", de: "Zusammenhang" },
  progress: { en: "Progress", de: "Fortschritt" },
  profile: { en: "Profile", de: "Profil" },
  "before-after": { en: "Before and after", de: "Vorher und nachher" },
  makeover: { en: "Makeover", de: "Makeover" },
}

export type GalleryMeta = {
  /** The address: /gallery/<slug>. */
  slug: string
  /** The file in components/gallery/, without ".tsx": "<chart>-chart-<slug>". */
  file: string
  chart: ChartName
  /** The card title: the question the chart answers. */
  title: Translated
  /** One or two sentences: what makes it interesting, what to look at. */
  description: Translated
  formats: GalleryFormat[]
  source: GallerySourceId
  /** The steps special to this chart; install, data, preset and export are added for every entry. */
  steps: Translated[]
  /** A chart crime and its fix: the gallery shows the "before" chart next to this one. */
  makeover?: { crime: Translated; fix: Translated }
}

const entries: Omit<GalleryMeta, "slug" | "chart">[] = [
  {
    file: "bar-chart-planet-sizes",
    title: { en: "How big are the planets?", de: "Wie groß sind die Planeten?" },
    description: {
      en: "A size ladder, smallest first: the format that keeps people watching to the end, because the biggest comes last.",
      de: "Eine Größenleiter, das Kleinste zuerst: das Format, bei dem man bis zum Ende schaut, weil das Größte zuletzt kommt.",
    },
    formats: ["ladder", "comparison"],
    source: "nasaPlanets",
    steps: [
      { en: "Sort the rows from smallest to largest; the chart keeps the order of the data.", de: "Die Zeilen vom Kleinsten zum Größten sortieren; das Diagramm behält die Reihenfolge der Daten." },
      { en: "Shorten the labels with `valueFormatter`: 142984 km reads as 143 (thousand km), and the unit goes into the subtitle.", de: "Die Beschriftungen mit `valueFormatter` kürzen: aus 142984 km wird 143 (tausend km), die Einheit steht im Untertitel." },
    ],
  },
  {
    file: "bar-chart-weight-on-planets",
    title: { en: "What would you weigh on Jupiter?", de: "Was würdest du auf dem Jupiter wiegen?" },
    description: {
      en: "One person, eight bathroom scales. A personal question turns a table of gravity values into something people share.",
      de: "Eine Person, acht Badezimmerwaagen. Eine persönliche Frage macht aus einer Tabelle mit Schwerkraftwerten etwas, das man teilt.",
    },
    formats: ["ranking", "comparison"],
    source: "nasaPlanets",
    steps: [
      { en: "Compute each value as 70 × gravity ÷ 9.8 and round to one decimal.", de: "Jeden Wert als 70 × Schwerkraft ÷ 9,8 berechnen und auf eine Nachkommastelle runden." },
      { en: "Lay the bars down with `orientation=\"horizontal\"`, so the planet names stay readable on a phone.", de: "Die Balken mit `orientation=\"horizontal\"` hinlegen, damit die Planetennamen auf dem Handy lesbar bleiben." },
      { en: "`tone=\"playful\"` rounds the bars for a fun topic; the numbers stay exact.", de: "`tone=\"playful\"` rundet die Balken für ein lockeres Thema; die Zahlen bleiben genau." },
    ],
  },
  {
    file: "bar-chart-planet-temperatures",
    title: { en: "Which planet is the hottest?", de: "Welcher Planet ist am heißesten?" },
    description: {
      en: "Not the closest one. Bars above and below zero, in the planets' own order, make the surprise visible at once.",
      de: "Nicht der nächste. Balken über und unter null, in der Reihenfolge der Planeten, zeigen die Überraschung sofort.",
    },
    formats: ["comparison"],
    source: "nasaPlanets",
    steps: [
      { en: "Keep the planets in their order from the Sun: the surprise is that the order breaks.", de: "Die Planeten in ihrer Reihenfolge ab der Sonne lassen: die Überraschung ist, dass die Ordnung bricht." },
      { en: "Negative values need no setting: bars grow down from the zero line.", de: "Negative Werte brauchen keine Einstellung: die Balken wachsen von der Nulllinie nach unten." },
      { en: "Put the reason in `note`, so a screenshot still explains it.", de: "Die Erklärung in `note` schreiben, damit sie auch auf einem Screenshot steht." },
    ],
  },
  {
    file: "scatter-chart-orbits",
    title: { en: "How long is a year on Neptune?", de: "Wie lang ist ein Jahr auf dem Neptun?" },
    description: {
      en: "Distance against orbital time: the curve is Kepler's third law, drawn from eight real points.",
      de: "Abstand gegen Umlaufzeit: die Kurve ist Keplers drittes Gesetz, gezeichnet aus acht echten Punkten.",
    },
    formats: ["relationship"],
    source: "nasaPlanets",
    steps: [
      { en: "Turn the orbital period from days into years (÷ 365.25).", de: "Die Umlaufzeit von Tagen in Jahre umrechnen (÷ 365,25)." },
      { en: "Name the two number columns as `x` and `y`; labels with units go in `config`.", de: "Die beiden Zahlenspalten als `x` und `y` angeben; Beschriftungen mit Einheit kommen in `config`." },
    ],
  },
  {
    file: "bar-chart-planet-moons",
    title: { en: "Which planet has the most moons?", de: "Welcher Planet hat die meisten Monde?" },
    description: {
      en: "A ranking with a punchline: Saturn alone has more than all the others together. Direct labels instead of an axis.",
      de: "Eine Rangfolge mit Pointe: Saturn allein hat mehr als alle anderen zusammen. Werte direkt an den Balken statt einer Achse.",
    },
    formats: ["ranking"],
    source: "nasaPlanets",
    steps: [
      { en: "Sort from most to fewest; lying bars read top down like a list.", de: "Von den meisten zu den wenigsten sortieren; liegende Balken liest man wie eine Liste von oben nach unten." },
      { en: "`showLabels` writes each count at its bar, so no value axis is needed.", de: "`showLabels` schreibt jede Zahl an ihren Balken, eine Werteachse braucht es dann nicht." },
      { en: "Date the counts in the subtitle: moons are still being found.", de: "Den Stand im Untertitel datieren: es werden noch Monde gefunden." },
    ],
  },
  {
    file: "radar-chart-earth-twins",
    title: { en: "Is Venus Earth's twin?", de: "Ist die Venus der Zwilling der Erde?" },
    description: {
      en: "Five measures as a percentage of Earth: Venus almost covers Earth's shape, Mars stays small.",
      de: "Fünf Größen in Prozent der Erde: die Venus deckt die Form der Erde fast ab, der Mars bleibt klein.",
    },
    formats: ["profile", "comparison"],
    source: "nasaPlanets",
    steps: [
      { en: "Divide every value by Earth's, so different units share one scale (Earth = 100).", de: "Jeden Wert durch den der Erde teilen, damit verschiedene Einheiten eine Skala teilen (Erde = 100)." },
      { en: "One row per measure, one column per planet: each column becomes one shape.", de: "Eine Zeile je Größe, eine Spalte je Planet: jede Spalte wird eine Form." },
    ],
  },
  {
    file: "bar-chart-skyscrapers",
    title: { en: "How tall are the tallest towers?", de: "Wie hoch sind die höchsten Türme?" },
    description: {
      en: "Eight famous skyscrapers lined up from the smallest to the Burj Khalifa: a ladder people know from viral videos.",
      de: "Acht berühmte Wolkenkratzer, aufgereiht vom kleinsten bis zum Burj Khalifa: eine Leiter, die man aus viralen Videos kennt.",
    },
    formats: ["ladder", "comparison"],
    source: "wikipediaBuildings",
    steps: [
      { en: "Order the rows by height, smallest first, so the eye climbs with the bars.", de: "Die Zeilen nach Höhe ordnen, das Kleinste zuerst, damit das Auge mit den Balken steigt." },
      { en: "Long names are shortened on the axis and stay complete in the tooltip.", de: "Lange Namen werden an der Achse gekürzt und bleiben im Tooltip vollständig." },
    ],
  },
  {
    file: "bar-chart-seven-summits",
    title: { en: "How high is each continent's highest mountain?", de: "Wie hoch ist der höchste Berg jedes Kontinents?" },
    description: {
      en: "The seven summits as a ranking with exact metres at the bars; Everest's lead is the story.",
      de: "Die Seven Summits als Rangfolge mit genauen Metern an den Balken; der Vorsprung des Everest ist die Geschichte.",
    },
    formats: ["ranking"],
    source: "wikipediaSummits",
    steps: [
      { en: "Put the continent into the label (\"Everest (Asia)\"), so one column carries both.", de: "Den Kontinent in die Beschriftung schreiben (\"Everest (Asia)\"), damit eine Spalte beides trägt." },
      { en: "The editorial preset greys the context and writes a takeaway title.", de: "Das Preset editorial graut den Kontext aus und setzt eine Titelzeile mit der Aussage." },
    ],
  },
  {
    file: "bar-chart-billion-milestones",
    title: { en: "How fast did each billion people come?", de: "Wie schnell kam jede Milliarde Menschen?" },
    description: {
      en: "The years it took to add each billion: one long bar, then ever shorter ones. A time story told without a time axis.",
      de: "Die Jahre bis zur jeweils nächsten Milliarde: ein langer Balken, dann immer kürzere. Eine Zeitgeschichte ohne Zeitachse.",
    },
    formats: ["comparison", "trend"],
    source: "unMilestones",
    steps: [
      { en: "Compute the gap between milestone years (1927 - 1804 = 123) and put the year in the label.", de: "Den Abstand zwischen den Jahren berechnen (1927 - 1804 = 123) und das Jahr in die Beschriftung schreiben." },
      { en: "With seven bars, `showLabels` is enough: no axis, no grid.", de: "Bei sieben Balken reicht `showLabels`: keine Achse, kein Raster." },
    ],
  },
  {
    file: "line-chart-co2-mauna-loa",
    title: { en: "How much CO₂ is in the air?", de: "Wie viel CO₂ ist in der Luft?" },
    description: {
      en: "The longest direct record of CO₂, every five years since 1960, in the research preset: thin line, exact numbers, markers for print.",
      de: "Die längste direkte CO₂-Messreihe, alle fünf Jahre seit 1960, im Preset research: dünne Linie, genaue Zahlen, Marker für den Druck.",
    },
    formats: ["trend"],
    source: "noaaCo2",
    steps: [
      { en: "Write the years as text (\"1960\"): detection reads them as points in time.", de: "Die Jahre als Text schreiben (\"1960\"): die Erkennung liest sie als Zeitpunkte." },
      { en: "Keep the value axis (`showValueAxis`): readers of a research figure want the scale.", de: "Die Werteachse behalten (`showValueAxis`): wer eine Forschungsgrafik liest, will die Skala." },
    ],
  },
  {
    file: "bar-chart-warming-by-decade",
    title: { en: "How much warmer did the world get?", de: "Wie viel wärmer wurde die Welt?" },
    description: {
      en: "Fifteen decades against the 1951-1980 average: below the line for a century, then six steps up.",
      de: "Fünfzehn Jahrzehnte gegen den Mittelwert von 1951 bis 1980: ein Jahrhundert unter der Linie, dann sechs Stufen nach oben.",
    },
    formats: ["trend", "comparison"],
    source: "nasaGistemp",
    steps: [
      { en: "Average the yearly values per decade; mark an incomplete last decade in `note`.", de: "Die Jahreswerte je Jahrzehnt mitteln; ein unvollständiges letztes Jahrzehnt in `note` kennzeichnen." },
      { en: "Write the sign into the formatter (+0.25 °C), so differences read as differences.", de: "Das Vorzeichen in den Formatter schreiben (+0,25 °C), damit Abweichungen als Abweichungen lesbar sind." },
    ],
  },
  {
    file: "line-chart-life-expectancy",
    title: { en: "Where did life expectancy rise the most?", de: "Wo stieg die Lebenserwartung am stärksten?" },
    description: {
      en: "Six regions, one story: Asia in colour, the rest in grey. The makeover of a spaghetti chart.",
      de: "Sechs Regionen, eine Geschichte: Asien in Farbe, der Rest grau. Das Makeover eines Spaghetti-Diagramms.",
    },
    formats: ["trend", "makeover"],
    source: "owidLifeExpectancy",
    steps: [
      { en: "Take years with equal steps (1953, 1963 ... 2023): the axis spaces the rows evenly, so uneven gaps would bend the lines.", de: "Jahre mit gleichen Abständen nehmen (1953, 1963 ... 2023): die Achse setzt die Zeilen gleichmäßig, ungleiche Lücken würden die Linien verbiegen." },
      { en: "Put the series you want to talk about first in `config`.", de: "Die Reihe, um die es geht, in `config` an die erste Stelle setzen." },
      { en: "`preset=\"editorial\"` keeps the first series in colour and greys the others.", de: "`preset=\"editorial\"` lässt die erste Reihe farbig und graut die anderen aus." },
      { en: "Say in the subtitle which line is which colour.", de: "Im Untertitel sagen, welche Linie welche Farbe hat." },
    ],
    makeover: {
      crime: {
        en: "Six colours and a legend to decode: the eye jumps between legend and lines, and no story stands out.",
        de: "Sechs Farben und eine Legende zum Entschlüsseln: das Auge springt zwischen Legende und Linien, keine Geschichte sticht heraus.",
      },
      fix: {
        en: "One line in colour, the others as grey context, and a title that says what to see.",
        de: "Eine Linie in Farbe, die anderen als grauer Kontext, und ein Titel, der sagt, was zu sehen ist.",
      },
    },
  },
  {
    file: "bar-chart-life-expectancy-then-now",
    title: { en: "How much longer do people live than in 1950?", de: "Wie viel länger leben Menschen als 1950?" },
    description: {
      en: "Before and after as pairs of bars: 1950 next to 2023 for every region and the world.",
      de: "Vorher und nachher als Balkenpaare: 1950 neben 2023 für jede Region und die Welt.",
    },
    formats: ["before-after", "comparison"],
    source: "owidLifeExpectancy",
    steps: [
      { en: "One column per year (`y1950`, `y2023`), labelled in `config`.", de: "Eine Spalte je Jahr (`y1950`, `y2023`), beschriftet in `config`." },
      { en: "Give \"before\" the quieter colour and \"after\" the strong one.", de: "\"Vorher\" bekommt die ruhigere Farbe, \"nachher\" die kräftige." },
    ],
  },
  {
    file: "scatter-chart-wealth-and-health",
    title: { en: "Do richer countries live longer?", de: "Leben reichere Länder länger?" },
    description: {
      en: "The classic bubble chart: income against life expectancy for the 30 most populous countries, bubbles sized by population.",
      de: "Das klassische Blasendiagramm: Einkommen gegen Lebenserwartung für die 30 bevölkerungsreichsten Länder, Blasen nach Einwohnern.",
    },
    formats: ["relationship", "distribution"],
    source: "owidWealthHealth",
    steps: [
      { en: "`size` takes the population, `group` the region: each region gets a colour and a legend entry.", de: "`size` nimmt die Einwohnerzahl, `group` die Region: jede Region bekommt eine Farbe und einen Legendeneintrag." },
      { en: "Shorten the money axis with `xFormatter` ($20k).", de: "Die Geldachse mit `xFormatter` kürzen ($20k)." },
    ],
  },
  {
    file: "line-chart-solar-prices",
    title: { en: "How cheap did solar power get?", de: "Wie billig wurde Solarstrom?" },
    description: {
      en: "From almost $100 to 12 cents per watt: a drop so steep that the last decades hug the floor of the chart.",
      de: "Von fast 100 $ auf 12 Cent pro Watt: ein Absturz so steil, dass die letzten Jahrzehnte am Boden des Diagramms liegen.",
    },
    formats: ["trend"],
    source: "owidSolarPrices",
    steps: [
      { en: "Use prices adjusted for inflation, and say which year's dollars in the subtitle.", de: "Inflationsbereinigte Preise nehmen und im Untertitel sagen, Dollar welchen Jahres." },
      { en: "`showDots` marks the measured years, so readers see the data is every five years.", de: "`showDots` markiert die gemessenen Jahre, so sieht man, dass die Daten im Fünfjahrestakt kommen." },
    ],
  },
  {
    file: "area-chart-germany-power-mix",
    title: { en: "Where does Germany's electricity come from?", de: "Woher kommt Deutschlands Strom?" },
    description: {
      en: "26 years of the power mix as stacked shares: nuclear ends, coal shrinks, wind and solar fill the space.",
      de: "26 Jahre Strommix als gestapelte Anteile: die Kernkraft endet, die Kohle schrumpft, Wind und Sonne füllen den Platz.",
    },
    formats: ["share", "trend"],
    source: "owidElectricity",
    steps: [
      { en: "One column per source; merge small ones into \"other\" to stay at six series or fewer.", de: "Eine Spalte je Quelle; kleine zu \"other\" zusammenfassen, um bei höchstens sechs Reihen zu bleiben." },
      { en: "`stack=\"percent\"` stacks the shares to 100%.", de: "`stack=\"percent\"` stapelt die Anteile auf 100 %." },
    ],
  },
  {
    file: "pie-chart-germany-power-2025",
    title: { en: "What powered Germany in 2025?", de: "Womit lief Deutschland 2025?" },
    description: {
      en: "A donut that passes the pie test: six slices that add up to 100%, the biggest first.",
      de: "Ein Donut, der den Kreistest besteht: sechs Stücke, die 100 % ergeben, das größte zuerst.",
    },
    formats: ["share"],
    source: "owidElectricity",
    steps: [
      { en: "Merge the smallest sources into one slice: at most six slices read well.", de: "Die kleinsten Quellen zu einem Stück zusammenfassen: höchstens sechs Stücke sind gut lesbar." },
      { en: "`donut` with `centerLabel` puts the year in the hole.", de: "`donut` mit `centerLabel` schreibt das Jahr in die Mitte." },
    ],
  },
  {
    file: "bar-chart-coal-then-now",
    title: { en: "Who moved away from coal power?", de: "Wer ist von Kohlestrom weggekommen?" },
    description: {
      en: "2000 against 2025 for four countries and the world: Poland and Germany fell far, the world average barely.",
      de: "2000 gegen 2025 für vier Länder und die Welt: Polen und Deutschland fielen weit, der Weltdurchschnitt kaum.",
    },
    formats: ["before-after", "comparison"],
    source: "owidElectricity",
    steps: [
      { en: "Add the world as a row: a benchmark makes every country's change easier to judge.", de: "Die Welt als Zeile dazunehmen: ein Vergleichswert macht jede Veränderung leichter einzuordnen." },
      { en: "The business preset writes the values on the bars and the legend on top.", de: "Das Preset business schreibt die Werte an die Balken und die Legende nach oben." },
    ],
  },
  {
    file: "composed-chart-world-population",
    title: { en: "Is the world population still growing fast?", de: "Wächst die Weltbevölkerung noch schnell?" },
    description: {
      en: "Bars for the people, a line for the growth rate on its own axis: two units, one picture, both honest.",
      de: "Balken für die Menschen, eine Linie für die Wachstumsrate auf eigener Achse: zwei Einheiten, ein Bild, beide ehrlich.",
    },
    formats: ["trend", "comparison"],
    source: "owidPopulation",
    steps: [
      { en: "Give each series a type in `series`: the count as `bar`, the rate as `line`.", de: "Jeder Reihe in `series` einen Typ geben: die Anzahl als `bar`, die Rate als `line`." },
      { en: "`axis: \"right\"` gives the rate its own scale, with `rightValueFormatter` for the %.", de: "`axis: \"right\"` gibt der Rate ihre eigene Skala, mit `rightValueFormatter` für das %." },
    ],
  },
  {
    file: "pie-chart-fresh-water",
    title: { en: "Where is Earth's fresh water?", de: "Wo ist das Süßwasser der Erde?" },
    description: {
      en: "Three slices, one surprise: over two thirds is locked in ice, and lakes and rivers are a sliver.",
      de: "Drei Stücke, eine Überraschung: über zwei Drittel stecken im Eis, Seen und Flüsse sind ein schmaler Streifen.",
    },
    formats: ["share"],
    source: "usgsWater",
    steps: [
      { en: "Values that add up to 100 tell the detection this is a share.", de: "Werte, die 100 ergeben, sagen der Erkennung, dass es um Anteile geht." },
      { en: "The slice names are the keys of `config`; their labels can be long.", de: "Die Namen der Stücke sind die Schlüssel von `config`; ihre Beschriftungen dürfen lang sein." },
    ],
  },
  {
    file: "radial-chart-fresh-water-share",
    title: { en: "How much of Earth's water is fresh?", de: "Wie viel Wasser der Erde ist Süßwasser?" },
    description: {
      en: "One ring, filled to 2.5%: a single number that needs no axis, made for a slide or a post.",
      de: "Ein Ring, zu 2,5 % gefüllt: eine einzelne Zahl ohne Achse, gemacht für eine Folie oder einen Post.",
    },
    formats: ["share", "progress"],
    source: "usgsWater",
    steps: [
      { en: "`max={100}` makes the full ring 100%.", de: "`max={100}` macht den vollen Ring zu 100 %." },
      { en: "`centerValue` and `centerLabel` put the number and its meaning in the middle.", de: "`centerValue` und `centerLabel` setzen die Zahl und ihre Bedeutung in die Mitte." },
    ],
  },
  {
    file: "radial-chart-eu-renewables-target",
    title: { en: "How close is the EU to its renewables goal?", de: "Wie nah ist die EU an ihrem Ziel für Erneuerbare?" },
    description: {
      en: "Progress rings against one target: a full ring is 42.5%, the EU goal for 2030.",
      de: "Fortschrittsringe gegen ein Ziel: ein voller Ring sind 42,5 %, das EU-Ziel für 2030.",
    },
    formats: ["progress", "comparison"],
    source: "eurostatRenewables",
    steps: [
      { en: "Set `max` to the target (42.5), so a full ring means \"goal reached\".", de: "`max` auf das Ziel setzen (42,5), damit ein voller Ring \"Ziel erreicht\" bedeutet." },
      { en: "Keep it to five rings; more get too thin to compare.", de: "Bei fünf Ringen bleiben; mehr werden zu dünn zum Vergleichen." },
    ],
  },
  {
    file: "bar-chart-eu-renewables",
    title: { en: "Which EU countries run most on renewables?", de: "Welche EU-Länder nutzen am meisten Erneuerbare?" },
    description: {
      en: "All 27 members and the EU average in one ranking, tall enough for every name.",
      de: "Alle 27 Mitglieder und der EU-Durchschnitt in einer Rangfolge, hoch genug für jeden Namen.",
    },
    formats: ["ranking"],
    source: "eurostatRenewables",
    steps: [
      { en: "Sort the rows by value and keep the EU average as a row among them.", de: "Die Zeilen nach Wert sortieren und den EU-Durchschnitt als Zeile dazwischen lassen." },
      { en: "Give the chart a tall shape (`className=\"aspect-[3/4]\"`) for 28 bars.", de: "Dem Diagramm eine hohe Form geben (`className=\"aspect-[3/4]\"`) für 28 Balken." },
    ],
  },
  {
    file: "bar-chart-planet-mass",
    title: { en: "Which planet holds most of the mass?", de: "Welcher Planet hat die meiste Masse?" },
    description: {
      en: "A pie with eight slices, six of them invisible, rebuilt as a ranking with labels.",
      de: "Ein Kreis mit acht Stücken, sechs davon unsichtbar, neu gebaut als Rangfolge mit Werten.",
    },
    formats: ["share", "ranking", "makeover"],
    source: "nasaPlanets",
    steps: [
      { en: "Turn the masses into shares of the total, so the labels read as %.", de: "Die Massen in Anteile an der Summe umrechnen, damit die Werte als % lesbar sind." },
      { en: "Lying bars with `showLabels` show even 0.01% next to 71%.", de: "Liegende Balken mit `showLabels` zeigen auch 0,01 % neben 71 %." },
    ],
    makeover: {
      crime: {
        en: "Eight slices, six of them too thin to see or label: the pie hides the ranking you want to read.",
        de: "Acht Stücke, sechs davon zu schmal zum Sehen oder Beschriften: der Kreis versteckt die Rangfolge, die man lesen will.",
      },
      fix: {
        en: "Sorted bars with the value at each bar: every planet stays visible and comparable.",
        de: "Sortierte Balken mit dem Wert an jedem Balken: jeder Planet bleibt sichtbar und vergleichbar.",
      },
    },
  },
  {
    file: "scatter-chart-co2-and-temperature",
    title: { en: "Do CO₂ and temperature rise together?", de: "Steigen CO₂ und Temperatur gemeinsam?" },
    description: {
      en: "The dual-axis chart, replaced by a scatter: one measure against the other on honest scales.",
      de: "Das Diagramm mit zwei Achsen, ersetzt durch ein Streudiagramm: eine Größe gegen die andere auf ehrlichen Skalen.",
    },
    formats: ["relationship", "makeover"],
    source: "noaaAndNasa",
    steps: [
      { en: "Match both series by year in one row: `co2` and `temperature`.", de: "Beide Reihen je Jahr in eine Zeile bringen: `co2` und `temperature`." },
      { en: "Plot one against the other (`x`, `y`) instead of both against time.", de: "Eine gegen die andere zeichnen (`x`, `y`) statt beide gegen die Zeit." },
    ],
    makeover: {
      crime: {
        en: "Two value axes with freely chosen ranges: stretch either one and the series can be made to match, or not.",
        de: "Zwei Werteachsen mit frei gewählten Bereichen: dehnt man eine, passen die Reihen zusammen, oder eben nicht.",
      },
      fix: {
        en: "A scatter puts one against the other, so the relationship is in the data, not in the axis ranges.",
        de: "Ein Streudiagramm setzt eine gegen die andere, so steckt der Zusammenhang in den Daten, nicht in den Achsenbereichen.",
      },
    },
  },
  {
    file: "bar-chart-life-expectancy-regions",
    title: { en: "Where do people live longest?", de: "Wo leben Menschen am längsten?" },
    description: {
      en: "A line drawn across regions, turned into a sorted ranking.",
      de: "Eine Linie quer über Regionen, umgebaut zu einer sortierten Rangfolge.",
    },
    formats: ["ranking", "makeover"],
    source: "owidLifeExpectancy",
    steps: [
      { en: "Categories without an order want bars, not a line.", de: "Kategorien ohne Reihenfolge wollen Balken, keine Linie." },
      { en: "Sort by value, so the ranking reads top down.", de: "Nach Wert sortieren, damit sich die Rangfolge von oben nach unten liest." },
    ],
    makeover: {
      crime: {
        en: "A line between regions suggests a trend from one to the next that does not exist, and unsorted, the ranking is hidden.",
        de: "Eine Linie zwischen Regionen deutet einen Verlauf von einer zur nächsten an, den es nicht gibt, und unsortiert bleibt die Rangfolge versteckt.",
      },
      fix: {
        en: "Sorted bars: each region on its own, the order is the message.",
        de: "Sortierte Balken: jede Region für sich, die Reihenfolge ist die Botschaft.",
      },
    },
  },
  {
    file: "area-chart-world-solar-wind",
    title: { en: "How much of the world's power is solar and wind?", de: "Wie viel Strom der Welt kommt aus Sonne und Wind?" },
    description: {
      en: "Two stacked areas with a gradient, rising from almost nothing in 2000 to 17% in 2025.",
      de: "Zwei gestapelte Flächen mit Verlauf, von fast nichts im Jahr 2000 auf 17 % im Jahr 2025.",
    },
    formats: ["trend", "share"],
    source: "owidElectricity",
    steps: [
      { en: "`stack=\"stacked\"` puts solar on top of wind, so the top edge is the total.", de: "`stack=\"stacked\"` legt Sonne auf Wind, so ist die Oberkante die Summe." },
      { en: "`gradient` fades the areas to the baseline; it fits the marketing preset.", de: "`gradient` lässt die Flächen zur Grundlinie auslaufen; das passt zum Preset marketing." },
    ],
  },
  {
    file: "pie-chart-population-by-region",
    title: { en: "Where do the world's people live?", de: "Wo leben die Menschen der Welt?" },
    description: {
      en: "Six regions, one highlight: Asia in colour, the rest grey, so the takeaway reads in a second.",
      de: "Sechs Regionen, ein Akzent: Asien in Farbe, der Rest grau, damit die Aussage in einer Sekunde ankommt.",
    },
    formats: ["share"],
    source: "owidPopulation",
    steps: [
      { en: "Put the slice you talk about first; the editorial preset keeps only it in colour.", de: "Das Stück, um das es geht, zuerst setzen; das Preset editorial lässt nur dieses farbig." },
      { en: "Give the unit in the formatter (\"4,778 million\").", de: "Die Einheit im Formatter angeben (\"4,778 million\")." },
    ],
  },
  {
    file: "bar-chart-life-expectancy-spread",
    title: { en: "How is life expectancy spread across countries?", de: "Wie verteilt sich die Lebenserwartung über die Länder?" },
    description: {
      en: "A histogram from a bar chart: 160 countries counted in five-year bands.",
      de: "Ein Histogramm aus einem Balkendiagramm: 160 Länder, gezählt in Fünfjahresstufen.",
    },
    formats: ["distribution"],
    source: "owidLifeExpectancy",
    steps: [
      { en: "Count the countries per five-year band and use the bands as the index.", de: "Die Länder je Fünfjahresstufe zählen und die Stufen als Index nehmen." },
      { en: "`radius={0}` and touching bars read as one distribution, not as separate things.", de: "`radius={0}` und eng stehende Balken lesen sich als eine Verteilung, nicht als einzelne Dinge." },
    ],
  },
  {
    file: "bar-chart-day-and-year",
    title: { en: "Can a day be longer than a year?", de: "Kann ein Tag länger sein als ein Jahr?" },
    description: {
      en: "On Mercury it is: one sunrise to the next takes two of its years. Grouped bars make the odd pair visible.",
      de: "Auf dem Merkur schon: von einem Sonnenaufgang zum nächsten vergehen zwei seiner Jahre. Gruppierte Balken zeigen das seltsame Paar.",
    },
    formats: ["comparison"],
    source: "nasaPlanets",
    steps: [
      { en: "Two columns, `day` and `year`, in the same unit (Earth days), so they share one axis.", de: "Zwei Spalten, `day` und `year`, in derselben Einheit (Erdtage), damit sie eine Achse teilen." },
      { en: "Values too small to see (Earth's 1 day) stay honest; explain them in `note` if needed.", de: "Zu kleine Werte (der Erdtag mit 1) bleiben ehrlich; bei Bedarf in `note` erklären." },
    ],
  },
  {
    file: "pictogram-chart-people-by-region",
    title: { en: "Where do the world's 8 billion people live?", de: "Wo leben die 8 Milliarden Menschen der Welt?" },
    description: {
      en: "One figure for every 100 million people: Asia fills almost five rows of ten, Oceania not even half a figure. Counts you can see as people.",
      de: "Eine Figur je 100 Millionen Menschen: Asien füllt fast fünf Zehnerreihen, Ozeanien nicht einmal eine halbe Figur. Anzahlen, die man als Menschen sieht.",
    },
    formats: ["comparison", "share"],
    source: "owidPopulation",
    steps: [
      { en: "Give the counts in millions and set `unit={100}`: one icon is 100 million, the last icon of a row is cut to the rest.", de: "Die Anzahlen in Millionen angeben und `unit={100}` setzen: ein Symbol sind 100 Millionen, das letzte Symbol einer Reihe wird auf den Rest gekürzt." },
      { en: "Say what one figure means in `unitLabel` and in the subtitle, so a screenshot still explains it.", de: "Was eine Figur bedeutet, in `unitLabel` und im Untertitel sagen, damit es auch ein Screenshot erklärt." },
    ],
  },
  {
    file: "slope-chart-coal-power",
    title: { en: "Who quit coal power since 2000?", de: "Wer ist seit 2000 aus dem Kohlestrom ausgestiegen?" },
    description: {
      en: "Two years, one line per country: the steep ones are the story, so they keep their colour and the rest turns grey.",
      de: "Zwei Jahre, eine Linie je Land: die steilen sind die Geschichte, sie behalten ihre Farbe, der Rest wird grau.",
    },
    formats: ["before-after", "comparison"],
    source: "owidElectricity",
    steps: [
      { en: "One row per country with a column per year; the first two keys of `config` are the start and the end.", de: "Eine Zeile je Land mit einer Spalte je Jahr; die ersten zwei Schlüssel der `config` sind Anfang und Ende." },
      { en: "`highlight={[\"Poland\", \"Germany\"]}` keeps the two countries the title talks about in colour.", de: "`highlight={[\"Poland\", \"Germany\"]}` lässt die zwei Länder farbig, von denen der Titel spricht." },
    ],
  },
  {
    file: "dumbbell-chart-life-expectancy-gains",
    title: { en: "Which region gained the most years of life?", de: "Welche Region hat die meisten Lebensjahre gewonnen?" },
    description: {
      en: "An arrow from 1950 to 2023 per region, sorted by the gain: the regions that started lowest moved furthest.",
      de: "Ein Pfeil von 1950 bis 2023 je Region, nach dem Zugewinn sortiert: die Regionen mit dem niedrigsten Start sind am weitesten gekommen.",
    },
    formats: ["before-after", "ranking"],
    source: "owidLifeExpectancy",
    steps: [
      { en: "`sort=\"gap\"` orders the rows by the distance between the two values, largest first.", de: "`sort=\"gap\"` ordnet die Zeilen nach dem Abstand der zwei Werte, größter zuerst." },
      { en: "`arrow` points from the first to the second value, so the direction of the change is clear without a legend.", de: "`arrow` zeigt vom ersten zum zweiten Wert, so ist die Richtung der Veränderung auch ohne Legende klar." },
    ],
  },
  {
    file: "pyramid-chart-eu-population",
    title: { en: "Is the EU still a population pyramid?", de: "Ist die EU noch eine Bevölkerungspyramide?" },
    description: {
      en: "No: the widest bands are people in their fifties, and over 85 there are twice as many women as men.",
      de: "Nein: die breitesten Stufen sind Menschen in ihren Fünfzigern, und über 85 gibt es doppelt so viele Frauen wie Männer.",
    },
    formats: ["distribution", "comparison"],
    source: "eurostatPopulation",
    steps: [
      { en: "One row per five-year band, youngest first; the chart puts the first row at the base.", de: "Eine Zeile je Fünfjahresstufe, die Jüngsten zuerst; das Diagramm setzt die erste Zeile an die Basis." },
      { en: "The two groups go into `series`: women grow left, men right, on one shared scale.", de: "Die zwei Gruppen kommen in `series`: Frauen wachsen nach links, Männer nach rechts, auf einer gemeinsamen Skala." },
      { en: "A taller box (`aspect-[4/5]` on a phone) gives 18 bands room to breathe.", de: "Ein höherer Kasten (`aspect-[4/5]` auf dem Handy) gibt 18 Stufen Luft." },
    ],
  },
  {
    file: "diverging-chart-eu-renewables-gap",
    title: { en: "Which EU countries are ahead on renewables?", de: "Welche EU-Länder liegen bei erneuerbaren Energien vorn?" },
    description: {
      en: "The same Eurostat shares, measured from the EU average: the centre line makes ahead and behind visible at once.",
      de: "Dieselben Anteile von Eurostat, gemessen am EU-Durchschnitt: die Mittellinie zeigt vorn und hinten auf einen Blick.",
    },
    formats: ["comparison", "ranking"],
    source: "eurostatRenewables",
    steps: [
      { en: "Subtract the EU share (26.7 %) from every country's share and keep one signed value per country.", de: "Den EU-Anteil (26,7 %) vom Anteil jedes Landes abziehen und einen Wert mit Vorzeichen je Land behalten." },
      { en: "With one value field the chart colours by sign; `negativeColor` sets the colour below the line.", de: "Mit einem Wertefeld färbt das Diagramm nach Vorzeichen; `negativeColor` setzt die Farbe unter der Linie." },
      { en: "Say how the value was calculated in `note`.", de: "In `note` sagen, wie der Wert berechnet wurde." },
    ],
  },
]

/** Every gallery entry, in the order of the gallery page. */
export const gallery: GalleryMeta[] = entries.map((entry) => ({
  ...entry,
  chart: entry.file.slice(0, entry.file.indexOf("-chart-")) as ChartName,
  slug: entry.file.slice(entry.file.indexOf("-chart-") + "-chart-".length),
}))

export const galleryEntry = (slug: string) => gallery.find((entry) => entry.slug === slug)

export const sourceOf = (entry: GalleryMeta): GallerySource => gallerySources[entry.source]
