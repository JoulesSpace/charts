import { defineChart } from "@/lib/core/define"
import {
  fillOpacity,
  indexChannel,
  indexFormatter,
  seriesChannel,
  showDots,
  showLegend,
  strokeWidth,
  valueFormatter,
} from "@/lib/core/contracts/shared"

export const radarContract = defineChart({
  name: "radar",
  component: "RadarChart",
  registry: "radar-chart",
  title: { en: "Radar chart", de: "Netzdiagramm" },
  description: { en: "Compare profiles across several measures.", de: "Profile über mehrere Merkmale vergleichen." },
  intents: ["profile", "compare"],
  useFor: [
    { en: "Profiles over four to ten measures on the same scale: skills, ratings, product features.", de: "Profile über vier bis zehn Merkmale auf derselben Skala: Fähigkeiten, Bewertungen, Produktmerkmale." },
    { en: "Comparing the shape of one to three profiles.", de: "Die Form von ein bis drei Profilen vergleichen." },
    { en: "Cycles such as hours of the day or days of the week.", de: "Zyklen wie Stunden des Tages oder Tage der Woche." },
  ],
  avoidFor: [
    { when: { en: "Precise comparisons: the eye reads lengths on a common axis better.", de: "Genaue Vergleiche: Längen auf einer gemeinsamen Achse liest das Auge besser." }, instead: "bar" },
    { when: { en: "Measures in different units: the shape depends on the scales.", de: "Merkmale in verschiedenen Einheiten: die Form hängt dann von den Skalen ab." }, hint: { en: "normalise the values first, or use parallel coordinates", de: "die Werte erst normieren, oder parallele Koordinaten" } },
    { when: { en: "Change over time.", de: "Veränderung über die Zeit." }, instead: "line" },
    { when: { en: "Fewer than three or more than about twelve axes, or more than three profiles.", de: "Weniger als drei oder mehr als etwa zwölf Achsen, oder mehr als drei Profile." }, instead: "bar" },
  ],
  channels: {
    index: indexChannel(["nominal", "ordinal"], { minCategories: 3, maxCategories: 12, label: { en: "the axes around the web", de: "die Achsen rund um das Netz" } }),
    series: seriesChannel(3, { label: { en: "the profiles, one per field", de: "die Profile, eines je Feld" } }),
  },
  settings: {
    grid: {
      type: "enum",
      values: ["polygon", "circle", "none"],
      default: "polygon",
      description: { en: "Shape of the web behind the profiles.", de: "Form des Netzes hinter den Profilen." },
    },
    filled: { type: "boolean", default: true, description: { en: "Fill the profiles.", de: "Die Profile füllen." } },
    showDots,
    strokeWidth,
    fillOpacity,
    showLegend,
    valueFormatter,
    indexFormatter,
  },
  minRows: 3,
})
