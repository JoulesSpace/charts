# Sources of the gallery data

Every chart in the gallery (`/gallery`) uses real data from public-domain or openly licensed sources. The numbers
are small and written into each example file (`components/gallery/`), so an example runs as it is. Each chart
names its source on the chart itself; this file lists the sources, their licences and which chart uses them.

Facts and measurements are not protected by copyright in most places; where a source still asks for credit or
puts its data under a licence such as CC BY, the credit is on the chart and here. The example code is MIT, like the
rest of the library. Numbers were read on the date given and rounded as shown in each file.

## Sources

| Source | Licence | Read on |
|---|---|---|
| [NASA NSSDCA, Planetary Fact Sheet (updated 13 November 2026)](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Public domain (US government work) | 2026-12-14 |
| [NASA GISS, Surface Temperature Analysis (GISTEMP v4)](https://data.giss.nasa.gov/gistemp/) | Public domain (US government work) | 2026-12-14 |
| [NOAA Global Monitoring Laboratory, Mauna Loa CO₂ annual mean](https://gml.noaa.gov/ccgg/trends/data.html) | US government data, free to use with credit | 2026-12-14 |
| [NOAA GML (Mauna Loa CO₂) and NASA GISS (GISTEMP v4)](https://gml.noaa.gov/ccgg/trends/data.html) | US government data, free to use with credit | 2026-12-14 |
| [USGS Water Science School, Where is Earth's water? (after Gleick, 1996)](https://www.usgs.gov/special-topics/water-science-school/science/where-earths-water) | Public domain (US government work) | 2026-12-14 |
| [UN DESA Population Division, World Population Prospects](https://population.un.org/wpp/) | [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/) | 2026-12-14 |
| [Our World in Data, Life expectancy (UN WPP 2024, HMD and others)](https://ourworldindata.org/grapher/life-expectancy) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 2026-12-14 |
| [Our World in Data, Life expectancy vs. GDP per capita (Maddison Project Database 2023, UN WPP 2024)](https://ourworldindata.org/grapher/life-expectancy-vs-gdp-per-capita) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 2026-12-14 |
| [Our World in Data, Population and growth rate (HYDE 2023, Gapminder 2022, UN WPP 2024)](https://ourworldindata.org/grapher/population) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 2026-12-14 |
| [Our World in Data, Solar PV module prices (IRENA, Nemet 2009, Farmer and Lafond 2016)](https://ourworldindata.org/grapher/solar-pv-prices) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 2026-12-14 |
| [Our World in Data, Share of electricity by source (Ember 2026, Energy Institute)](https://ourworldindata.org/grapher/share-elec-by-source) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 2026-12-14 |
| [Eurostat, Share of energy from renewable sources (nrg_ind_ren)](https://ec.europa.eu/eurostat/databrowser/view/nrg_ind_ren/default/table) | [CC BY 4.0 (Eurostat reuse policy)](https://creativecommons.org/licenses/by/4.0/) | 2026-12-14 |
| [Eurostat, Population on 1 January by age group and sex (demo_pjangroup)](https://ec.europa.eu/eurostat/databrowser/view/demo_pjangroup/default/table) | [CC BY 4.0 (Eurostat reuse policy)](https://creativecommons.org/licenses/by/4.0/) | 2026-12-14 |
| [Wikipedia, List of tallest buildings](https://en.wikipedia.org/wiki/List_of_tallest_buildings) | [Facts; Wikipedia text CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 2026-12-14 |
| [Wikipedia, Seven Summits](https://en.wikipedia.org/wiki/Seven_Summits) | [Facts; Wikipedia text CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 2026-12-14 |

## Charts

| Chart | Data | Source |
|---|---|---|
| [How big are the planets?](/gallery/planet-sizes) | `components/gallery/bar-chart-planet-sizes.tsx` | NASA NSSDCA, Planetary Fact Sheet (updated 13 November 2026), Public domain (US government work) |
| [What would you weigh on Jupiter?](/gallery/weight-on-planets) | `components/gallery/bar-chart-weight-on-planets.tsx` | NASA NSSDCA, Planetary Fact Sheet (updated 13 November 2026), Public domain (US government work) |
| [Which planet is the hottest?](/gallery/planet-temperatures) | `components/gallery/bar-chart-planet-temperatures.tsx` | NASA NSSDCA, Planetary Fact Sheet (updated 13 November 2026), Public domain (US government work) |
| [How long is a year on Neptune?](/gallery/orbits) | `components/gallery/scatter-chart-orbits.tsx` | NASA NSSDCA, Planetary Fact Sheet (updated 13 November 2026), Public domain (US government work) |
| [Which planet has the most moons?](/gallery/planet-moons) | `components/gallery/bar-chart-planet-moons.tsx` | NASA NSSDCA, Planetary Fact Sheet (updated 13 November 2026), Public domain (US government work) |
| [Is Venus Earth's twin?](/gallery/earth-twins) | `components/gallery/radar-chart-earth-twins.tsx` | NASA NSSDCA, Planetary Fact Sheet (updated 13 November 2026), Public domain (US government work) |
| [How tall are the tallest towers?](/gallery/skyscrapers) | `components/gallery/bar-chart-skyscrapers.tsx` | Wikipedia, List of tallest buildings, Facts; Wikipedia text CC BY-SA 4.0 |
| [How high is each continent's highest mountain?](/gallery/seven-summits) | `components/gallery/bar-chart-seven-summits.tsx` | Wikipedia, Seven Summits, Facts; Wikipedia text CC BY-SA 4.0 |
| [How fast did each billion people come?](/gallery/billion-milestones) | `components/gallery/bar-chart-billion-milestones.tsx` | UN DESA Population Division, World Population Prospects, CC BY 3.0 IGO |
| [How much CO₂ is in the air?](/gallery/co2-mauna-loa) | `components/gallery/line-chart-co2-mauna-loa.tsx` | NOAA Global Monitoring Laboratory, Mauna Loa CO₂ annual mean, US government data, free to use with credit |
| [How much warmer did the world get?](/gallery/warming-by-decade) | `components/gallery/bar-chart-warming-by-decade.tsx` | NASA GISS, Surface Temperature Analysis (GISTEMP v4), Public domain (US government work) |
| [Where did life expectancy rise the most?](/gallery/life-expectancy) | `components/gallery/line-chart-life-expectancy.tsx` | Our World in Data, Life expectancy (UN WPP 2024, HMD and others), CC BY 4.0 |
| [How much longer do people live than in 1950?](/gallery/life-expectancy-then-now) | `components/gallery/bar-chart-life-expectancy-then-now.tsx` | Our World in Data, Life expectancy (UN WPP 2024, HMD and others), CC BY 4.0 |
| [Do richer countries live longer?](/gallery/wealth-and-health) | `components/gallery/scatter-chart-wealth-and-health.tsx` | Our World in Data, Life expectancy vs. GDP per capita (Maddison Project Database 2023, UN WPP 2024), CC BY 4.0 |
| [How cheap did solar power get?](/gallery/solar-prices) | `components/gallery/line-chart-solar-prices.tsx` | Our World in Data, Solar PV module prices (IRENA, Nemet 2009, Farmer and Lafond 2016), CC BY 4.0 |
| [Where does Germany's electricity come from?](/gallery/germany-power-mix) | `components/gallery/area-chart-germany-power-mix.tsx` | Our World in Data, Share of electricity by source (Ember 2026, Energy Institute), CC BY 4.0 |
| [What powered Germany in 2025?](/gallery/germany-power-2025) | `components/gallery/pie-chart-germany-power-2025.tsx` | Our World in Data, Share of electricity by source (Ember 2026, Energy Institute), CC BY 4.0 |
| [Who moved away from coal power?](/gallery/coal-then-now) | `components/gallery/bar-chart-coal-then-now.tsx` | Our World in Data, Share of electricity by source (Ember 2026, Energy Institute), CC BY 4.0 |
| [Where is Earth's fresh water?](/gallery/fresh-water) | `components/gallery/pie-chart-fresh-water.tsx` | USGS Water Science School, Where is Earth's water? (after Gleick, 1996), Public domain (US government work) |
| [How much of Earth's water is fresh?](/gallery/fresh-water-share) | `components/gallery/radial-chart-fresh-water-share.tsx` | USGS Water Science School, Where is Earth's water? (after Gleick, 1996), Public domain (US government work) |
| [How close is the EU to its renewables goal?](/gallery/eu-renewables-target) | `components/gallery/radial-chart-eu-renewables-target.tsx` | Eurostat, Share of energy from renewable sources (nrg_ind_ren), CC BY 4.0 (Eurostat reuse policy) |
| [Which EU countries run most on renewables?](/gallery/eu-renewables) | `components/gallery/bar-chart-eu-renewables.tsx` | Eurostat, Share of energy from renewable sources (nrg_ind_ren), CC BY 4.0 (Eurostat reuse policy) |
| [Which planet holds most of the mass?](/gallery/planet-mass) | `components/gallery/bar-chart-planet-mass.tsx` | NASA NSSDCA, Planetary Fact Sheet (updated 13 November 2026), Public domain (US government work) |
| [Do CO₂ and temperature rise together?](/gallery/co2-and-temperature) | `components/gallery/scatter-chart-co2-and-temperature.tsx` | NOAA GML (Mauna Loa CO₂) and NASA GISS (GISTEMP v4), US government data, free to use with credit |
| [Where do people live longest?](/gallery/life-expectancy-regions) | `components/gallery/bar-chart-life-expectancy-regions.tsx` | Our World in Data, Life expectancy (UN WPP 2024, HMD and others), CC BY 4.0 |
| [How much of the world's power is solar and wind?](/gallery/world-solar-wind) | `components/gallery/area-chart-world-solar-wind.tsx` | Our World in Data, Share of electricity by source (Ember 2026, Energy Institute), CC BY 4.0 |
| [Where do the world's people live?](/gallery/population-by-region) | `components/gallery/pie-chart-population-by-region.tsx` | Our World in Data, Population and growth rate (HYDE 2023, Gapminder 2022, UN WPP 2024), CC BY 4.0 |
| [How is life expectancy spread across countries?](/gallery/life-expectancy-spread) | `components/gallery/bar-chart-life-expectancy-spread.tsx` | Our World in Data, Life expectancy (UN WPP 2024, HMD and others), CC BY 4.0 |
| [Can a day be longer than a year?](/gallery/day-and-year) | `components/gallery/bar-chart-day-and-year.tsx` | NASA NSSDCA, Planetary Fact Sheet (updated 13 November 2026), Public domain (US government work) |
| [Is the world population still growing fast?](/gallery/world-population) | `components/gallery/composed-chart-world-population.tsx` | Our World in Data, Population and growth rate (HYDE 2023, Gapminder 2022, UN WPP 2024), CC BY 4.0 |
| [Where do the world's 8 billion people live?](/gallery/people-by-region) | `components/gallery/pictogram-chart-people-by-region.tsx` | Our World in Data, Population and growth rate (HYDE 2023, Gapminder 2022, UN WPP 2024), CC BY 4.0 |
| [Who quit coal power since 2000?](/gallery/coal-power) | `components/gallery/slope-chart-coal-power.tsx` | Our World in Data, Share of electricity by source (Ember 2026, Energy Institute), CC BY 4.0 |
| [Which region gained the most years of life?](/gallery/life-expectancy-gains) | `components/gallery/dumbbell-chart-life-expectancy-gains.tsx` | Our World in Data, Life expectancy (UN WPP 2024, HMD and others), CC BY 4.0 |
| [Is the EU still a population pyramid?](/gallery/eu-population) | `components/gallery/pyramid-chart-eu-population.tsx` | Eurostat, Population on 1 January by age group and sex (demo_pjangroup), CC BY 4.0 (Eurostat reuse policy) |
| [Which EU countries are ahead on renewables?](/gallery/eu-renewables-gap) | `components/gallery/diverging-chart-eu-renewables-gap.tsx` | Eurostat, Share of energy from renewable sources (nrg_ind_ren), CC BY 4.0 (Eurostat reuse policy) |

## How the numbers were prepared

- Planets: values as printed in the NASA fact sheet. Weight on each planet is 70 kg x gravity / 9.8; orbital periods in years are days / 365.25; a day in Earth days is the length of day in hours / 24; mass shares are each mass divided by the sum of the eight planets; Venus and Mars as % of Earth divide each value by Earth's.
- Temperature by decade: mean of the annual (January to December) GISTEMP values per decade; the 2020s cover 2020 to 2025.
- CO₂: NOAA annual means at Mauna Loa, every fifth year. CO₂ against temperature pairs those years with the GISTEMP annual values.
- Life expectancy: UN regions as published by Our World in Data; the line chart takes every tenth year from 1953 to 2023 so the steps are equal (the world population chart does the same). The spread across countries counts countries and territories with more than 1 million people (2022) in five-year bands of their 2023 life expectancy.
- Wealth and health: the 30 most populous countries in 2022, GDP per person in international dollars of 2011 (Maddison Project Database 2023).
- Electricity: shares of generation. Germany's "other" is bioenergy, hydro, oil and other renewables; the 2025 donut merges hydro, oil and other.
- EU renewables: Eurostat indicator nrg_ind_ren, share of renewables in gross final energy consumption, latest year (2025), EU 27 members and the EU average.
- EU renewables gap: the same Eurostat shares minus the EU average (26.7 %), the ten highest and ten lowest countries, in percentage points rounded to one decimal.
- EU population by age: Eurostat demo_pjangroup, EU 27 (from 2020), 1 January 2024, women and men per five-year band, in millions rounded to two decimals (read through the Eurostat dissemination API).
- World population by region: the 2023 values in millions from the same Our World in Data table as the pie chart; one figure stands for 100 million people.
- World population milestones: the years given by the UN Population Division (1 billion around 1804, then 1927, 1960, 1974, 1987, 1999, 2011, 2022).
- Towers and mountains: heights as listed on Wikipedia (architectural height for towers), rounded to whole metres.
