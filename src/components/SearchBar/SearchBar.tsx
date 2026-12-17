import { DropdownMenu } from '@radix-ui/themes'
import { useState, useEffect } from 'react'
import { DashboardSelector } from './DashboardSelector'
import styles from './SearchBar.module.scss'
import { SEARCHBAR_INITIAL_VALUE } from '../../library/constants'
import { useMapData } from '../../hooks/useGlobalContext'
import usePrevious from '../../hooks/usePrevious'
import { getNameByCountryCode } from '../../library/utils'
import type { ContiguousHotspotProperties, CountryGeoJSONFeature } from '../../library/types'

export const SearchBar = ({
  handleHotspotDataChange,
  setShowAlert,
}: {
  handleHotspotDataChange: (hotspotData: ContiguousHotspotProperties | null) => void
  setShowAlert: (value: boolean) => void
}) => {
  const { selectedCountryFeature, countryApiData, updateCountrySelectAndSearchParam } = useMapData()
  const [dropdownValue, setDropdownValue] = useState<string>(SEARCHBAR_INITIAL_VALUE)
  const previousSelectedCountry = usePrevious(selectedCountryFeature)

  // Sync local dropdown value with global selected country
  useEffect(() => {
    if (selectedCountryFeature) {
      setDropdownValue(getNameByCountryCode(selectedCountryFeature))
    } else {
      setDropdownValue(SEARCHBAR_INITIAL_VALUE)
    }
  }, [selectedCountryFeature])

  const handleSelectCountry = (country: CountryGeoJSONFeature) => {
    const countryName = getNameByCountryCode(country)

    setDropdownValue(countryName)
    handleHotspotDataChange(null)
    updateCountrySelectAndSearchParam(country)

    if (previousSelectedCountry === null) {
      setShowAlert(true)
    }
  }

  return (
    <DashboardSelector active='/' className={styles.coastline} countryLabel={dropdownValue}>
      <DropdownMenu.RadioGroup
        value={dropdownValue}
        aria-label='Select a location to explore coastline changes'
      >
        {countryApiData.map((country) => {
          const name = getNameByCountryCode(country)
          return (
            <DropdownMenu.RadioItem
              key={country.properties.id}
              value={name}
              onSelect={() => handleSelectCountry(country)}
            >
              {name}
            </DropdownMenu.RadioItem>
          )
        })}
      </DropdownMenu.RadioGroup>
    </DashboardSelector>
  )
}
