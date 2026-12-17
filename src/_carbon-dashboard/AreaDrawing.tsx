import { useEffect, useState } from 'react'
import { Marker, useMap } from 'react-map-gl/maplibre'
import { getDefaultModeOptions, MaplibreTerradrawControl } from '@watergis/maplibre-gl-terradraw'
import { validateArea, type Area, type Drawing } from './areaGeometry'
import styles from './CarbonDashboard.module.scss'

// Terra Draw owns only the sketch. Completed polygons belong to the dashboard.
export default function AreaDrawing({
  tool,
  onFinish,
}: {
  tool: Drawing
  onFinish: (result: Area | string) => void
}) {
  const { current: map } = useMap()
  const [startPoint, setStartPoint] = useState<number[]>()

  useEffect(() => {
    if (!map) return
    const doubleClick = map.getMap().doubleClickZoom.isEnabled()
    // Suppress the synthetic click that could land on the panel after the final tap.
    const preventClick = (event: TouchEvent) => event.preventDefault()
    const canvas = map.getCanvas()
    canvas.addEventListener('touchstart', preventClick, { passive: false })
    const mode = getDefaultModeOptions()[tool]
    // The plugin's polygon validator silently drops crossing vertices. Validate
    // the completed ring instead, so drawing and file import give the same feedback.
    mode.updateOptions({
      validation: () => ({ valid: true }),
      editable: false,
      pointerDistance: 14,
      styles: {
        fillColor: '#68c12b',
        fillOpacity: 0.15,
        outlineColor: '#286211',
        outlineWidth: 3,
        closingPointColor: '#286211',
      },
    })
    const control = new MaplibreTerradrawControl({
      modes: [tool],
      modeOptions: { [tool]: mode },
      adapterOptions: { prefixId: 'sketch', coordinatePrecision: 9 },
    })
    let draw: ReturnType<typeof control.getTerraDrawInstance>
    function finish(id: string | number) {
      const geometry = draw.getSnapshotFeature(id)?.geometry
      if (geometry?.type === 'Polygon') onFinish(validateArea(geometry.coordinates))
    }
    // Touch has no hover preview. Mark the first tap for either tool.
    function markStart(ids: (string | number)[], change: string) {
      if (change !== 'create') return
      const geometry = draw.getSnapshotFeature(ids[0])?.geometry
      if (geometry?.type === 'Polygon') setStartPoint(geometry.coordinates[0][0])
    }
    const start = () => {
      map.addControl(control)
      control.activate()
      map.getMap().addLayer(
        {
          id: 'sketch-casing',
          type: 'line',
          source: 'sketch-polygon',
          paint: { 'line-color': '#fff', 'line-width': 6 },
        },
        'sketch-polygon-outline',
      )
      draw = control.getTerraDrawInstance()
      draw.on('finish', finish)
      draw.on('change', markStart)
      draw.setMode(tool)
    }
    if (map.getStyle()?.layers.length) start()
    else map.once('style.load', start)
    return () => {
      canvas.removeEventListener('touchstart', preventClick)
      map.off('style.load', start)
      if (!map.hasControl(control)) return
      draw.off('finish', finish)
      draw.off('change', markStart)
      map.getMap().removeLayer('sketch-casing')
      map.removeControl(control)
      // The control switches to its default mode on removal, disabling double-click zoom.
      if (doubleClick) map.getMap().doubleClickZoom.enable()
    }
  }, [map, tool, onFinish])

  return startPoint ? (
    <Marker longitude={startPoint[0]} latitude={startPoint[1]} style={{ pointerEvents: 'none' }}>
      <div aria-hidden='true' className={styles.startPoint} />
    </Marker>
  ) : null
}
