// Icon types
export type IconType = {
  readonly color?: string
  readonly className?: string
}

// Country types
export type PacificCountry = {
  readonly id: string
  readonly name: string
  readonly customZoomLevel?: number
  // Area to open on, used instead of the bounds in the country data: [west, south, east, north].
  // West is greater than east when the area crosses the antimeridian.
  readonly customBounds?: readonly [number, number, number, number]
}

// Responsive types
export type ResponsiveState = {
  isMobileWidth: boolean
  isSmallerDesktopWidth: boolean
}

export type RatesOfChangeYear = {
  readonly id: string
  readonly value: string
}

export type DateType = 'start' | 'end'

export type HotspotRadioState = 'high' | 'moderate' | 'low'

export type DateSelectType = 'custom' | 'between' | 'before' | 'after'

export type DateSelectOptions = {
  readonly id: string
  readonly label: string
  readonly value: DateSelectType
}

export type TerminologyType = {
  readonly term: string
  readonly definition: string
}
