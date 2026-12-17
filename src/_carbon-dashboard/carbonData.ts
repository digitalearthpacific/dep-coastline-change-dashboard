import proj4 from 'proj4'

export const release = '0-1-5'
const product = 'https://dep-public-data.s3.us-west-2.amazonaws.com/dep_s2_agc/'
export const totalsUrl = product + 'dashboard_stats/' + release + '/country_totals.json'
export const rasterCredit = {
  label: 'ESA WorldCover 2021 v200',
  url: 'https://doi.org/10.5281/zenodo.7254221',
}

// Verified release counts also guard against an incomplete STAC index.
export const annualCounts: Record<string, number> = {
  2017: 347,
  2018: 352,
  2019: 447,
  2020: 443,
  2021: 443,
  2022: 516,
  2023: 516,
  2024: 516,
  2025: 517,
}

export const countryExtents: Record<string, number[]> = {
  ASM: [4331491, -1606473, 4517489, -1229381],
  COK: [4911478, -2490643, 5864249, -989822],
  FJI: [2994463, -2381612, 3536776, -1389086],
  FSM: [-1399812, 113375, 1451112, 1121654],
  PYF: [6152929, -3216462, 8410064, -875788],
  GUM: [-599131, 1476732, -561390, 1524507],
  KIR: [2173045, -2007154, 7451026, 520235],
  MHL: [1201724, 506145, 2468244, 1646466],
  NRU: [1882360, -61294, 1887905, -55516],
  NCL: [653322, -2597070, 2459058, -1954569],
  NIU: [4458252, -2159316, 4477982, -2135441],
  MNP: [-569400, 1576429, -437926, 2323900],
  PLW: [-2101728, 328707, -1700807, 898039],
  PNG: [-1019631, -1297887, 783443, -83578],
  PCN: [8821376, -2867454, 9487545, -2724857],
  WSM: [4140626, -1572691, 4297188, -1500099],
  SLB: [600290, -1371717, 2247820, -492027],
  TKL: [4172162, -1049088, 4321268, -946966],
  TON: [3761058, -2537325, 4037002, -1743034],
  TUV: [2900846, -1200518, 3325264, -624939],
  VUT: [1841379, -2288271, 2253138, -1458355],
  WLF: [3541908, -1605996, 3771042, -1470889],
}

// Keep EPSG:3832 country extents continuous across 180°.
const pacific = proj4('+proj=merc +lon_0=150 +datum=WGS84 +units=m +no_defs +over')
export function bounds([west, south, east, north]: number[]): [[number, number], [number, number]] {
  return [pacific.inverse([west, south]), pacific.inverse([east, north])]
}

type CarbonItem = {
  id: string
  assets: { carbon: { href: string }; status: { href: string } }
  properties: { datetime: string; 'proj:bbox': number[] }
}

// Both filtered searches fit in one page. Never calculate from a partial response.
export async function searchCarbon(query: Record<string, string>, signal: AbortSignal) {
  const params = new URLSearchParams({ collections: 'dep_s2_agc', ...query })
  const response = await fetch('https://stac.digitalearthpacific.org/search?' + params, {
    signal,
  })
  if (response.status !== 200) throw Error('Carbon STAC search failed')
  const { features, numberMatched, links } = await response.json()
  if (
    !Array.isArray(features) ||
    features.length !== numberMatched ||
    links.some((link: { rel: string }) => link.rel === 'next') ||
    new Set(features.map((item) => item.id)).size !== numberMatched
  )
    throw Error('Incomplete carbon search')

  return (features as CarbonItem[]).map(({ id, assets, properties }) => {
    const match = /^dep_s2_agc_(\d{3})_(\d{3})_(\d{4})$/.exec(id)
    if (!match) throw Error('Invalid carbon Item')
    const [, x, y, year] = match
    const prefix = product + [release, x, y, year, id].join('/')
    if (assets.carbon.href !== prefix + '_carbon.tif') throw Error('Unexpected carbon asset')
    return { id, year, x: Number(x), y: Number(y), prefix, assets, properties }
  })
}

export async function availableYears(country: string, signal: AbortSignal) {
  const searchSignal = AbortSignal.any([signal, AbortSignal.timeout(30000)])
  const [[west, south], [east, north]] = bounds(countryExtents[country])
  const shift = west >= 180 ? 360 : 0
  const boxes =
    west < 180 && east > 180
      ? [
          [west, south, 180, north],
          [-180, south, east - 360, north],
        ]
      : [[west - shift, south, east - shift, north]]
  const parts = await Promise.all(
    boxes.map((box) =>
      searchCarbon(
        { bbox: box.join(','), limit: '5000', fields: 'id,assets.carbon.href,-links,-collection' },
        searchSignal,
      ),
    ),
  )
  const years = new Set(parts.flat().map((item) => item.year))
  return Object.keys(annualCounts)
    .filter((year) => years.has(year))
    .reverse()
}

export type Summary = {
  total_area_ha: number
  assessed_area_ha: number
  coverage_percent: number
  mean_carbon_density_tC_ha: number | null
  estimated_carbon_stock_tC: number | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isMetric(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function isSummary(data: unknown): data is Summary {
  if (!isRecord(data) || Object.keys(data).length !== 5) return false
  const {
    total_area_ha: total,
    assessed_area_ha: assessed,
    coverage_percent: coverage,
    mean_carbon_density_tC_ha: density,
    estimated_carbon_stock_tC: stock,
  } = data

  if (!isMetric(total) || total === 0 || !isMetric(assessed) || assessed > total) return false
  if (!isMetric(coverage) || coverage > 100) return false
  if (assessed === 0) return coverage === 0 && density === null && stock === null
  return isMetric(density) && isMetric(stock)
}

export function matchingSummary(
  data: unknown,
  country: string,
  year: string,
  release: string,
): Summary | null | 'invalid' {
  for (const key of [country, year, release]) {
    if (!isRecord(data)) return 'invalid'
    if (!Object.prototype.hasOwnProperty.call(data, key)) return null
    data = data[key]
  }
  return isSummary(data) ? data : 'invalid'
}

export const definitions = {
  'Total area':
    'The entire area within the selected boundary, including water and areas without carbon estimates.',
  'Assessed area':
    'The area with valid carbon estimates, including estimates of zero. Water and areas without estimates are excluded.',
  Coverage:
    'The percentage of the total area assessed, including areas with a carbon estimate of zero.',
  'Mean carbon density':
    'The average amount of carbon stored per hectare across the assessed area, expressed in t C/ha.',
  'Estimated carbon stock':
    'The estimated total carbon stored in living aboveground vegetation within the assessed area, expressed in t C.',
}

// Format saved values for display without changing the underlying totals.
export function formatMetric(
  value: number | null | undefined,
  unit: string,
  digits: number,
): string {
  if (value == null || !Number.isFinite(value)) return 'Unavailable'
  const formatter = new Intl.NumberFormat('en-GB', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: true,
  })
  let text = formatter.format(value)
  if (value > 0 && Number(text.replace(/,/g, '')) === 0) {
    text = `<${formatter.format(10 ** -digits)}`
  }
  return `${text}${unit === '%' ? '' : ' '}${unit}`.trim()
}
