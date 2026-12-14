/**
 * The chart examples of the docs in German, laid over the English example files on German pages (see
 * lib/example-texts.ts). By file name in components/examples/. Made-up names of people stay; the code, the data
 * editor and the copied code stay English.
 */
import type { ExampleTexts } from "@/lib/example-texts"
import { germanCardLabels, germanToolbarLabels } from "@/lib/chart-labels-german"

/** Month abbreviations as written in the samples. */
const months = { Jan: "Jan", Feb: "Feb", Mar: "Mär", Apr: "Apr", May: "Mai", Jun: "Jun", Jul: "Jul", Aug: "Aug", Sep: "Sep", Oct: "Okt", Nov: "Nov", Dec: "Dez" }
const byMonth = { values: { month: months } }
const devices = { desktop: "Desktop", mobile: "Mobil" }
/** The many examples with desktop and mobile visitors per month. */
const visitors: ExampleTexts = { labels: devices, ...byMonth }
const browsers = { other: "Andere" }
const goals = { move: "Bewegen", exercise: "Training", stand: "Stehen" }
const madeUp = "Quelle: Beispieldaten, für dieses Beispiel erfunden"
const lifeSource = "Quelle: UN WPP, HMD und andere über Our World in Data (CC BY 4.0)"
const regions = {
  Africa: "Afrika",
  Asia: "Asien",
  "Latin America": "Lateinamerika",
  Oceania: "Ozeanien",
  Europe: "Europa",
  "Northern America": "Nordamerika",
}
const roles = { Engineers: "Entwicklung", Designers: "Design", Managers: "Leitung", Support: "Support" }
const likert = { sd: "Lehne stark ab", d: "Lehne ab", n: "Neutral", a: "Stimme zu", sa: "Stimme stark zu" }
const questions = {
  "Easy to get started": "Leichter Einstieg",
  "The docs answer my questions": "Die Doku beantwortet meine Fragen",
  "Fast enough for my data": "Schnell genug für meine Daten",
  "I would recommend it": "Ich würde es empfehlen",
}
const screens = { Checkout: "Checkout", Search: "Suche", Onboarding: "Onboarding", Profile: "Profil", Home: "Start", Settings: "Einstellungen" }
const people = { height: "Größe (cm)", weight: "Gewicht (kg)", age: "Alter", red: "Team Rot", blue: "Team Blau" }
const yieldLabels = { labels: { yield: "Ertrag" } }

