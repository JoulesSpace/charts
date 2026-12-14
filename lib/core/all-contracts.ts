/** All chart contracts, for docs, auto-select and the JSON export. A chart component imports only its own file. */
import { areaContract } from "@/lib/core/contracts/area"
import { barContract } from "@/lib/core/contracts/bar"
import { composedContract } from "@/lib/core/contracts/composed"
import { lineContract } from "@/lib/core/contracts/line"
import { pieContract } from "@/lib/core/contracts/pie"
import { radarContract } from "@/lib/core/contracts/radar"
import { radialContract } from "@/lib/core/contracts/radial"
import { scatterContract } from "@/lib/core/contracts/scatter"
import type { ChartContract, ChartName } from "@/lib/core/define"

export { areaContract, barContract, composedContract, lineContract, pieContract, radarContract, radialContract, scatterContract }

export const CHART_CONTRACTS: Record<ChartName, ChartContract> = {
  area: areaContract,
  bar: barContract,
  line: lineContract,
  pie: pieContract,
  radar: radarContract,
  radial: radialContract,
  composed: composedContract,
  scatter: scatterContract,
}

export const contractOf = (name: ChartName): ChartContract => CHART_CONTRACTS[name]
