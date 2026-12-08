import { useEffect, useRef, useState } from 'react'
import { Flex, IconButton, Text, Tooltip } from '@radix-ui/themes'
import { ChevronDownIcon, ChevronRightIcon } from '@radix-ui/react-icons'
import 'maplibre-gl/dist/maplibre-gl.css'
import Map from 'ol/Map.js'
import View from 'ol/View.js'
import { ScaleLine } from 'ol/control.js'
import { intersects } from 'ol/extent.js'
import GeoJSON from 'ol/format/GeoJSON.js'
import { zoomByDelta } from 'ol/interaction/Interaction.js'
import VectorLayer from 'ol/layer/Vector.js'
import WebGLTileLayer from 'ol/layer/WebGLTile.js'
import type { Style } from 'ol/layer/WebGLTile.js'
import { register } from 'ol/proj/proj4.js'
import GeoTIFF from 'ol/source/GeoTIFF.js'
import VectorSource from 'ol/source/Vector.js'
import { unByKey } from 'ol/Observable.js'
import proj4 from 'proj4'
import RefreshIcon from '../assets/RefreshIcon'
import mapStyles from '../components/MainMap/MainMap.module.scss'
import legendStyles from '../components/MapLegend/MapLegend.module.scss'
import { carbonCatalog, landBoundaryUrl } from './catalog'
import type { CarbonTile, LandBoundary } from './catalog'
import styles from './CarbonDashboard.module.scss'

const projection = 'EPSG:3832'
proj4.defs(projection, '+proj=merc +lon_0=150 +datum=WGS84 +units=m +no_defs')
register(proj4)

const ramp = [
  [0, '#ffffff'],
  [30, '#ffffcc'],
  [100, '#c2e699'],
  [200, '#78c679'],
  [300, '#004529'],
] as const
const unavailableColor = '#919191'
const boundaryCredit = carbonCatalog.boundarySource.credit
const rasterCredit = carbonCatalog.rasterCredit
const colorStyle: Style = {
  color: [
    'match',
    ['band', 2],
    0,
    'transparent',
    255,
    'transparent',
    7,
    '#ffffff',
    5,
    'transparent',
    4,
    ['interpolate', ['linear'], ['band', 1], ...ramp.flat()],
    unavailableColor,
  ],
}

