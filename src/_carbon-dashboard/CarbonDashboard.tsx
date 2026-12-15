import { useState } from 'react'
import { Button, Flex, Grid, Heading, Text } from '@radix-ui/themes'
import { DashboardNavigation } from '../components/SearchBar/DashboardNavigation'
import { PACIFIC_COUNTRIES_NAMES as countries } from '../library/constants/constants'
import commonStyles from '../styles/common.module.scss'
import { CarbonAreaSummary } from './CarbonAreaSummary'
import { CarbonHelp } from './CarbonHelp'
import { CarbonMap } from './CarbonMap'
import { availableYears, carbonCatalog } from './catalog'
import styles from './CarbonDashboard.module.scss'

export function CarbonDashboard() {
  const [country, setCountry] = useState('FJI')
  const [preferredYear, setPreferredYear] = useState('2024')
  const selected = carbonCatalog.countries[country]
  const countryName = countries.find(({ id }) => id === country)?.name ?? country
  const years = availableYears(selected)
  const year = years.includes(preferredYear) ? preferredYear : (years[0] ?? '')
  const selection = selected.years?.[year]

  return (
    <main className={styles.content}>
      <div className={styles.mapPanel}>
        <CarbonMap year={year} extent={selected.extent} />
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
              Aboveground Carbon
            </Heading>
            <Text as='div' size='3' color='gray'>
              Explore carbon stored in aboveground vegetation.
            </Text>
            <Heading as='h2' id='map-year' size='3' mt='2'>
              Map year
            </Heading>
            <Grid
              columns='5'
              gap='6px'
              role='group'
              aria-labelledby='map-year'
              className={styles.years}
            >
              {carbonCatalog.years.map((value) => (
                <Button
                  key={value}
                  type='button'
                  variant={value === year ? 'solid' : 'outline'}
                  disabled={!years.includes(value)}
                  aria-pressed={value === year}
                  onClick={() => setPreferredYear(value)}
                >
                  {value}
                </Button>
              ))}
            </Grid>
          </Flex>
        </header>
        <CarbonAreaSummary
          country={country}
          countryName={countryName}
          year={year}
          release={selection?.release}
        />
        <CarbonHelp />
      </aside>
    </main>
  )
}
