import { useEffect, useState } from 'react'
import { Heading, IconButton, Tooltip } from '@radix-ui/themes'
import { InfoCircledIcon } from '@radix-ui/react-icons'
import { carbonCatalog } from './catalog'
import { matchingSummary } from './countryTotals'
import type { Summary } from './countryTotals'
import { formatMetric } from './formatMetric'
import styles from './CarbonDashboard.module.scss'

const definitions = {
  'Delivered area': 'Area within the delivered dataset boundary, including water.',
  'Classified area': 'Area with a carbon estimate. Unavailable coverage and water are excluded.',
  Coverage:
    'Classified area divided by the entire delivered area, including water. No extrapolation is applied.',
  'Mean carbon density': 'Included carbon stock divided by classified area.',
  'Estimated carbon stock':
    'Estimated carbon stored in living vegetation above ground within the classified area.',
}
const Label = ({ name }: { name: keyof typeof definitions }) => (
  <dt className={styles.metricLabel}>
    {name}
    <Tooltip content={definitions[name]}>
      <IconButton size='1' variant='ghost' color='gray' aria-label={`About ${name.toLowerCase()}`}>
        <InfoCircledIcon />
      </IconButton>
    </Tooltip>
  </dt>
)

export function CarbonAreaSummary({
  country,
  year,
  release,
}: {
  country: string
  year: string
  release?: string
}) {
  const [summary, setSummary] = useState<Summary | null>()

  useEffect(() => {
    if (!release) return
    const request = new AbortController()
    fetch(carbonCatalog.releases[release].totalsUrl, { signal: request.signal })
      .then(async (response) => (response.ok ? ((await response.json()) as unknown) : null))
      .then((data) => {
        if (!request.signal.aborted) setSummary(matchingSummary(data, country, year, release))
      })
      .catch(() => {
        if (!request.signal.aborted) setSummary(null)
      })
    return () => request.abort()
  }, [country, year, release])

  return (
    <section
      aria-live='polite'
      aria-busy={Boolean(release) && summary === undefined}
      aria-label='Area summary'
      className={styles.results}
    >
      <Heading as='h2' size='3'>
        Area summary
      </Heading>
      <dl>
        <Label name='Delivered area' />
        <dd data-testid='delivered-area'>{formatMetric(summary?.polygon_area_ha, 'ha', 1)}</dd>
        <Label name='Classified area' />
        <dd data-testid='assessed-area'>{formatMetric(summary?.assessed_area_ha, 'ha', 1)}</dd>
        <Label name='Coverage' />
        <dd data-testid='coverage'>{formatMetric(summary?.assessed_coverage_percent, '%', 2)}</dd>
        <Label name='Mean carbon density' />
        <dd data-testid='density'>{formatMetric(summary?.mean_carbon_density_tC_ha, 't C/ha', 1)}</dd>
        <Label name='Estimated carbon stock' />
        <dd data-testid='stock'>{formatMetric(summary?.assessed_carbon_stock_tC, 't C', 0)}</dd>
      </dl>
    </section>
  )
}
