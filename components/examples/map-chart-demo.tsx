"use client"

import { MapChart, type MapChartProps } from "@/components/charts/map-chart"
import { type ChartConfig } from "@/components/ui/chart"

// life expectancy at birth in years, 2023: World Bank, World Development Indicators (SP.DYN.LE00.IN), CC BY 4.0
const years = `
  AFG:66.0 ALB:79.6 DZA:76.3 ASM:72.9 AND:84.0 AGO:64.6 ATG:77.6 ARG:77.4 ARM:77.5 ABW:76.4 AUS:83.1 AUT:81.8
  AZE:74.4 BHS:74.6 BHR:81.3 BGD:74.7 BRB:76.2 BLR:74.2 BEL:82.4 BLZ:73.6 BEN:60.8 BMU:82.3 BTN:73.0 BOL:68.6
  BIH:77.8 BWA:69.2 BRA:75.8 VGB:77.3 BRN:75.3 BGR:75.8 BFA:61.1 BDI:63.7 CPV:76.1 KHM:70.7 CMR:63.7 CAN:81.6
  CYM:80.4 CAF:57.4 TCD:55.1 CHL:81.2 CHN:78.0 COL:77.7 COM:66.8 COD:61.9 COG:65.8 CRI:80.8 CIV:61.9 HRV:78.5
  CUB:78.1 CUW:76.8 CYP:81.6 CZE:79.8 DNK:81.8 DJI:66.0 DMA:71.1 DOM:73.7 ECU:77.4 EGY:71.6 SLV:72.1 GNQ:63.7
  ERI:68.6 EST:78.8 SWZ:64.1 ETH:67.3 FRO:83.0 FJI:67.3 FIN:81.6 FRA:82.8 PYF:84.1 GAB:68.3 GMB:65.9 GEO:74.5
  DEU:81.0 GHA:65.5 GRC:81.7 GRL:71.0 GRD:75.2 GUM:77.2 GTM:72.6 GIN:60.7 GNB:64.1 GUY:70.2 HTI:64.9 HND:72.9
  HKG:85.2 HUN:76.6 ISL:82.5 IND:72.0 IDN:71.1 IRN:77.7 IRQ:72.3 IRL:82.8 IMN:81.0 ISR:83.2 ITA:83.4 JAM:71.5
  JPN:84.0 JOR:77.8 KAZ:74.4 KEN:63.6 KIR:66.5 PRK:73.6 KOR:83.4 KWT:83.2 KGZ:72.2 LAO:69.0 LVA:75.4 LBN:77.8
  LSO:57.4 LBR:62.2 LBY:69.3 LIE:84.6 LTU:77.3 LUX:83.3 MAC:83.2 MDG:63.6 MWI:67.4 MYS:76.7 MDV:81.0 MLI:60.4
  MLT:83.4 MHL:66.9 MRT:68.5 MUS:73.4 MEX:75.1 FSM:67.2 MDA:71.2 MCO:86.4 MNG:72.1 MNE:77.6 MAR:75.3 MOZ:63.6
  MMR:66.9 NAM:67.4 NRU:62.1 NPL:70.4 NLD:81.9 NCL:78.8 NZL:81.8 NIC:74.9 NER:61.2 NGA:54.5 MKD:75.3 MNP:78.8
  NOR:83.0 OMN:80.0 PAK:67.6 PLW:69.3 PAN:79.6 PNG:66.1 PRY:73.8 PER:77.7 PHL:69.8 POL:78.3 PRT:82.3 PRI:81.7
  QAT:82.4 ROU:76.4 RUS:73.3 RWA:67.8 WSM:71.7 SMR:85.7 STP:69.7 SAU:78.7 SEN:68.7 SRB:76.1 SYC:75.4 SLE:61.8
  SGP:83.1 SXM:76.4 SVK:78.1 SVN:81.9 SLB:70.5 SOM:58.8 ZAF:66.1 SSD:57.6 ESP:83.9 LKA:77.5 KNA:72.1 LCA:72.7
  MAF:80.2 VCT:71.2 SDN:66.3 SUR:73.6 SWE:83.3 CHE:84.2 SYR:72.1 TJK:71.8 TZA:67.0 THA:76.4 TLS:67.7 TGO:62.7
  TON:72.9 TTO:73.5 TUN:76.5 TUR:77.2 TKM:70.1 TCA:78.0 TUV:67.1 UGA:68.3 UKR:73.4 ARE:82.9 GBR:81.2 USA:78.4
  URY:78.1 UZB:72.4 VUT:71.5 VEN:72.5 VNM:74.6 VIR:80.5 PSE:65.2 YEM:69.3 ZMB:66.3 ZWE:62.8
`

export const sample = years
  .trim()
  .split(/\s+/)
  .map((pair) => {
    const [code, value] = pair.split(":")
    return { code, years: Number(value) }
  })

const config = {
  years: { label: "Life expectancy" },
} satisfies ChartConfig

type Row = (typeof sample)[number]

/** A world choropleth: countries joined by their ISO code, five classes of one colour, countries without data grey. */
export function MapChartDemo({ data = sample, ...props }: Partial<MapChartProps<Row>>) {
  return (
    <MapChart
      data={data}
      map="world"
      location="code"
      value="years"
      config={config}
      valueFormatter={(value) => `${value.toFixed(1)} years`}
      title="People live longest in East Asia, Europe and Australia"
      subtitle="Life expectancy at birth, 2023"
      source="Source: World Bank, World Development Indicators (CC BY 4.0)"
      {...props}
    />
  )
}
