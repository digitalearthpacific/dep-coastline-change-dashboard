import { useCallback, useEffect, useRef, useState } from 'react'
import { Flex, IconButton, Popover, Text, Tooltip } from '@radix-ui/themes'
import { ChevronDownIcon, ChevronRightIcon } from '@radix-ui/react-icons'
import Map, {
  AttributionControl,
  Layer,
  NavigationControl,
  ScaleControl,
  Source,
} from 'react-map-gl/maplibre'
import type { MapRef } from 'react-map-gl/maplibre'
import type { StyleSpecification } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import proj4 from 'proj4'
import { BASE_MAPS, MAP_STYLE, NAVIGATION_CONTROL_STYLE } from '../library/constants'
import { getBaseMapStyle, findFirstLabelLayerId } from '../library/utils'
import type { MapStyleType } from '../library/types'
import useResponsive from '../hooks/useResponsive'
import RefreshIcon from '../assets/RefreshIcon'
import { LayersIcon } from '../assets/LayersIcon'
import mapStyles from '../components/MainMap/MainMap.module.scss'
import baseStyles from '../components/BaseMapPopup/BaseMapPopup.module.scss'
import legendStyles from '../components/MapLegend/MapLegend.module.scss'
import { carbonCatalog } from './catalog'
import styles from './CarbonDashboard.module.scss'

// MapLibre requests 256 px tiles one matrix level above the rounded display zoom.
const minZoom = 3.5
const mobilePadding = { top: 282, bottom: 76, left: 18, right: 45 }
const desktopPadding = { top: 24, bottom: 42, left: 324, right: 75 }

// Keep EPSG:3832 country extents continuous across 180°.
const pacific = proj4('+proj=merc +lon_0=150 +datum=WGS84 +units=m +no_defs +over')
function bounds([west, south, east, north]: number[]): [[number, number], [number, number]] {
  return [pacific.inverse([west, south]), pacific.inverse([east, north])]
}

const hasLabels = !!import.meta.env.COASTLINE_APP_MAP_TILER_API_KEY
const satellite = BASE_MAPS[0].styleUrl
const imagery: StyleSpecification = {
  version: 8,
  sources: {
    esri_world_imagery: {
      ...satellite.sources.esri_world_imagery,
      tiles: [...satellite.sources.esri_world_imagery.tiles],
    },
  },
  layers: [{ ...satellite.layers[0] }],
}

const ramp = [
  [0, '#ffffff'],
  [30, '#ffffcc'],
  [100, '#c2e699'],
  [200, '#78c679'],
  [300, '#004529'],
] as const
const unavailableColor = '#919191'
const rasterCredit = carbonCatalog.rasterCredit

