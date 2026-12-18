import proj4 from 'proj4'

type Point = [number, number]
export type Drawing = 'polygon' | 'rectangle'
export type Area = {
  polygon: { type: 'Polygon'; coordinates: Point[][] }
  hectares: number
  imported: boolean
}

const equalArea = proj4('+proj=cea +lat_ts=0 +lon_0=0 +datum=WGS84 +units=m +over')

// Integrate along straight GeoJSON edges on the WGS 84 ellipsoid. In cylindrical
// equal area, x is linear in longitude. Simpson's rule accounts for curvature in y.
function squareMetres(ring: Point[]) {
  const origin = equalArea.forward(ring[0])[1]
  let sum = 0
  for (let i = 1; i < ring.length; i++) {
    const [x, y] = ring[i - 1]
    const [dx, dy] = [ring[i][0] - x, ring[i][1] - y]
    const steps = Math.max(1, Math.ceil(Math.abs(dy)))
    const north = (t: number) => equalArea.forward([0, y + (dy * t) / steps])[1] - origin
    const width = equalArea.forward([dx / steps, 0])[0]
    for (let j = 0; j < steps; j++) {
      sum += (width * (north(j) + 4 * north(j + 0.5) + north(j + 1))) / 6
    }
  }
  return Math.abs(sum)
}

function turn([x, y]: Point, [u, v]: Point, [a, b]: Point) {
  return (u - x) * (b - y) - (v - y) * (a - x)
}

// Non-adjacent segments must neither cross nor touch.
function intersects(ring: Point[]) {
  for (let i = 1; i < ring.length; i++) {
    const a = ring[i - 1],
      b = ring[i]
    for (let j = i + 2; j < ring.length; j++) {
      if (i === 1 && j === ring.length - 1) continue
      const c = ring[j - 1],
        d = ring[j]
      if (
        [0, 1].some(
          (k) =>
            Math.max(a[k], b[k]) < Math.min(c[k], d[k]) ||
            Math.max(c[k], d[k]) < Math.min(a[k], b[k]),
        )
      )
        continue
      if (turn(a, b, c) * turn(a, b, d) <= 0 && turn(c, d, a) * turn(c, d, b) <= 0) return true
    }
  }
  return false
}

const onePolygon = 'Select a GeoJSON file containing one polygon.'
const invalid = 'Select a closed polygon with at least three distinct vertices.'

export function validateArea(coordinates: unknown, imported = false): Area | string {
  if (!Array.isArray(coordinates) || !Array.isArray(coordinates[0])) return onePolygon
  if (coordinates.length > 1) return 'Choose a polygon without holes.'
  const points = coordinates[0]
  if (points.length < 4) return invalid
  if (points.length > 251) return 'Use at most 250 vertices.'
  const ring: Point[] = []
  for (const point of points) {
    if (
      !Array.isArray(point) ||
      point.length !== 2 ||
      !point.every(Number.isFinite) ||
      (imported && Math.abs(point[0]) > 180) ||
      Math.abs(point[1]) > 85.05112878
    )
      return 'Use WGS 84 longitude and latitude pairs within the map extent.'
    // MapLibre can return any world copy. Keep the whole ring near its first vertex.
    const [lng, lat] = point
    const anchor = ring[0]?.[0] ?? 0
    ring.push([lng + 360 * Math.round((anchor - lng) / 360), lat])
  }
  const [first, second] = ring
  const last = ring[ring.length - 1]
  if (last[0] !== first[0] || last[1] !== first[1]) return invalid
  const longitudes = ring.map((p) => p[0])
  if (Math.max(...longitudes) - Math.min(...longitudes) >= 180)
    return 'Select a smaller region with an unambiguous longitude range.'
  if (new Set(ring.slice(1).map((p) => p.join(','))).size !== ring.length - 1) return invalid
  if (intersects(ring)) return 'Polygon intersects itself.'
  if (ring.every((p) => turn(first, second, p) === 0)) return invalid
  const metres = squareMetres(ring)
  if (!Number.isFinite(metres) || metres <= 0) return invalid
  // Compare to 0.001 m² to absorb projection roundoff at the inclusive limit.
  if (Math.round(metres * 1000) > 100_000_000 * 1000) return 'Choose a smaller area.'
  return { polygon: { type: 'Polygon', coordinates: [ring] }, hectares: metres / 10_000, imported }
}

export async function importArea(file: File): Promise<Area | string> {
  if (!/\.(geojson|json)$/i.test(file.name)) return 'Choose a .geojson or .json file.'
  if (file.size > 1_000_000) return 'Choose a file up to 1 MB.'
  try {
    const data = JSON.parse(await file.text())
    const feature = data?.type === 'FeatureCollection' ? data.features?.[0] : data
    if (
      data?.type === 'FeatureCollection' &&
      (!Array.isArray(data.features) || data.features.length !== 1 || feature?.type !== 'Feature')
    )
      return onePolygon
    const geometry = feature?.type === 'Feature' ? feature.geometry : feature
    if (geometry?.type !== 'Polygon') return onePolygon
    if (
      [data, feature, geometry].some(
        (item) => item.crs && !/(CRS84|EPSG[:/]+4326)$/i.test(item.crs.properties?.name),
      )
    )
      return 'Use WGS 84 longitude and latitude coordinates.'
    return validateArea(geometry.coordinates, true)
  } catch {
    return 'Unable to read this file. Choose a valid GeoJSON polygon.'
  }
}