export function CarbonMap({
  tiles,
  boundary,
}: {
  tiles?: readonly CarbonTile[]
  boundary: LandBoundary
}) {
  const target = useRef<HTMLDivElement>(null)
  const mapRef = useRef<Map | null>(null)
  const [hasRasterError, setHasRasterError] = useState(false)

  const zoom = (delta: number) => {
    const view = mapRef.current?.getView()
    if (view) zoomByDelta(view, delta)
  }

  useEffect(() => {
    if (!target.current) return
    const map = new Map({
      target: target.current,
      view: new View({ projection, maxResolution: 50000, minResolution: 5 }),
      controls: [new ScaleLine({ className: styles.scale, maxWidth: 120 })],
      maxTilesLoading: 10,
    })
    mapRef.current = map

    return () => {
      mapRef.current = null
      map.dispose()
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const source = new VectorSource({
      url: landBoundaryUrl(boundary.file),
      format: new GeoJSON(),
      wrapX: false,
    })
    const outline = new VectorLayer({
      source,
      zIndex: 1,
      style: {
        'stroke-color': getComputedStyle(document.documentElement)
          .getPropertyValue('--blue-9')
          .trim(),
        'stroke-width': 1,
      },
    })
    map.addLayer(outline)
    fitCountry(map, boundary)

    return () => {
      map.removeLayer(outline)
      outline.dispose()
      source.dispose()
    }
  }, [boundary])

  useEffect(() => {
    setHasRasterError(false)
    const map = mapRef.current
    if (!map || !tiles) return
    const request = new AbortController()
    const loader = (url: string, headers: HeadersInit, signal: AbortSignal) =>
      fetch(url, { headers, signal: AbortSignal.any([signal, request.signal]) })
    const entries = tiles.map((tile) => {
      const source = new GeoTIFF({
        projection,
        normalize: false,
        interpolate: false,
        wrapX: false,
        transition: 0,
        sourceOptions: { allowFullFile: false, maxRanges: 0, blockSize: 65536, cacheSize: 16 },
        sources: [tile.carbon, tile.status].map((path) => ({
          url: new URL(path, carbonCatalog.rasterBaseUrl).href,
          loader,
        })),
      })
      return { extent: tile.extent, source }
    })

    const layer = new WebGLTileLayer({
      cacheSize: 256,
      sources: (viewport) =>
        entries.filter((entry) => intersects(viewport, entry.extent)).map((entry) => entry.source),
      style: colorStyle,
    })
    const keys = entries.flatMap(({ source }) => [
      source.on('change', () => {
        if (!request.signal.aborted && source.getState() === 'error') setHasRasterError(true)
      }),
      source.on('tileloaderror', () => {
        if (!request.signal.aborted) setHasRasterError(true)
      }),
    ])
    map.addLayer(layer)

    return () => {
      request.abort()
      unByKey(keys)
      map.removeLayer(layer)
      layer.dispose()
      for (const { source } of entries) source.dispose()
    }
  }, [tiles])

  return (
    <>
      <div
        ref={target}
        role='region'
        aria-label='Aboveground carbon map'
        tabIndex={0}
        className={styles.map}
      />
      <div className={`${mapStyles.customMapTools} ${styles.controls}`}>
        <div className={`maplibregl-ctrl maplibregl-ctrl-group ${styles.zoomControls}`}>
          <Tooltip content='Zoom In' side='left'>
            <button
              type='button'
              className='maplibregl-ctrl-zoom-in'
              aria-label='Zoom in'
              onClick={() => zoom(1)}
            >
              <span className='maplibregl-ctrl-icon' aria-hidden='true' />
            </button>
          </Tooltip>
          <Tooltip content='Zoom Out' side='left'>
            <button
              type='button'
              className='maplibregl-ctrl-zoom-out'
              aria-label='Zoom out'
              onClick={() => zoom(-1)}
            >
              <span className='maplibregl-ctrl-icon' aria-hidden='true' />
            </button>
          </Tooltip>
        </div>
        <Tooltip content='Reset to country view' side='left'>
          <IconButton
            aria-label='Reset to country view'
            onClick={() => {
              if (mapRef.current) fitCountry(mapRef.current, boundary)
            }}
          >
            <RefreshIcon />
          </IconButton>
        </Tooltip>
      </div>
      <div className={`maplibregl-ctrl-bottom-right ${styles.attribution}`}>
        <details className='maplibregl-ctrl maplibregl-ctrl-attrib maplibregl-compact'>
          <summary
            className='maplibregl-ctrl-attrib-button'
            aria-label='Toggle attribution'
            title='Toggle attribution'
          />
          <div className='maplibregl-ctrl-attrib-inner'>
            {tiles && (
              <>
                <a href={rasterCredit.url}>{rasterCredit.label}</a>
                {' · '}
              </>
            )}
            <a href={boundaryCredit.url}>{boundaryCredit.label}</a>
          </div>
        </details>
      </div>
      {tiles && hasRasterError && (
        <p role='status' className={styles.mapStatus}>
          Some carbon tiles could not load.
        </p>
      )}
      {tiles && (
        <details open className={`${legendStyles.mapLegendContainer} ${styles.legend}`}>
          <summary>
            <Text size='2' weight='bold'>
              Legend
            </Text>
            <ChevronDownIcon className={styles.expandedChevron} aria-hidden='true' />
            <ChevronRightIcon className={styles.collapsedChevron} aria-hidden='true' />
          </summary>
          <Flex direction='column' gap='2' mt='2'>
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

function fitCountry(map: Map, boundary: LandBoundary) {
  const view = map.getView()
  const target = map.getTargetElement()
  if (!target) return
  const frame = target.getBoundingClientRect()
  const overlayBounds = (selector: string) =>
    target.parentElement?.querySelector(selector)?.getBoundingClientRect()
  const navigation = overlayBounds(`.${styles.navigation}`)
  const controls = overlayBounds(`.${styles.controls}`)
  const legend = overlayBounds(`.${styles.legend}`)
  let padding = [24, 24, 42, 24]
  if (navigation && controls) {
    const right = Math.max(24, frame.right - controls.left + 12)
    const left = Math.max(navigation.right, legend?.right ?? 0) - frame.left + 12
    const top = navigation.bottom - frame.top + 12
    const bottom = legend ? Math.max(42, frame.bottom - legend.top + 12) : 42
    const [minX, minY, maxX, maxY] = boundary.extent
    const resolution = ([t, r, b, l]: number[]) => {
      const width = frame.width - l - r
      const height = frame.height - t - b
      return width >= 48 && height >= 48
        ? Math.max((maxX - minX) / width, (maxY - minY) / height)
        : Infinity
    }
    // Fit beside or below the picker so small, widely spread islands stay visible.
    const beside = [24, right, 42, left]
    const below = [top, controls.bottom > frame.top + top ? right : 24, bottom, 24]
    const fit = resolution(beside) < resolution(below) ? beside : below
    if (
      Number.isFinite(resolution(fit)) &&
      (!legend || resolution(fit) <= 2 * resolution(padding))
    ) {
      padding = fit
    }
  }
  view.cancelAnimations()
  view.fit(boundary.extent, { padding })
}
