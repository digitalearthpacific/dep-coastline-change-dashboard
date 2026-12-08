import { Heading, IconButton, Tooltip } from '@radix-ui/themes'
import { InfoCircledIcon } from '@radix-ui/react-icons'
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

export const CarbonAreaSummary = ({
  summary,
  busy,
}: {
  summary: Summary | null
  busy: boolean
}) => (
  <section aria-live='polite' aria-busy={busy} aria-label='Area summary' className={styles.results}>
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
