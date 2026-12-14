import type { ComponentType } from "react"

import { AreaChartGermanyPowerMix, sample as areaChartGermanyPowerMix } from "@/components/gallery/area-chart-germany-power-mix"
import { AreaChartWorldSolarWind, sample as areaChartWorldSolarWind } from "@/components/gallery/area-chart-world-solar-wind"
import { BarChartBillionMilestones, sample as barChartBillionMilestones } from "@/components/gallery/bar-chart-billion-milestones"
import { BarChartCoalThenNow, sample as barChartCoalThenNow } from "@/components/gallery/bar-chart-coal-then-now"
import { BarChartDayAndYear, sample as barChartDayAndYear } from "@/components/gallery/bar-chart-day-and-year"
import { BarChartEuRenewables, sample as barChartEuRenewables } from "@/components/gallery/bar-chart-eu-renewables"
import { BarChartLifeExpectancyRegions, sample as barChartLifeExpectancyRegions } from "@/components/gallery/bar-chart-life-expectancy-regions"
import { BarChartLifeExpectancySpread, sample as barChartLifeExpectancySpread } from "@/components/gallery/bar-chart-life-expectancy-spread"
import { BarChartLifeExpectancyThenNow, sample as barChartLifeExpectancyThenNow } from "@/components/gallery/bar-chart-life-expectancy-then-now"
import { BarChartPlanetMass, sample as barChartPlanetMass } from "@/components/gallery/bar-chart-planet-mass"
import { BarChartPlanetMoons, sample as barChartPlanetMoons } from "@/components/gallery/bar-chart-planet-moons"
import { BarChartPlanetSizes, sample as barChartPlanetSizes } from "@/components/gallery/bar-chart-planet-sizes"
import { BarChartPlanetTemperatures, sample as barChartPlanetTemperatures } from "@/components/gallery/bar-chart-planet-temperatures"
import { BarChartSevenSummits, sample as barChartSevenSummits } from "@/components/gallery/bar-chart-seven-summits"
import { BarChartSkyscrapers, sample as barChartSkyscrapers } from "@/components/gallery/bar-chart-skyscrapers"
import { BarChartWarmingByDecade, sample as barChartWarmingByDecade } from "@/components/gallery/bar-chart-warming-by-decade"
import { BarChartWeightOnPlanets, sample as barChartWeightOnPlanets } from "@/components/gallery/bar-chart-weight-on-planets"
import { ComposedChartWorldPopulation, sample as composedChartWorldPopulation } from "@/components/gallery/composed-chart-world-population"
import { LineChartCo2MaunaLoa, sample as lineChartCo2MaunaLoa } from "@/components/gallery/line-chart-co2-mauna-loa"
import { LineChartLifeExpectancy, sample as lineChartLifeExpectancy } from "@/components/gallery/line-chart-life-expectancy"
import { LineChartSolarPrices, sample as lineChartSolarPrices } from "@/components/gallery/line-chart-solar-prices"
import { PieChartFreshWater, sample as pieChartFreshWater } from "@/components/gallery/pie-chart-fresh-water"
import { PieChartGermanyPower2025, sample as pieChartGermanyPower2025 } from "@/components/gallery/pie-chart-germany-power-2025"
import { PieChartPopulationByRegion, sample as pieChartPopulationByRegion } from "@/components/gallery/pie-chart-population-by-region"
import { RadarChartEarthTwins, sample as radarChartEarthTwins } from "@/components/gallery/radar-chart-earth-twins"
import { RadialChartEuRenewablesTarget, sample as radialChartEuRenewablesTarget } from "@/components/gallery/radial-chart-eu-renewables-target"
import { RadialChartFreshWaterShare, sample as radialChartFreshWaterShare } from "@/components/gallery/radial-chart-fresh-water-share"
import { ScatterChartCo2AndTemperature, sample as scatterChartCo2AndTemperature } from "@/components/gallery/scatter-chart-co2-and-temperature"
import { ScatterChartOrbits, sample as scatterChartOrbits } from "@/components/gallery/scatter-chart-orbits"
import { ScatterChartWealthAndHealth, sample as scatterChartWealthAndHealth } from "@/components/gallery/scatter-chart-wealth-and-health"
import { PictogramChartPeopleByRegion, sample as pictogramChartPeopleByRegion } from "@/components/gallery/pictogram-chart-people-by-region"
import { SlopeChartCoalPower, sample as slopeChartCoalPower } from "@/components/gallery/slope-chart-coal-power"
import { DumbbellChartLifeExpectancyGains, sample as dumbbellChartLifeExpectancyGains } from "@/components/gallery/dumbbell-chart-life-expectancy-gains"
import { PyramidChartEuPopulation, sample as pyramidChartEuPopulation } from "@/components/gallery/pyramid-chart-eu-population"
import { DivergingChartEuRenewablesGap, sample as divergingChartEuRenewablesGap } from "@/components/gallery/diverging-chart-eu-renewables-gap"

