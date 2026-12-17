import { DropdownMenu } from '@radix-ui/themes'
import { DashboardSelector } from '../components/SearchBar/DashboardSelector'
import { PACIFIC_COUNTRIES_NAMES as countries } from '../library/constants/constants'
import styles from './CarbonDashboard.module.scss'

export function DashboardNavigation({
  country,
  countryLabel,
  onCountryChange,
}: {
  country: string
  countryLabel: string
  onCountryChange: (id: string) => void
}) {
  return (
    <DashboardSelector active='/carbon/' className={styles.navigation} countryLabel={countryLabel}>
      <DropdownMenu.RadioGroup value={country} onValueChange={onCountryChange}>
        {countries.map(({ id: code, name }) => (
          <DropdownMenu.RadioItem key={code} value={code}>
            {name}
          </DropdownMenu.RadioItem>
        ))}
      </DropdownMenu.RadioGroup>
    </DashboardSelector>
  )
}
