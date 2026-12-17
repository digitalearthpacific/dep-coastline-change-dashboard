import { useCallback, useEffect, useRef, useState } from 'react'
import type { MapRef } from 'react-map-gl/maplibre'
import { MaplibreMeasureControl } from '@watergis/maplibre-gl-terradraw'
import '@watergis/maplibre-gl-terradraw/dist/maplibre-gl-terradraw.css'

export function useMeasurement(mapRef: React.RefObject<MapRef | null>) {
  const [isMeasuring, setIsMeasuring] = useState(false)
  const cleanup = useRef<() => void>(null)

  useEffect(() => () => cleanup.current?.(), [])

  // Terra Draw must detach while the current basemap's sources still exist.
  const stopMeasurement = useCallback(() => {
    cleanup.current?.()
    cleanup.current = null
    setIsMeasuring(false)
  }, [])

  function toggleMeasurement() {
    if (isMeasuring) return stopMeasurement()
    const map = mapRef.current?.getMap()
    if (!map) return

    // Each activation registers listeners. Remove the control and its labels together.
    const doubleClick = map.doubleClickZoom.isEnabled()
    const control = new MaplibreMeasureControl({
      modes: ['linestring'],
      open: false,
      measureUnitType: 'metric',
      distancePrecision: 2,
      forceDistanceUnit: 'auto',
      areaPrecision: 2,
      forceAreaUnit: 'auto',
      computeElevation: true,
      adapterOptions: { prefixId: 'measure-draw' },
    })
    const start = () => {
      map.addControl(control, 'bottom-right')
      control.activate()
      control.getTerraDrawInstance().setMode('linestring')
    }
    if (map.getStyle()?.layers.length) start()
    else map.once('style.load', start)
    cleanup.current = () => {
      map.off('style.load', start)
      if (!map.hasControl(control)) return
      map.removeControl(control)
      if (doubleClick) map.doubleClickZoom.enable()
    }
    setIsMeasuring(true)
  }

  return { isMeasuring, toggleMeasurement, stopMeasurement }
}