export function CarbonMap({ year, extent }: { year: string; extent: number[] }) {
  const ref = useRef<MapRef>(null)
  const attributionInitialized = useRef(false)
  const { isMobileWidth } = useResponsive()
  const [base, setBase] = useState<MapStyleType>('satellite')
  const [label, setLabel] = useState<string>()
  const retry = useRef<number | undefined>(undefined)
  // Replace the raster source on year changes so old tiles cannot linger.
  const id = `carbon-${year}`
  const tiles = [
    `https://ows.staging.digitalearthpacific.io/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=dep_s2_agc&STYLE=carbon&FORMAT=image/png&TILEMATRIXSET=WholeWorld_WebMercator&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}&TIME=${year}-01-01`,
  ]
  const padding = isMobileWidth ? mobilePadding : desktopPadding
  const fit = useCallback(() => {
    const map = ref.current
    if (!map) return
    map.resize()
    const countryBounds = bounds(extent)
    // Fit wide island groups below the picker when this gives them more room.
    const beside = map.cameraForBounds(countryBounds, { padding })
    const below =
      !isMobileWidth &&
      map.cameraForBounds(countryBounds, { padding: { top: 275, bottom: 192, left: 24, right: 57 } })
    const camera = below && beside && (below.zoom ?? 0) > (beside.zoom ?? 0) ? below : beside
    if (camera) map.jumpTo(camera)
  }, [extent, padding, isMobileWidth])

  // MapLibre initialises asynchronously. Fit when the map attaches or the country fit changes.
  const setMap = useCallback(
    (map: MapRef | null) => {
      ref.current = map
      if (map) fit()
    },
    [fit],
  )

  useEffect(() => {
    return () => {
      window.clearTimeout(retry.current)
      retry.current = undefined
    }
  }, [year, extent])

  return (
    <>
      <div className={styles.map} role='region' aria-label='Aboveground carbon map'>
        <Map
          ref={setMap}
          style={MAP_STYLE}
          mapStyle={hasLabels ? getBaseMapStyle(base) : imagery}
          initialViewState={{ bounds: bounds(extent), fitBoundsOptions: { padding } }}
          minZoom={2}
          maxZoom={17}
          attributionControl={false}
          onRender={({ target }) => {
            // MapLibre opens compact attribution as soon as the first credits arrive.
            if (attributionInitialized.current) return
            const attribution = target
              .getContainer()
              .querySelector<HTMLDetailsElement>('.maplibregl-ctrl-attrib.maplibregl-compact')
            if (!attribution) return
            attributionInitialized.current = true
            if (attribution.open) attribution.querySelector('summary')?.click()
          }}
          onStyleData={({ target }) => {
            if (hasLabels && target.getStyle())
              setLabel(
                target.getLayer('place-labels') ? 'place-labels' : findFirstLabelLayerId(target),
              )
          }}
          onError={(event) => {
            console.error(event.error)
            if ('sourceId' in event && event.sourceId === id && retry.current === undefined) {
              // Coalesce tile failures into one retry per selection.
              retry.current = window.setTimeout(() => ref.current?.refreshTiles(id), 1000)
            }
          }}
        >
          <AttributionControl position='bottom-right' compact />
          <ScaleControl position='bottom-left' maxWidth={isMobileWidth ? 70 : 120} />
          <NavigationControl
            position='bottom-right'
            showCompass={false}
            style={NAVIGATION_CONTROL_STYLE}
          />
          {year && (
            <Source
              key={id}
              id={id}
              type='raster'
              tileSize={256}
              tiles={tiles}
              minzoom={4}
              maxzoom={14}
              attribution={`<a href="${rasterCredit.url}">${rasterCredit.label}</a>`}
            >
              <Layer
                id={id}
                type='raster'
                beforeId={label}
                minzoom={minZoom}
                paint={{ 'raster-opacity': 1, 'raster-fade-duration': 0 }}
              />
            </Source>
          )}
        </Map>
      </div>
      <div className={`${mapStyles.customMapTools} ${styles.controls}`}>
        <Tooltip content='Reset to country view' side='left'>
          <IconButton aria-label='Reset to country view' onClick={fit}>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
        {hasLabels && (
          <Popover.Root>
            <Popover.Trigger>
              <IconButton aria-label='Change basemap'>
                <LayersIcon />
              </IconButton>
            </Popover.Trigger>
            <Popover.Content side='left' size='1'>
              <Flex gap='2'>
                {BASE_MAPS.map(({ key, thumbnail, label }) => (
                  <Popover.Close key={key}>
                    <button
                      className={baseStyles.baseMapButton}
                      aria-pressed={key === base}
                      onClick={() => setBase(key)}
                    >
                      <img src={thumbnail} alt='' />
                      {label}
                    </button>
                  </Popover.Close>
                ))}
              </Flex>
            </Popover.Content>
          </Popover.Root>
        )}
      </div>
      {year && (
        <details
          open={!isMobileWidth}
          className={`${legendStyles.mapLegendContainer} ${styles.legend}`}
        >
          <summary>
            <Text size='2' weight='bold'>
              Legend
            </Text>
            <ChevronDownIcon className={styles.expandedChevron} aria-hidden='true' />
            <ChevronRightIcon className={styles.collapsedChevron} aria-hidden='true' />
          </summary>
          <Flex direction='column' gap={isMobileWidth ? '1' : '2'} mt='2'>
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
          </Flex>
        </details>
      )}
    </>
  )
}