export type GalleryRow = Record<string, unknown>

/** The chart of a gallery entry and its rows, by file name. Every file in components/gallery/ is listed here. */
export const galleryCharts = {
  "area-chart-germany-power-mix": { component: AreaChartGermanyPowerMix, sample: areaChartGermanyPowerMix },
  "area-chart-world-solar-wind": { component: AreaChartWorldSolarWind, sample: areaChartWorldSolarWind },
  "bar-chart-billion-milestones": { component: BarChartBillionMilestones, sample: barChartBillionMilestones },
  "bar-chart-coal-then-now": { component: BarChartCoalThenNow, sample: barChartCoalThenNow },
  "bar-chart-day-and-year": { component: BarChartDayAndYear, sample: barChartDayAndYear },
  "bar-chart-eu-renewables": { component: BarChartEuRenewables, sample: barChartEuRenewables },
  "bar-chart-life-expectancy-regions": { component: BarChartLifeExpectancyRegions, sample: barChartLifeExpectancyRegions },
  "bar-chart-life-expectancy-spread": { component: BarChartLifeExpectancySpread, sample: barChartLifeExpectancySpread },
  "bar-chart-life-expectancy-then-now": { component: BarChartLifeExpectancyThenNow, sample: barChartLifeExpectancyThenNow },
  "bar-chart-planet-mass": { component: BarChartPlanetMass, sample: barChartPlanetMass },
  "bar-chart-planet-moons": { component: BarChartPlanetMoons, sample: barChartPlanetMoons },
  "bar-chart-planet-sizes": { component: BarChartPlanetSizes, sample: barChartPlanetSizes },
  "bar-chart-planet-temperatures": { component: BarChartPlanetTemperatures, sample: barChartPlanetTemperatures },
  "bar-chart-seven-summits": { component: BarChartSevenSummits, sample: barChartSevenSummits },
  "bar-chart-skyscrapers": { component: BarChartSkyscrapers, sample: barChartSkyscrapers },
  "bar-chart-warming-by-decade": { component: BarChartWarmingByDecade, sample: barChartWarmingByDecade },
  "bar-chart-weight-on-planets": { component: BarChartWeightOnPlanets, sample: barChartWeightOnPlanets },
  "composed-chart-world-population": { component: ComposedChartWorldPopulation, sample: composedChartWorldPopulation },
  "line-chart-co2-mauna-loa": { component: LineChartCo2MaunaLoa, sample: lineChartCo2MaunaLoa },
  "line-chart-life-expectancy": { component: LineChartLifeExpectancy, sample: lineChartLifeExpectancy },
  "line-chart-solar-prices": { component: LineChartSolarPrices, sample: lineChartSolarPrices },
  "pie-chart-fresh-water": { component: PieChartFreshWater, sample: pieChartFreshWater },
  "pie-chart-germany-power-2025": { component: PieChartGermanyPower2025, sample: pieChartGermanyPower2025 },
  "pie-chart-population-by-region": { component: PieChartPopulationByRegion, sample: pieChartPopulationByRegion },
  "radar-chart-earth-twins": { component: RadarChartEarthTwins, sample: radarChartEarthTwins },
  "radial-chart-eu-renewables-target": { component: RadialChartEuRenewablesTarget, sample: radialChartEuRenewablesTarget },
  "radial-chart-fresh-water-share": { component: RadialChartFreshWaterShare, sample: radialChartFreshWaterShare },
  "scatter-chart-co2-and-temperature": { component: ScatterChartCo2AndTemperature, sample: scatterChartCo2AndTemperature },
  "scatter-chart-orbits": { component: ScatterChartOrbits, sample: scatterChartOrbits },
  "scatter-chart-wealth-and-health": { component: ScatterChartWealthAndHealth, sample: scatterChartWealthAndHealth },
  "pictogram-chart-people-by-region": { component: PictogramChartPeopleByRegion, sample: pictogramChartPeopleByRegion },
  "slope-chart-coal-power": { component: SlopeChartCoalPower, sample: slopeChartCoalPower },
  "dumbbell-chart-life-expectancy-gains": { component: DumbbellChartLifeExpectancyGains, sample: dumbbellChartLifeExpectancyGains },
  "pyramid-chart-eu-population": { component: PyramidChartEuPopulation, sample: pyramidChartEuPopulation },
  "diverging-chart-eu-renewables-gap": { component: DivergingChartEuRenewablesGap, sample: divergingChartEuRenewablesGap },
} as unknown as Record<string, { component: ComponentType<Record<string, unknown>>; sample: GalleryRow[] }>
