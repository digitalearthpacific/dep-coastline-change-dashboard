import { Button, DropdownMenu, Text } from '@radix-ui/themes'
import clsx from 'clsx'
import { useId } from 'react'
import logo from '../../assets/DEP-logo.jpg'
import styles from './SearchBar.module.scss'

const products = {
  coastline: 'Coastline change',
  carbon: 'Aboveground carbon',
}

export const DashboardNavigation = ({
  product,
  otherProductHref,
  countries,
  country,
  countryLabel,
  onCountryChange,
  className,
}: {
  product: keyof typeof products
  otherProductHref: string
  countries: readonly { id: string; name: string }[]
  country: string
  countryLabel: string
  onCountryChange: (id: string) => void
  className?: string
}) => {
  const id = useId()
  return (
    <nav aria-label='DEP dashboards' className={clsx(styles.searchBar, className)}>
      <img src={logo} alt='Digital Earth Pacific' className={styles.logo} />
      <div className={clsx(styles.searchInput, 'hide-on-export')}>
        <Text id={`${id}-product-label`} size='2'>
          Select product
        </Text>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            <Button
              className={styles.dropdownButton}
              aria-labelledby={`${id}-product-label ${id}-product-value`}
            >
              <span id={`${id}-product-value`}>{products[product]}</span>
              <DropdownMenu.TriggerIcon />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align='start' className={styles.dropdownContent}>
            <DropdownMenu.RadioGroup
              value={product}
              onValueChange={(next) => {
                if (next !== product) window.location.assign(otherProductHref)
              }}
            >
              {Object.entries(products).map(([value, name]) => (
                <DropdownMenu.RadioItem key={value} value={value}>
                  {name}
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
        <Text id={`${id}-country-label`} size='2'>
          Select country
        </Text>
        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            <Button
              className={styles.dropdownButton}
              aria-labelledby={`${id}-country-label ${id}-country-value`}
            >
              <span id={`${id}-country-value`}>{countryLabel}</span>
              <DropdownMenu.TriggerIcon />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align='start' className={styles.dropdownContent}>
            <DropdownMenu.RadioGroup value={country} onValueChange={onCountryChange}>
              {countries.map(({ id: code, name }) => (
                <DropdownMenu.RadioItem key={code} value={code}>
                  {name}
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </div>
    </nav>
  )
}
