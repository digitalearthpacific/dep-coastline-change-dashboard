import { useEffect, useState } from 'react'
import { ChevronDownIcon, ChevronRightIcon, Cross1Icon } from '@radix-ui/react-icons'
import { Flex, IconButton, Text, Tooltip } from '@radix-ui/themes'
import clsx from 'clsx'
import { AttributionControl, NavigationControl, ScaleControl, useMap } from 'react-map-gl/maplibre'
import EnterFullScreenIcon from '../assets/fullscreen.svg'
import ExitFullScreenIcon from '../assets/fullscreen-exit.svg'
import { StraightenRoundedIcon } from '../assets/StraightenRoundedIcon'
import popupStyles from '../components/BaseMapPopup/BaseMapPopup.module.scss'
import legendStyles from '../components/MapLegend/MapLegend.module.scss'
import mapStyles from '../components/MainMap/MainMap.module.scss'
import { BASE_MAPS, getScaleControlStyle, NAVIGATION_CONTROL_STYLE } from '../library/constants'
import type { MapStyleType } from '../library/types'
import styles from './CarbonDashboard.module.scss'

export function MapControls({ mobile, hasLegend }: { mobile: boolean; hasLegend: boolean }) {
  const { current: map } = useMap()

  useEffect(() => {
    // MapLibre otherwise opens compact attribution when the first credits arrive.
    const attribution = map
      ?.getContainer()
      .querySelector<HTMLDetailsElement>('.maplibregl-ctrl-attrib')
    if (!attribution) return
    attribution.classList.add('maplibregl-compact')
    attribution.classList.remove('maplibregl-compact-show')
    attribution.open = false
  }, [map])

  useEffect(() => {
    // Keep the shared zoom tooltips when the controls move between corners.
    map
      ?.getContainer()
      .querySelectorAll('.maplibregl-ctrl-zoom-in, .maplibregl-ctrl-zoom-out')
      .forEach((button) => button.removeAttribute('title'))
  }, [map, mobile])

  return (
    <>
      <AttributionControl position='bottom-right' compact />
      <ScaleControl position='bottom-left' maxWidth={120} style={getScaleControlStyle(hasLegend)} />
      <NavigationControl
        key={mobile ? 'mobile' : 'desktop'}
        position={mobile ? 'top-right' : 'bottom-right'}
        showCompass={false}
        style={NAVIGATION_CONTROL_STYLE}
      />
    </>
  )
}

export function BaseMapPopup({
  baseMap,
  onClose,
  onBaseMapSelection,
}: {
  baseMap: MapStyleType
  onClose: () => void
  onBaseMapSelection: (key: MapStyleType) => void
}) {
  return (
    <div
      className={clsx(popupStyles.popupContainer, styles.basemaps)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
    >
      <Flex gap='2' direction='column'>
        <div className={popupStyles.popupTitle}>Basemaps</div>
        <Flex gap='2'>
          {BASE_MAPS.map((bm) => (
            <button
              key={bm.key}
              autoFocus={baseMap === bm.key}
              aria-pressed={baseMap === bm.key}
              aria-label={`Select ${bm.label} basemap`}
              className={clsx(popupStyles.baseMapButton, {
                [popupStyles.selected]: baseMap === bm.key,
              })}
              onClick={() => onBaseMapSelection(bm.key)}
            >
              <img src={bm.thumbnail} alt={bm.label} />
              <div>{bm.label}</div>
            </button>
          ))}
        </Flex>
      </Flex>
    </div>
  )
}

const ramp = [
  [0, '#ffffff'],
  [30, '#ffffcc'],
  [100, '#c2e699'],
  [200, '#78c679'],
  [300, '#004529'],
] as const
const unavailableColor = '#919191'

export function CarbonLegend({ defaultExpanded }: { defaultExpanded: boolean }) {
  const [expanded, setExpanded] = useState(defaultExpanded)

  return (
    <div className={clsx(legendStyles.mapLegendContainer, styles.legend)}>
      <Flex direction='column' gap='2'>
        <button
          type='button'
          className={styles.toggle}
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          <Text size='2' weight='bold'>
            Legend
          </Text>
          {expanded ? <ChevronDownIcon /> : <ChevronRightIcon />}
        </button>
        {expanded && (
          <>
            <Text size='1' weight='bold'>
              Carbon density (t C/ha)
            </Text>
            <div>
              <div
                className={styles.gradient}
                style={{
                  background: `linear-gradient(to right, ${ramp.map(([value, color]) => `${color} ${value / 3}%`).join(', ')})`,
                }}
              />
              <div className={styles.ticks}>
                <Text size='1'>0</Text>
                <Text size='1'>100</Text>
                <Text size='1'>200</Text>
                <Text size='1'>300+</Text>
              </div>
            </div>
            <Flex align='center' gap='2'>
              <span
                className={styles.unavailableSwatch}
                style={{ backgroundColor: unavailableColor }}
                aria-hidden='true'
              />
              <Text size='1'>Unavailable</Text>
            </Flex>
          </>
        )}
      </Flex>
    </div>
  )
}

export function MeasureButton({
  measuring,
  onClick,
  disabled,
}: {
  measuring: boolean
  onClick: () => void
  disabled: boolean
}) {
  return (
    <Tooltip content={measuring ? 'Stop Measuring' : 'Measure'} side='left'>
      <IconButton
        disabled={disabled}
        onClick={onClick}
        aria-label='Measure'
        aria-pressed={measuring}
      >
        <StraightenRoundedIcon className={measuring ? mapStyles.activeButton : undefined} />
      </IconButton>
    </Tooltip>
  )
}

export function ExitFullscreenButton({ onClick }: { onClick: () => void }) {
  return (
    <div className={mapStyles.exitFullscreenContainer}>
      <Tooltip content='Exit Fullscreen' side='left'>
        <IconButton onClick={onClick} aria-label='Exit Fullscreen' radius='full'>
          <Cross1Icon />
        </IconButton>
      </Tooltip>
    </div>
  )
}

export function FullscreenButton({
  isFullscreen,
  onFullscreenChange,
}: {
  isFullscreen: boolean
  onFullscreenChange: (fullscreen: boolean) => void
}) {
  const fullscreenLabel = isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'
  return (
    <Tooltip content={fullscreenLabel} side='left'>
      <IconButton onClick={() => onFullscreenChange(!isFullscreen)} aria-label={fullscreenLabel}>
        <img src={isFullscreen ? ExitFullScreenIcon : EnterFullScreenIcon} alt='' />
      </IconButton>
    </Tooltip>
  )
}