/** German texts of the chart examples, by file name in components/examples/. */
export const chartExamplesGerman: Record<string, ExampleTexts> = {
  "area-chart-demo": visitors,
  "area-chart-gradient": visitors,
  "area-chart-percent": visitors,
  "area-chart-stacked": visitors,
  "area-chart-step": byMonth,
  "area-chart-annotations": {
    title: "Solar wuchs am schnellsten",
    subtitle: "Strom aus erneuerbaren Quellen in TWh, erfundene Zahlen",
    labels: { hydro: "Wasserkraft", wind: "Wind", solar: "Solar" },
    props: {
      annotations: [
        { type: "range", from: "2022", to: "2023", label: "Förderung" },
        { type: "point", x: "2025", series: "solar", label: "Solar überholt Wind" },
      ],
    },
  },

  "bar-chart-demo": visitors,
  "bar-chart-stacked": visitors,
  "bar-chart-horizontal": { labels: { visitors: "Besucher" } },
  "bar-chart-errors": yieldLabels,
  "bar-chart-loading": { ...visitors, title: "Besucher nach Gerät", source: "Quelle: Beispieldaten" },
  "bar-chart-titled": {
    title: "Nach dem Start im April verdoppelten sich die Anmeldungen",
    subtitle: "Neue Konten je Monat, erstes Halbjahr",
    note: "April: neue Preisseite und Startbeitrag.",
    source: madeUp,
    description:
      "Die monatlichen Anmeldungen liegen von Januar bis März zwischen 120 und 135, springen im April auf 262 und erreichen im Juni 296.",
    labels: { signups: "Anmeldezahl" },
    ...byMonth,
  },
  "bar-chart-highlight": {
    title: "Das Ist lag in zwei Quartalen über dem Plan",
    subtitle: "Umsatz in tausend Euro, erfundene Zahlen",
    labels: { plan: "Plan", actual: "Ist", last: "Vorjahr" },
  },
  "bar-chart-annotations": {
    title: "Nur Team Süd liegt über dem Ziel",
    subtitle: "Bestellungen je Team im März, erfundene Zahlen",
    labels: { orders: "Bestellungen" },
    values: { team: { North: "Nord", East: "Ost", South: "Süd", West: "West", Central: "Mitte" } },
    props: { annotations: [{ type: "line", value: 200, label: "Ziel 200" }] },
  },

  "line-chart-demo": visitors,
  "line-chart-dots": visitors,
  "line-chart-labels": byMonth,
  "line-chart-error-band": yieldLabels,
  "line-chart-error-bars": yieldLabels,
  "line-chart-annotations": {
    title: "Nach dem Start verdoppelten sich die Anmeldungen",
    subtitle: "Neue Konten je Woche, erfundene Zahlen",
    labels: { signups: "Anmeldezahl" },
    values: { week: { W1: "KW1", W2: "KW2", W3: "KW3", W4: "KW4", W5: "KW5", W6: "KW6", W7: "KW7", W8: "KW8", W9: "KW9", W10: "KW10", W11: "KW11", W12: "KW12" } },
    props: {
      annotations: [
        { type: "point", x: "KW4", label: "Ausfall: Anmeldeformular zwei Tage weg" },
        { type: "line", axis: "index", value: "KW6", label: "Start" },
        { type: "range", from: "KW8", to: "KW10", label: "Kampagne" },
        { type: "line", value: 400, label: "Ziel 400" },
      ],
    },
  },
  "line-chart-insights": {
    title: "Mobil überholte Desktop im Mai",
    subtitle: "Besuche je Monat in Tausend, erfundene Zahlen",
    ...visitors,
  },

  "composed-chart-demo": { labels: { revenue: "Umsatz", costs: "Aufwand" } },
  "composed-chart-dual-axis": { labels: { revenue: "Umsatz", margin: "Marge" } },
  "composed-chart-area": visitors,
  "composed-chart-stacked": { labels: { ...devices, goal: "Ziel" }, ...byMonth },
  "composed-chart-annotations": {
    title: "Die wärmsten Monate sind auch die nassesten",
    subtitle: "Monatsmittel einer erfundenen Stadt",
    labels: { rain: "Regen (mm)", temperature: "Temperatur (°C)" },
    ...byMonth,
    props: {
      annotations: [
        { type: "range", from: "Jun", to: "Aug", label: "Sommer" },
        { type: "point", x: "Jul", series: "temperature", label: "Am wärmsten: 20,1 °C" },
      ],
    },
  },

  "pie-chart-demo": { labels: browsers },
  "pie-chart-donut": { labels: browsers, centerLabel: "Besucher" },
  "pie-chart-labels": { labels: browsers },
  "pie-chart-legend": { labels: browsers },
  "pie-chart-annotations": {
    title: "E-Mail bringt 8 % der Besuche",
    subtitle: "Besuche nach Kanal im Mai, erfundene Zahlen",
    labels: { search: "Suche", social: "Soziale Medien", direct: "Direkt", email: "E-Mail", other: "Andere" },
    props: { annotations: [{ type: "point", x: "email", label: "Newsletter seit Mai" }] },
  },

  "radar-chart-demo": { values: { skill: { Speed: "Tempo", Quality: "Qualität", Design: "Design", Testing: "Tests", Docs: "Doku", Support: "Support" } } },
  "radar-chart-lines": { values: { skill: { Speed: "Tempo", Quality: "Qualität", Design: "Design", Testing: "Tests", Docs: "Doku", Support: "Support" } } },
  "radar-chart-circle": { values: { skill: { Speed: "Tempo", Quality: "Qualität", Design: "Design", Testing: "Tests", Docs: "Doku", Support: "Support" } } },
  "radar-chart-annotations": {
    title: "Beim Support gewinnen wir",
    subtitle: "Bewertungen von 1 bis 10 in einer Nutzerumfrage, erfundene Zahlen",
    labels: { ours: "Unsere App", theirs: "Mitbewerber" },
    values: { skill: { Speed: "Tempo", Price: "Preis", Support: "Support", Design: "Design", Features: "Funktionen" } },
    props: { annotations: [{ type: "point", x: "Support", series: "ours", label: "Am besten bewertet" }] },
  },

  "radial-chart-demo": { labels: goals },
  "radial-chart-legend": { labels: goals },
  "radial-chart-labels": { labels: browsers },
  "radial-chart-center": { labels: { move: goals.move }, centerValue: "78 %", centerLabel: "vom Ziel" },

  "scatter-chart-demo": { labels: { height: people.height, weight: people.weight } },
  "scatter-chart-bubble": { labels: people },
  "scatter-chart-groups": { labels: people },
  "scatter-chart-errors": { labels: { dose: "Dosis (mg)", response: "Wirkung" } },
  "scatter-chart-annotations": {
    title: "Mehr Übung, bessere Noten",
    subtitle: "Prüfungspunkte über Übungsstunden, 12 erfundene Studierende",
    labels: { hours: "Übungsstunden", score: "Punkte" },
    props: {
      annotations: [
        { type: "line", value: 60, label: "Bestehensgrenze" },
        { type: "point", x: 2.5, y: 55, label: "Am Prüfungstag krank" },
      ],
    },
  },

  "pictogram-chart-demo": { labels: roles, props: { unitLabel: "10 Antworten" } },
  "pictogram-chart-icons": { labels: { car: "Autos", bike: "Fahrräder", bus: "Busse" }, props: { unitLabel: "50 Fahrzeuge" } },
  "pictogram-chart-stack": { labels: { car: "Auto", transit: "Bus und Bahn", bike: "Fahrrad", foot: "Zu Fuß" }, props: { unitLabel: "1 Pendler" } },
  "pictogram-chart-annotations": {
    title: "Der Support antwortete am wenigsten, obwohl er am meisten mit Kunden spricht",
    labels: roles,
    props: { unitLabel: "10 Antworten", annotations: [{ type: "point", x: "Support", label: "Umfrage kam spät" }] },
  },

  "slope-chart-demo": { values: { store: { Berlin: "Berlin", Hamburg: "Hamburg", Munich: "München", Cologne: "Köln", Leipzig: "Leipzig" } } },
  "slope-chart-highlight": { source: lifeSource, values: { region: regions }, props: { highlight: ["Afrika", "Asien"] } },
  "slope-chart-items": { labels: { spring: "Umfrage im Frühjahr", autumn: "Umfrage im Herbst", email: "E-Mail", chat: "Chat", phone: "Telefon" } },
  "slope-chart-annotations": {
    title: "Asien gewann mehr Lebensjahre als jede andere Region",
    source: lifeSource,
    values: { region: regions },
    props: { highlight: "Asien", annotations: [{ type: "line", value: 70, label: "70 Jahre" }] },
  },

  "dumbbell-chart-demo": { labels: { before: "Vorher", after: "Nachher" }, values: { screen: screens } },
  "dumbbell-chart-groups": {
    labels: { men: "Männer", women: "Frauen" },
    values: { country: { "Country A": "Land A", "Country B": "Land B", "Country C": "Land C", "Country D": "Land D", "Country E": "Land E", "Country F": "Land F" } },
  },
  "dumbbell-chart-range": {
    labels: { low: "Tief", high: "Hoch" },
    values: { day: { Mon: "Mo", Tue: "Di", Wed: "Mi", Thu: "Do", Fri: "Fr" } },
  },
  "dumbbell-chart-annotations": {
    title: "Das Redesign hob den Checkout am stärksten; das Profil fiel leicht",
    labels: { before: "Vorher", after: "Nachher" },
    values: { screen: screens },
    props: {
      highlight: ["Checkout", "Profil"],
      annotations: [
        { type: "range", axis: "value", from: 4, to: 5, label: "Ziel" },
        { type: "point", x: "Profil", label: "Neues Menü" },
      ],
    },
  },

  "pyramid-chart-demo": { labels: { women: "Frauen", men: "Männer" } },
  "pyramid-chart-percent": { labels: { girls: "Frauen und Mädchen", boys: "Männer und Jungen" } },
  "pyramid-chart-tenure": {
    labels: { office: "Büro", remote: "Remote" },
    values: { tenure: { "Under 1 year": "Unter 1 Jahr", "1-2 years": "1-2 Jahre", "3-5 years": "3-5 Jahre", "6-10 years": "6-10 Jahre", "Over 10 years": "Über 10 Jahre" } },
  },
  "pyramid-chart-annotations": {
    title: "Über 80 gibt es fast doppelt so viele Frauen wie Männer",
    labels: { women: "Frauen", men: "Männer" },
    props: {
      annotations: [
        { type: "range", from: "20-29", to: "60-69", label: "Erwerbsalter" },
        { type: "point", x: "80+", series: "women", label: "2.400 Frauen" },
      ],
    },
  },

  "diverging-chart-demo": { labels: likert, values: { question: questions } },
  "diverging-chart-even": {
    labels: { poor: "Schlecht", fair: "Mäßig", good: "Gut", excellent: "Sehr gut" },
    values: { topic: { Workload: "Arbeitslast", "Team spirit": "Teamgeist", Pay: "Bezahlung" } },
  },
  "diverging-chart-signed": {
    labels: { change: "Veränderung" },
    values: { channel: { Search: "Suche", Newsletter: "Newsletter", Partners: "Partner", Social: "Soziale Medien", Ads: "Anzeigen" } },
  },
  "diverging-chart-annotations": {
    title: "Nur beim Tempo zweifeln die Entwickler",
    labels: likert,
    values: { question: questions },
    props: { highlight: "Schnell genug für meine Daten", annotations: [{ type: "line", value: 50, label: "Hälfte stimmt zu" }] },
  },

  "chart-card-demo": {
    title: "Mobil überholte Desktop im April",
    subtitle: "Besucher je Monat, in Tausend",
    source: madeUp,
    ...byMonth,
    props: {
      chartConfig: { desktop: { label: "Desktop", color: "var(--chart-1)" }, mobile: { label: "Mobil", color: "var(--chart-2)" } },
      actions: ["Bericht öffnen", "Zum Dashboard hinzufügen"],
      labels: germanCardLabels,
      toolbar: { labels: germanToolbarLabels },
    },
  },
  "chart-export-demo": {
    title: "Solar überholte Wind im Jahr 2023",
    subtitle: "Erzeugter Strom, Terawattstunden je Jahr",
    source: madeUp,
    props: {
      chartConfig: { solar: { label: "Solar", color: "var(--chart-1)" }, wind: { label: "Wind", color: "var(--chart-2)" } },
      buttons: { preview: "Alle vier Formate zeigen", drawing: "Wird gezeichnet …", download: "{size} als PNG herunterladen" },
      labels: germanCardLabels,
      toolbar: { labels: germanToolbarLabels },
    },
  },
  "chart-toolbar-demo": {
    title: "Die Bestellungen wachsen jede zweite Woche",
    source: "Quelle: Beispieldaten",
    values: { week: { W1: "KW1", W2: "KW2", W3: "KW3", W4: "KW4", W5: "KW5", W6: "KW6", W7: "KW7" } },
    props: {
      chartConfig: { orders: { label: "Bestellungen", color: "var(--chart-1)" } },
      copyLink: "Link zu diesem Diagramm kopieren",
      labels: germanToolbarLabels,
    },
  },
  "line-chart-zoom": {
    title: "Die Besuche wuchsen in zwei Jahren um zwei Drittel",
    subtitle: "Besuche je Woche, 2025 bis 2026, erfundene Zahlen",
    labels: { visits: "Besuche" },
  },
  "area-chart-zoom": {
    title: "Die Module verlieren jedes Jahr ein wenig",
    subtitle: "Ertrag einer Dachanlage je Monat, 2016 bis 2025, erfundene Zahlen",
    labels: { output: "Ertrag (kWh)" },
  },
  "bar-chart-zoom": {
    title: "Sonntags bleibt es ruhig, die Bestellungen wachsen",
    subtitle: "Bestellungen je Tag, Januar bis April 2026, erfundene Zahlen",
    labels: { orders: "Bestellungen" },
    props: { indexFormatter: (day: string) => `${day.slice(8)}.${day.slice(5, 7)}.` },
  },
  "chart-card-zoom": {
    title: "Online verdoppelte seinen Anteil",
    subtitle: "Umsatz je Monat und Anteil online verkauft, 2021 bis 2025",
    source: madeUp,
    props: {
      chartConfig: { sales: { label: "Umsatz (Tsd. EUR)", color: "var(--chart-1)" }, online: { label: "Online verkauft (%)", color: "var(--chart-3)" } },
      labels: germanCardLabels,
      toolbar: { labels: germanToolbarLabels },
    },
  },
  "small-multiples-demo": {
    title: "Im Westen holt die App auf",
    subtitle: "Anmeldungen je Monat und Region, 2026, erfundene Zahlen",
    source: madeUp,
    labels: { web: "Web", app: "App" },
    values: { month: months, region: { North: "Nord", South: "Süd", East: "Ost", West: "West", Central: "Mitte", Islands: "Inseln" } },
  },
  "small-multiples-bars": {
    title: "Jedes Team bekommt montags die meisten Tickets",
    subtitle: "Tickets je Wochentag, jedes Feld auf eigener Skala",
    labels: { tickets: "Tickets" },
    values: { day: { Mon: "Mo", Tue: "Di", Wed: "Mi", Thu: "Do", Fri: "Fr" }, team: { Payments: "Zahlungen", Accounts: "Konten", Mobile: "Mobil", Partners: "Partner" } },
  },
  "map-chart-demo": {
    title: "Am längsten leben Menschen in Ostasien, Europa und Australien",
    subtitle: "Lebenserwartung bei Geburt, 2023",
    source: "Quelle: Weltbank, World Development Indicators (CC BY 4.0)",
    labels: { years: "Lebenserwartung" },
    props: { valueFormatter: (value: number) => `${value.toFixed(1).replace(".", ",")} Jahre` },
  },
  "map-chart-europe": {
    title: "Achteinhalb Jahre zwischen Spanien und Lettland",
    subtitle: "Lebenserwartung bei Geburt in der EU, 2023",
    source: "Quelle: Weltbank, World Development Indicators (CC BY 4.0)",
    labels: { years: "Lebenserwartung" },
    props: { valueFormatter: (value: number) => `${value.toFixed(1).replace(".", ",")} Jahre` },
  },
  "map-chart-germany": {
    title: "Solaranlagen sind im Süden am häufigsten",
    subtitle: "Anteil der Häuser mit Solaranlage, nach Bundesland",
    source: madeUp,
    labels: { share: "Häuser mit Solaranlage" },
  },
  "map-chart-points": {
    title: "Die meisten Bestellungen kommen aus den großen Städten",
    subtitle: "Bestellungen je Stadt, letzter Monat",
    source: madeUp,
    labels: { orders: "Bestellungen" },
  },
}
