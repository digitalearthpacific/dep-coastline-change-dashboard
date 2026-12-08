import { carbonCatalog } from './catalog'

export type Summary = {
  polygon_area_ha: number | null
  assessed_area_ha: number | null
  assessed_coverage_percent: number | null
  mean_carbon_density_tC_ha: number | null
  assessed_carbon_stock_tC: number | null
}

function get(value: unknown, key: string): unknown {
  return value !== null &&
    typeof value === 'object' &&
    Object.prototype.hasOwnProperty.call(value, key)
    ? (value as Record<string, unknown>)[key]
    : undefined
}

function metric(record: unknown, key: keyof Summary, max = Infinity): number | null {
  const value = get(record, key)
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max
    ? value
    : null
}

export function matchingSummary(data: unknown, country: string, year: string): Summary | null {
  const record = get(get(get(data, country), year), carbonCatalog.release)
  if (record == null) return null

  return {
    polygon_area_ha: metric(record, 'polygon_area_ha'),
    assessed_area_ha: metric(record, 'assessed_area_ha'),
    assessed_coverage_percent: metric(record, 'assessed_coverage_percent', 100),
    mean_carbon_density_tC_ha: metric(record, 'mean_carbon_density_tC_ha'),
    assessed_carbon_stock_tC: metric(record, 'assessed_carbon_stock_tC'),
  }
}
