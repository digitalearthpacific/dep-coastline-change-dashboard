import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Button, Flex, IconButton, Text, Tooltip } from '@radix-ui/themes'
import { bbox } from '@turf/bbox'
import { ChevronLeftIcon, ChevronRightIcon } from '@radix-ui/react-icons'
import Map, { Layer, Source, useMap } from 'react-map-gl/maplibre'
import type { MapRef } from 'react-map-gl/maplibre'
import type { MapStyleType } from '../library/types'
import 'maplibre-gl/dist/maplibre-gl.css'
import { LayersIcon } from '../assets/LayersIcon'
import RefreshIcon from '../assets/RefreshIcon'
import { MAP_STYLE } from '../library/constants'
import { getBaseMapStyle } from '../library/utils'
import useCarbonResponsive, { isMobileViewport } from './useCarbonResponsive'
import { useMeasurement } from './useMeasurement'
import mapStyles from '../components/MainMap/MainMap.module.scss'
import {
  BaseMapPopup,
  CarbonLegend,
  ExitFullscreenButton,
  FullscreenButton,
  MapControls,
  MeasureButton,
} from './CarbonMapControls'
import { bounds, rasterCredit } from './carbonData'
import type { Area, Drawing } from './areaGeometry'
import styles from './CarbonDashboard.module.scss'

// MapLibre requests 256 px tiles one matrix level above the rounded display zoom.
const minZoom = 3.5
const carbonOpacity = 0.85
const desktopPadding = { top: 24, bottom: 42, left: 324, right: 75 }

// Fit below the legend in portrait and beside it on short landscape screens.
function mobileMapPadding() {
  const bottom = window.innerHeight * 0.15 + 38
  return window.matchMedia('(orientation: landscape) and (max-height: 480px)').matches
    ? { top: 10, bottom, left: 160, right: 96 }
    : { top: 62, bottom, left: 16, right: 56 }
}

// Without a MapTiler key, keep Esri imagery and omit the label requests.
const satelliteOnly = import.meta.env.COASTLINE_APP_MAP_TILER_API_KEY
  ? undefined
  : structuredClone(getBaseMapStyle('satellite'))
if (satelliteOnly && typeof satelliteOnly !== 'string') {
  delete satelliteOnly.sources.maptiler_labels
  satelliteOnly.layers = satelliteOnly.layers.filter((layer) => layer.type === 'raster')
}

const AreaDrawing = lazy(() => import('./AreaDrawing'))

function SelectedArea({ area, visible, year }: { area: Area; visible: boolean; year: string }) {
  const { current: map } = useMap()
  useEffect(() => {
    if (!area.imported || !map) return
    const [west, south, east, north] = bbox(area.polygon)
    const camera = map.cameraForBounds(
      [
        [west, south],
        [east, north],
      ],
      {
        padding: isMobileViewport()
          ? mobileMapPadding()
          : { top: 295, bottom: 165, left: 28, right: 72 },
        maxZoom: 15,
      },
    )
    if (camera) map.jumpTo(camera)
  }, [area, map])

  if (!visible) return null
  return (
    <Source key={year} id='selected-area' type='geojson' data={area.polygon}>
      <Layer id='area-fill' type='fill' paint={{ 'fill-color': '#68c12b', 'fill-opacity': 0.15 }} />
      <Layer id='area-casing' type='line' paint={{ 'line-color': '#fff', 'line-width': 6 }} />
      <Layer id='area-outline' type='line' paint={{ 'line-color': '#286211', 'line-width': 3 }} />
    </Source>
  )
}

type MapProps = {
  isFullscreen: boolean
  onFullscreenChange: (fullscreen: boolean) => void
  year: string
  leftYear?: string
  extent: number[]
  area?: Area
  custom: boolean
  drawing?: Drawing
  onFinish: (result?: Area | string) => void
}

