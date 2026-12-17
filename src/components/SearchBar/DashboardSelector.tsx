import { Button, DropdownMenu } from '@radix-ui/themes'
import clsx from 'clsx'
import type { ReactNode } from 'react'
import logo from '../../assets/DEP-logo.jpg'
import styles from './SearchBar.module.scss'

const dashboards = {
  '/': 'Coastline change',
  '/carbon/': 'Aboveground carbon',
}

function Selector({
  label,
  value,
  children,
}: {
  label: string
  value: string
  children: ReactNode
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger>
        <Button className={styles.dropdownButton}>
          <span>{label}</span>
          <span>{value}</span>
          <DropdownMenu.TriggerIcon />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content align='start' className={styles.dropdownContent}>
        {children}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  )
}

export function DashboardSelector({
  active,
  className,
  countryLabel,
  children,
}: {
  active: keyof typeof dashboards
  className: string
  countryLabel: string
  children: ReactNode
}) {
  return (
    <nav aria-label='DEP dashboards' className={clsx(styles.searchBar, className)}>
      <img src={logo} alt='Digital Earth Pacific' width={145} />
      <div className={clsx(styles.searchInput, 'hide-on-export')}>
        <Selector label='Select dashboard' value={dashboards[active]}>
          <DropdownMenu.RadioGroup
            value={active}
            onValueChange={(path) => {
              if (path !== active) window.location.assign(path)
            }}
          >
            {Object.entries(dashboards).map(([path, label]) => (
              <DropdownMenu.RadioItem key={path} value={path}>
                {label}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </Selector>
        <Selector label='Select country' value={countryLabel}>
          {children}
        </Selector>
      </div>
    </nav>
  )
}
