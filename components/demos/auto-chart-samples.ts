import type { Locale, Localized } from "@/lib/core/data-types"

/** Sample tables for the auto chart demo. Every value is made up. */
export const autoChartSamples: { id: string; label: Localized; csv: string }[] = [
  {
    id: "visitors",
    label: { en: "Visitors per month", de: "Besucher je Monat" },
    csv: `month,visitors,returning
2026-01,4820,1610
2026-02,5130,1795
2026-03,6010,2240
2026-04,5890,2380
2026-05,6740,2905
2026-06,7215,3320`,
  },
  {
    id: "states",
    label: { en: "Sales per state (German CSV)", de: "Umsatz je Bundesland" },
    csv: `Bundesland;Umsatz;Bestellungen
Bayern;"1.284.300,50 €";9.812
Nordrhein-Westfalen;"1.172.940,00 €";9.104
Baden-Württemberg;"986.210,75 €";7.455
Niedersachsen;"612.480,20 €";4.930
Hessen;"574.115,90 €";4.402
Sachsen;"341.760,00 €";2.871`,
  },
  {
    id: "devices",
    label: { en: "Share of devices", de: "Anteil der Geräte" },
    csv: `device,share
Mobile,58 %
Desktop,34 %
Tablet,8 %`,
  },
  {
    id: "plants",
    label: { en: "Plant height and sunlight", de: "Pflanzenhöhe und Sonne" },
    csv: `plant,sun_hours,height_cm,leaves,bed
P01,3.5,21.4,14,North
P02,4.1,24.0,16,North
P03,5.0,29.8,19,South
P04,5.6,31.2,22,South
P05,6.2,35.9,25,South
P06,2.8,18.1,11,North
P07,7.0,40.3,28,South
P08,4.7,27.5,18,North
P09,6.6,37.0,26,South
P10,3.2,19.9,13,North
P11,5.3,30.4,20,South
P12,6.9,39.1,27,South`,
  },
  {
    id: "survey",
    label: { en: "Survey ratings", de: "Umfrage-Bewertungen" },
    csv: `feature,speed,design,clarity
Search,4.2,3.8,3.1
Checkout,3.6,4.1,3.4
Filters,3.9,3.5,3.9
Profile,3.1,4.4,3.6
Help,2.8,3.2,4.2`,
  },
  {
    id: "margin",
    label: { en: "Revenue and margin", de: "Umsatz und Marge" },
    csv: `quarter,revenue,margin
2025-Q1,€ 182.000,11 %
2025-Q2,€ 204.500,13 %
2025-Q3,€ 197.300,12 %
2025-Q4,€ 236.800,15 %
2026-Q1,€ 221.400,14 %`,
  },
  {
    id: "broken",
    label: { en: "A broken file", de: "Eine kaputte Datei" },
    csv: `date,temperature,station
03.01.2026,"1,5",A
04.01.2026,"2,1",A,extra
05.01.2026,"0,8"
06.01.2026,"-1,2",A
07.01.2026,"n/a",A`,
  },
]

/** How sure a detection is, in three words. */
export function confidenceLabel(confidence: number, lang: Locale) {
  const level = confidence >= 0.85 ? 0 : confidence >= 0.65 ? 1 : 2
  const words = lang === "de" ? ["sicher", "wahrscheinlich", "unsicher"] : ["certain", "likely", "uncertain"]
  return `${words[level]} (${Math.round(confidence * 100)} %)`
}
