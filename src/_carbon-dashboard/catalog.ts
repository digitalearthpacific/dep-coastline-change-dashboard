import config from './data/catalog.json'

export type CarbonTile = {
  id: string
  extent: number[]
  carbon: string
  status: string
}

export type LandBoundary = { file: string; extent: number[] }

type Credit = { label: string; url: string }

type Country = {
  landBoundary: LandBoundary
  years?: Readonly<Record<string, readonly CarbonTile[]>>
}

export const carbonCatalog: {
  release: string
  years: readonly string[]
  rasterBaseUrl: string
  rasterCredit: Credit
  totalsUrl: string
  boundarySource: { credit: Credit }
  countries: Readonly<Record<string, Country>>
} = config

const boundaryAssets = import.meta.glob<string>('./data/boundaries/*.geojson', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
})

export function landBoundaryUrl(file: string) {
  return boundaryAssets[`./data/boundaries/${file}`]
}

export function availableYears(country: string) {
  const rasters = carbonCatalog.countries[country].years
  return carbonCatalog.years
    .filter((year) => (rasters?.[year]?.length ?? 0) > 0)
    .sort((a, b) => Number(b) - Number(a))
}
