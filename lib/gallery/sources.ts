/**
 * Where the data of the gallery comes from. Every source is public domain or under an open licence that allows
 * reuse with credit; the list is mirrored in content/gallery/SOURCES.md.
 */
export type GallerySource = {
  /** Who publishes the data. */
  name: string
  /** The page the numbers were taken from. */
  url: string
  /** The licence of the data, in a few words. */
  licence: string
  licenceUrl?: string
  /** When the numbers were read. */
  retrieved: string
}

const retrieved = "2026-12-14"
const ccBy = "https://creativecommons.org/licenses/by/4.0/"

export const gallerySources = {
  nasaPlanets: {
    name: "NASA NSSDCA, Planetary Fact Sheet (updated 13 November 2026)",
    url: "https://nssdc.gsfc.nasa.gov/planetary/factsheet/",
    licence: "Public domain (US government work)",
    retrieved,
  },
  nasaGistemp: {
    name: "NASA GISS, Surface Temperature Analysis (GISTEMP v4)",
    url: "https://data.giss.nasa.gov/gistemp/",
    licence: "Public domain (US government work)",
    retrieved,
  },
  noaaCo2: {
    name: "NOAA Global Monitoring Laboratory, Mauna Loa CO₂ annual mean",
    url: "https://gml.noaa.gov/ccgg/trends/data.html",
    licence: "US government data, free to use with credit",
    retrieved,
  },
  noaaAndNasa: {
    name: "NOAA GML (Mauna Loa CO₂) and NASA GISS (GISTEMP v4)",
    url: "https://gml.noaa.gov/ccgg/trends/data.html",
    licence: "US government data, free to use with credit",
    retrieved,
  },
  usgsWater: {
    name: "USGS Water Science School, Where is Earth's water? (after Gleick, 1996)",
    url: "https://www.usgs.gov/special-topics/water-science-school/science/where-earths-water",
    licence: "Public domain (US government work)",
    retrieved,
  },
  unMilestones: {
    name: "UN DESA Population Division, World Population Prospects",
    url: "https://population.un.org/wpp/",
    licence: "CC BY 3.0 IGO",
    licenceUrl: "https://creativecommons.org/licenses/by/3.0/igo/",
    retrieved,
  },
  owidLifeExpectancy: {
    name: "Our World in Data, Life expectancy (UN WPP 2024, HMD and others)",
    url: "https://ourworldindata.org/grapher/life-expectancy",
    licence: "CC BY 4.0",
    licenceUrl: ccBy,
    retrieved,
  },
  owidWealthHealth: {
    name: "Our World in Data, Life expectancy vs. GDP per capita (Maddison Project Database 2023, UN WPP 2024)",
    url: "https://ourworldindata.org/grapher/life-expectancy-vs-gdp-per-capita",
    licence: "CC BY 4.0",
    licenceUrl: ccBy,
    retrieved,
  },
  owidPopulation: {
    name: "Our World in Data, Population and growth rate (HYDE 2023, Gapminder 2022, UN WPP 2024)",
    url: "https://ourworldindata.org/grapher/population",
    licence: "CC BY 4.0",
    licenceUrl: ccBy,
    retrieved,
  },
  owidSolarPrices: {
    name: "Our World in Data, Solar PV module prices (IRENA, Nemet 2009, Farmer and Lafond 2016)",
    url: "https://ourworldindata.org/grapher/solar-pv-prices",
    licence: "CC BY 4.0",
    licenceUrl: ccBy,
    retrieved,
  },
  owidElectricity: {
    name: "Our World in Data, Share of electricity by source (Ember 2026, Energy Institute)",
    url: "https://ourworldindata.org/grapher/share-elec-by-source",
    licence: "CC BY 4.0",
    licenceUrl: ccBy,
    retrieved,
  },
  eurostatRenewables: {
    name: "Eurostat, Share of energy from renewable sources (nrg_ind_ren)",
    url: "https://ec.europa.eu/eurostat/databrowser/view/nrg_ind_ren/default/table",
    licence: "CC BY 4.0 (Eurostat reuse policy)",
    licenceUrl: ccBy,
    retrieved,
  },
  eurostatPopulation: {
    name: "Eurostat, Population on 1 January by age group and sex (demo_pjangroup)",
    url: "https://ec.europa.eu/eurostat/databrowser/view/demo_pjangroup/default/table",
    licence: "CC BY 4.0 (Eurostat reuse policy)",
    licenceUrl: ccBy,
    retrieved,
  },
  wikipediaBuildings: {
    name: "Wikipedia, List of tallest buildings",
    url: "https://en.wikipedia.org/wiki/List_of_tallest_buildings",
    licence: "Facts; Wikipedia text CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    retrieved,
  },
  wikipediaSummits: {
    name: "Wikipedia, Seven Summits",
    url: "https://en.wikipedia.org/wiki/Seven_Summits",
    licence: "Facts; Wikipedia text CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    retrieved,
  },
} satisfies Record<string, GallerySource>

export type GallerySourceId = keyof typeof gallerySources
