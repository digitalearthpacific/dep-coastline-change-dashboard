import { useState, useEffect } from 'react'
import { DashboardNavigation } from './DashboardNavigation'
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
    <DashboardNavigation
      product='coastline'
      otherProductHref={`${import.meta.env.BASE_URL}carbon/`}
      countries={countryApiData.map((country) => ({
        id: country.properties.id,
        name: getNameByCountryCode(country),
      }))}
      country={selectedCountryFeature?.properties.id ?? ''}
      countryLabel={dropdownValue}
      onCountryChange={(id) => {
        const country = countryApiData.find((feature) => feature.properties.id === id)
        if (country) handleSelectCountry(country)
      }}
    />
  )
}
