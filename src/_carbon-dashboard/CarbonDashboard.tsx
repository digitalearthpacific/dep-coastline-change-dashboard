import { useEffect, useState } from 'react'
import { Button, Flex, Heading, Text } from '@radix-ui/themes'
import { DashboardNavigation } from '../components/SearchBar/DashboardNavigation'
import { PACIFIC_COUNTRIES_NAMES as countries } from '../library/constants/constants'
import commonStyles from '../styles/common.module.scss'
import { CarbonAreaSummary } from './CarbonAreaSummary'
import { CarbonMap } from './CarbonMap'
import { availableYears, carbonCatalog } from './catalog'
import { matchingSummary } from './countryTotals'
import styles from './CarbonDashboard.module.scss'

export function CarbonDashboard() {
  const [country, setCountry] = useState('FJI')
  const [preferredYear, setPreferredYear] = useState('')
  const [totals, setTotals] = useState<{ data: unknown } | null>(null)
  const selected = carbonCatalog.countries[country]
  const countryName = countries.find(({ id }) => id === country)?.name ?? country
  const years = availableYears(country)
  const year = years.includes(preferredYear) ? preferredYear : (years[0] ?? '')
  const tiles = selected.years?.[year]

  useEffect(() => {
    const request = new AbortController()
    fetch(carbonCatalog.totalsUrl, { signal: request.signal })
      .then(async (response) => (response.ok ? ((await response.json()) as unknown) : null))
      .then((data) => {
        if (!request.signal.aborted) setTotals({ data })
      })
      .catch(() => {
        if (!request.signal.aborted) setTotals({ data: null })
      })
    return () => request.abort()
  }, [])

  return (
    <main className={styles.content}>
      <div className={styles.mapPanel}>
        <CarbonMap tiles={tiles} boundary={selected.landBoundary} />
        <DashboardNavigation
          product='carbon'
          otherProductHref='../'
          countries={countries}
          country={country}
          countryLabel={countryName}
          onCountryChange={setCountry}
          className={styles.navigation}
        />
      </div>
      <aside className={styles.panel} aria-label='Aboveground carbon data'>
        <header className={commonStyles.appCard}>
          <Flex direction='column' gap='2'>
            <Heading as='h1' size='7'>
              Aboveground Carbon: {countryName}
            </Heading>
            <Text as='div' size='3' color='gray'>
              Explore estimated carbon stored in vegetation above ground.
            </Text>
            <Flex role='group' aria-label='Year' wrap='wrap' gap='2'>
              {carbonCatalog.years.map((value) => (
                <Button
                  key={value}
                  type='button'
                  size='1'
                  variant={value === year ? 'solid' : 'outline'}
                  disabled={!years.includes(value)}
                  aria-pressed={value === year}
                  onClick={() => setPreferredYear(value)}
                >
                  {value}
                </Button>
              ))}
            </Flex>
            {!tiles && (
              <Text as='div' role='status' size='2' color='gray'>
                Carbon data unavailable
              </Text>
            )}
          </Flex>
        </header>
        <CarbonAreaSummary
          summary={tiles ? matchingSummary(totals?.data, country, year) : null}
          busy={Boolean(tiles) && totals === null}
        />
      </aside>
    </main>
  )
}