export function CarbonMap({
  isFullscreen,
  onFullscreenChange,
  year,
  leftYear,
  extent,
  area,
  custom,
  drawing,
  onFinish,
}: MapProps) {
  const ref = useRef<MapRef>(null)
  const { isMeasuring, toggleMeasurement, stopMeasurement } = useMeasurement(ref)
  const divider = useRef<HTMLInputElement>(null)
  const { isMobileWidth } = useCarbonResponsive()
  const [baseMap, setBaseMap] = useState<MapStyleType>('satellite')
  const [showBasemaps, setShowBasemaps] = useState(false)
  const [beforeId, setBeforeId] = useState<string>()
  const mapYears = [leftYear, year].filter(Boolean)
  const retries = useRef<Record<string, number>>({})

  useEffect(() => {
    if (drawing) stopMeasurement()
  }, [drawing, stopMeasurement])

  const fit = useCallback(() => {
    const map = ref.current
    if (!map) return
    map.resize()
    // Read padding at fit time. Crossing the breakpoint must not restart a fit.
    const mobile = isMobileViewport()
    const padding = mobile ? mobileMapPadding() : desktopPadding
    const countryBounds = bounds(extent)
    // Fit wide island groups below the picker when this gives them more room.
    const beside = map.cameraForBounds(countryBounds, { padding })
    const below =
      !mobile &&
      map.cameraForBounds(countryBounds, {
        padding: { top: 275, bottom: 192, left: 24, right: 57 },
      })
    const camera = below && (!beside || (below.zoom ?? 0) > (beside.zoom ?? 0)) ? below : beside
    if (camera) map.jumpTo(camera)
  }, [extent])

  useEffect(() => {
    if (!isMobileWidth || custom || isMeasuring || isFullscreen) return
    const orientation = window.matchMedia('(orientation: landscape)')
    orientation.addEventListener('change', fit)
    return () => orientation.removeEventListener('change', fit)
  }, [isMobileWidth, custom, isMeasuring, isFullscreen, fit])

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
      Object.values(retries.current).forEach(window.clearTimeout)
      retries.current = {}
    }
  }, [year, leftYear, extent, baseMap])

  return (
    <>
      <div className={styles.map} role='region' aria-label='Aboveground carbon map'>
        <Map
          ref={setMap}
          style={MAP_STYLE}
          mapStyle={satelliteOnly ?? getBaseMapStyle(baseMap)}
          styleDiffing={false}
          initialViewState={{
            bounds: bounds(extent),
            fitBoundsOptions: { padding: isMobileWidth ? mobileMapPadding() : desktopPadding },
          }}
          minZoom={2}
          maxZoom={17}
          attributionControl={false}
          canvasContextAttributes={{ preserveDrawingBuffer: true }}
          onStyleData={({ target }) => {
            // Keep both rasters below transport, buildings, boundaries and labels.
            const overlay = target
              .getStyle()
              ?.layers.find(
                (layer) =>
                  layer.type === 'symbol' ||
                  ('source-layer' in layer &&
                    ['aeroway', 'transportation', 'building', 'boundary'].includes(
                      layer['source-layer'] ?? '',
                    )),
              )
            setBeforeId(overlay?.id)
          }}
          onError={(event) => {
            console.error(event.error)
            if (!('sourceId' in event) || typeof event.sourceId !== 'string') return
            const id = event.sourceId
            if (!retries.current[id] && mapYears.some((value) => id === `carbon-${value}`)) {
              retries.current[id] = window.setTimeout(() => ref.current?.refreshTiles(id), 1000)
            }
          }}
        >
          <MapControls mobile={isMobileWidth} hasLegend={!!year} />
          {mapYears.map((value) => {
            // Key by year so changing one side only replaces its own WMTS source.
            const id = `carbon-${value}`
            const tiles = [
              `https://ows.prod.digitalearthpacific.io/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=dep_s2_agc&STYLE=carbon&FORMAT=image/png&TILEMATRIXSET=WholeWorld_WebMercator&TILEMATRIX={z}&TILECOL={x}&TILEROW={y}&TIME=${value}-01-01`,
            ]
            return (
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
                {/* Insert the raster between the clip and reset layers, beneath shared overlays. */}
                {leftYear && (
                  <Layer
                    type='custom'
                    id={`clip-${id}`}
                    beforeId={beforeId}
                    render={(gl) => {
                      // Clip each raster separately so transparent pixels reveal the basemap.
                      const width = gl.drawingBufferWidth
                      const split = Math.round(
                        (width * (divider.current?.valueAsNumber ?? 50)) / 100,
                      )
                      const left = value === leftYear
                      gl.enable(gl.SCISSOR_TEST)
                      gl.scissor(
                        left ? 0 : split,
                        0,
                        left ? split : width - split,
                        gl.drawingBufferHeight,
                      )
                    }}
                  />
                )}
                {leftYear && (
                  <Layer
                    type='custom'
                    id={`end-${id}`}
                    beforeId={beforeId}
                    render={(gl) => gl.disable(gl.SCISSOR_TEST)}
                  />
                )}
                <Layer
                  id={id}
                  type='raster'
                  beforeId={leftYear ? `end-${id}` : beforeId}
                  minzoom={minZoom}
                  paint={{ 'raster-opacity': carbonOpacity, 'raster-fade-duration': 0 }}
                />
              </Source>
            )
          })}
          {area && <SelectedArea area={area} visible={custom && !drawing} year={year} />}
          {drawing && !isMeasuring && (
            <Suspense fallback={null}>
              <AreaDrawing tool={drawing} onFinish={onFinish} />
            </Suspense>
          )}
        </Map>
        {leftYear && (
          <div className={styles.curtain}>
            <input
              ref={divider}
              type='range'
              aria-label='Comparison divider'
              style={drawing || isMeasuring ? { height: 44 } : undefined}
              defaultValue={50}
              step={0.1}
              onInput={({ currentTarget }) => {
                currentTarget.parentElement?.style.setProperty('--split', `${currentTarget.value}%`)
                ref.current?.triggerRepaint()
              }}
            />
            <span className='hide-on-export' aria-hidden='true'>
              <ChevronLeftIcon />
              <ChevronRightIcon />
            </span>
          </div>
        )}
      </div>
      {drawing && isMobileWidth && (
        <Flex className={styles.drawing} align='center' gap='2' p='3'>
          <Text size='2'>
            {drawing === 'polygon'
              ? 'Tap points, then tap the first point to finish.'
              : 'Tap two opposite corners.'}
          </Text>
          <Button variant='outline' autoFocus onClick={() => onFinish()}>
            Cancel
          </Button>
        </Flex>
      )}
      {isFullscreen && !isMobileWidth && (
        <ExitFullscreenButton onClick={() => onFullscreenChange(false)} />
      )}
      <div className={`${mapStyles.customMapTools} ${styles.controls} hide-on-export`}>
        <MeasureButton measuring={isMeasuring} onClick={toggleMeasurement} disabled={!!drawing} />
        <Tooltip content='Reset to country view' side='left'>
          <IconButton onClick={fit} aria-label='Reset to country view'>
            <RefreshIcon />
          </IconButton>
        </Tooltip>
        {!satelliteOnly && (
          <Tooltip content='Change basemap' side='left'>
            <IconButton
              onClick={() => setShowBasemaps(!showBasemaps)}
              aria-expanded={showBasemaps}
              aria-label='Change basemap'
              disabled={!!drawing}
            >
              <LayersIcon className={showBasemaps ? mapStyles.activeButton : undefined} />
            </IconButton>
          </Tooltip>
        )}
        <FullscreenButton isFullscreen={isFullscreen} onFullscreenChange={onFullscreenChange} />
        {showBasemaps && (
          <BaseMapPopup
            baseMap={baseMap}
            onClose={() => setShowBasemaps(false)}
            onBaseMapSelection={(key) => {
              stopMeasurement()
              setBaseMap(key)
              setShowBasemaps(false)
            }}
          />
        )}
      </div>
      {showBasemaps && (
        <div className={mapStyles.popupBackdrop} onClick={() => setShowBasemaps(false)} />
      )}
      {year && <CarbonLegend defaultExpanded={!isMobileWidth} />}
    </>
  )
}
