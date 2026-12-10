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
