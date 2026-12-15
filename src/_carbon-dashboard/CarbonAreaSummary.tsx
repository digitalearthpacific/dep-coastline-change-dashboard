import { useEffect, useState } from 'react'
import { Flex, Heading, IconButton, RadioCards, Text, Tooltip } from '@radix-ui/themes'
import { InfoCircledIcon } from '@radix-ui/react-icons'
import { carbonCatalog } from './catalog'
import { matchingSummary } from './countryTotals'
import type { Summary } from './countryTotals'
import { formatMetric } from './formatMetric'
import { definitions } from './metricDefinitions'
import styles from './CarbonDashboard.module.scss'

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

type Selection = {
  country: string
  year: string
  release?: string
}

export function CarbonAreaSummary({
  countryName,
  ...selection
}: Selection & { countryName: string }) {
  const [mode, setMode] = useState('country')
  const custom = mode === 'custom'

  return (
    <section aria-label='Area summary' className={styles.results} data-mode={mode}>
      <RadioCards.Root
        aria-label='Summary area'
        className={styles.modes}
        columns='2'
        gap='1'
        size='1'
        value={mode}
        onValueChange={setMode}
      >
        <RadioCards.Item value='country'>
          <svg
            width='17'
            height='17'
            viewBox='0 0 17 17'
            fill='none'
            stroke='currentColor'
            strokeWidth='1.4'
            aria-hidden='true'
          >
            <circle cx='8.5' cy='8.5' r='7.4' />
            <ellipse cx='8.5' cy='8.5' rx='3.2' ry='7.4' />
            <path d='M1 8.5h15' />
          </svg>
          Country
        </RadioCards.Item>
        <RadioCards.Item value='custom'>
          <svg width='23' height='23' viewBox='0 0 23 23' fill='currentColor' aria-hidden='true'>
            <path
              d='M6 8 16 5.5 17.5 16 5.5 17.5Z'
              fill='none'
              stroke='currentColor'
              strokeWidth='1.5'
            />
            <rect x='4' y='6' width='4' height='4' />
            <rect x='14' y='3.5' width='4' height='4' />
            <rect x='15.5' y='14' width='4' height='4' />
            <rect x='3.5' y='15.5' width='4' height='4' />
          </svg>
          Custom area
        </RadioCards.Item>
      </RadioCards.Root>
      <div aria-live='polite'>
        <Flex align='center' justify='between' gap='3' px='4' py='3' className={styles.context}>
          <Heading as='h2' size='4'>
            {custom ? 'Custom area' : countryName}
          </Heading>
          <Text size='2'>{selection.year}</Text>
        </Flex>
        <SummaryValues
          key={`${selection.country}/${selection.year}`}
          {...selection}
          custom={custom}
        />
      </div>
    </section>
  )
}

function SummaryValues({ country, year, release, custom }: Selection & { custom: boolean }) {
  const [summary, setSummary] = useState<Summary>()

  useEffect(() => {
    if (!release) return
    const request = new AbortController()
    let retry: number | undefined
    const load = async () => {
      try {
        const response = await fetch(carbonCatalog.releases[release].totalsUrl, {
          signal: request.signal,
        })
        if (!response.ok) throw new Error(response.statusText)
        const result = matchingSummary(await response.json(), country, year, release)
        if (result === 'invalid') throw new Error('Invalid country summary')
        if (result && !request.signal.aborted) setSummary(result)
      } catch (error) {
        if (request.signal.aborted) return
        console.error(error)
        if (retry === undefined) retry = window.setTimeout(load, 1000)
      }
    }
    load()
    return () => {
      request.abort()
      window.clearTimeout(retry)
    }
  }, [country, year, release])

  if (custom) return <p>No custom area selected.</p>

  return (
    <dl>
      <Label name='Total area' />
      <dd data-testid='total-area'>{summary && formatMetric(summary.total_area_ha, 'ha', 1)}</dd>
      <Label name='Assessed area' />
      <dd data-testid='assessed-area'>
        {summary && formatMetric(summary.assessed_area_ha, 'ha', 1)}
      </dd>
      <Label name='Coverage' />
      <dd data-testid='coverage'>{summary && formatMetric(summary.coverage_percent, '%', 2)}</dd>
      <Label name='Mean carbon density' />
      <dd data-testid='mean-carbon-density'>
        {summary && formatMetric(summary.mean_carbon_density_tC_ha, 't C/ha', 1)}
      </dd>
      <Label name='Estimated carbon stock' />
      <dd data-testid='estimated-carbon-stock'>
        {summary && formatMetric(summary.estimated_carbon_stock_tC, 't C', 0)}
      </dd>
    </dl>
  )
}
