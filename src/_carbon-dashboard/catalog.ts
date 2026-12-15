import config from './data/catalog.json'

type CarbonTile = {
  id: string
  extent: number[]
  carbon: string
  status: string
}

type CarbonYear = { release: string; tiles: readonly CarbonTile[] }

type Credit = { label: string; url: string }

type Country = {
  extent: number[]
  years?: Readonly<Record<string, CarbonYear>>
}

export const carbonCatalog: {
  years: readonly string[]
  rasterCredit: Credit
  releases: Readonly<Record<string, { rasterBaseUrl: string; totalsUrl: string }>>
  countries: Readonly<Record<string, Country>>
} = config

export function availableYears({ years }: Country) {
  return carbonCatalog.years
    .filter((year) => (years?.[year]?.tiles.length ?? 0) > 0)
    .sort((a, b) => Number(b) - Number(a))
}
