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
  if (!isRecord(data)) return false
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
  // Historical staging previews use three older names. Reject mixed records.
  const record = data
  if (!isRecord(record)) return 'invalid'
  const legacy = ['polygon_area_ha', 'assessed_coverage_percent', 'assessed_carbon_stock_tC']
  const current = ['total_area_ha', 'coverage_percent', 'estimated_carbon_stock_tC']
  if (legacy.some((key) => key in record)) {
    if (current.some((key) => key in record)) return 'invalid'
    data = {
      total_area_ha: record.polygon_area_ha,
      assessed_area_ha: record.assessed_area_ha,
      coverage_percent: record.assessed_coverage_percent,
      mean_carbon_density_tC_ha: record.mean_carbon_density_tC_ha,
      estimated_carbon_stock_tC: record.assessed_carbon_stock_tC,
    }
  }
  return isSummary(data) ? data : 'invalid'
}
