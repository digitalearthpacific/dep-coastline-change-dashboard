import geotiffUrl from '../../node_modules/geotiff/dist-browser/geotiff.js?url'
import type { TypedArray } from 'geotiff'
import proj4 from 'proj4'
import type { Area } from './areaGeometry'
import { annualCounts, searchCarbon, type Summary } from './carbonData'

// Vite's default worker format needs GeoTIFF's single-file browser build with its decoders.
declare const GeoTIFF: typeof import('geotiff')
type Request = { area: Area; year: string }
type CarbonTile = { id: string; extent: number[]; carbon: string; status: string }
type Totals = { assessed: number; stock: number }
const tooComplex = new Error('Area too complex')
const project = proj4('+proj=merc +lon_0=150 +datum=WGS84 +units=m +over')

type Point = [number, number]
type Bounds = [number, number, number, number]

const equalArea = proj4(
  '+proj=merc +lon_0=150 +datum=WGS84 +units=m',
  '+proj=cea +lat_ts=0 +lon_0=150 +datum=WGS84 +units=m',
)
const eastings = (points: Point[]) => points.map(([x]) => x)
const northings = (points: Point[]) => points.map(([, y]) => y)

function bounds(points: Point[]): Bounds {
  return [
    Math.min(...eastings(points)),
    Math.min(...northings(points)),
    Math.max(...eastings(points)),
    Math.max(...northings(points)),
  ]
}

function areaHa(points: Point[]) {
  if (points.length < 3) return 0
  const [referenceX, referenceY] = equalArea.forward(points[0])
  let sum = 0
  let lastX = 0
  let lastY = 0
  for (let i = 0; i < points.length; i += 1) {
    const [x, y] = points[i]
    const [nextX, nextY] = points[(i + 1) % points.length]
    const steps = Math.max(1, Math.ceil(Math.hypot(nextX - x, nextY - y) / 10))
    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps
      const [east, north] = equalArea.forward([x + (nextX - x) * t, y + (nextY - y) * t])
      const newX = east - referenceX
      const newY = north - referenceY
      sum += lastX * newY - newX * lastY
      lastX = newX
      lastY = newY
    }
  }
  return Math.abs(sum) / 20_000
}

function clip(points: Point[], axis: 0 | 1, edge: number, sign: number) {
  const result: Point[] = []
  for (let i = 0; i < points.length; i += 1) {
    const start = points[i]
    const end = points[(i + 1) % points.length]
    const startInside = sign * (start[axis] - edge) >= 0
    const endInside = sign * (end[axis] - edge) >= 0
    if (startInside) result.push(start)
    if (startInside !== endInside) {
      const t = (edge - start[axis]) / (end[axis] - start[axis])
      result.push([start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t])
    }
  }
  return result
}

function fullPixelAreaHa(top: number) {
  return (equalArea.forward([0, top])[1] - equalArea.forward([0, top - 10])[1]) / 1000
}

function scanRow(points: Point[], top: number, left: number, width: number) {
  const crossings: number[] = []
  const boundary = new Uint8Array(width)
  const centre = top - 5
  const bottom = top - 10
  for (let i = 0; i < points.length; i += 1) {
    const [ax, ay] = points[i]
    const [bx, by] = points[(i + 1) % points.length]
    if (ay > centre !== by > centre) {
      crossings.push(ax + ((centre - ay) * (bx - ax)) / (by - ay))
    }
    if (Math.max(ay, by) < bottom || Math.min(ay, by) > top) continue
    let min = Math.min(ax, bx)
    let max = Math.max(ax, bx)
    if (ay !== by) {
      const lowY = Math.max(Math.min(ay, by), bottom)
      const highY = Math.min(Math.max(ay, by), top)
      const xAtLow = ax + ((lowY - ay) * (bx - ax)) / (by - ay)
      const xAtHigh = ax + ((highY - ay) * (bx - ax)) / (by - ay)
      min = Math.min(xAtLow, xAtHigh)
      max = Math.max(xAtLow, xAtHigh)
    }
    const from = Math.max(0, Math.floor((min - left) / 10))
    const until = Math.min(width, Math.floor((max - left) / 10) + 1)
    if (until > from) boundary.fill(1, from, until)
  }
  return { crossings: crossings.sort((a, b) => a - b), boundary }
}

// Query the region once per calculation. The polygon can cross countries and 180°.
async function regionalTiles(year: string): Promise<CarbonTile[]> {
  const items = await searchCarbon(
    {
      datetime: year + '-01-01T00:00:00Z/' + year + '-12-31T23:59:59Z',
      limit: '1000',
      fields:
        'id,properties.datetime,properties.proj:bbox,assets.carbon.href,assets.status.href,-links',
    },
    AbortSignal.timeout(30000),
  )
  if (items.length !== annualCounts[year]) throw Error('Incomplete carbon year')
  const tiles = items.map(({ id, year: itemYear, x, y, prefix, assets, properties }) => {
    const extent = properties['proj:bbox']
    const west = x * 96000 - 3000000
    const south = y * 96000 - 4000000
    if (
      itemYear !== year ||
      !properties.datetime.startsWith(year + '-') ||
      assets.status.href !== prefix + '_status.tif' ||
      !Array.isArray(extent) ||
      extent.length !== 4 ||
      extent[0] !== west ||
      extent[1] !== south ||
      extent[2] !== west + 96000 ||
      extent[3] !== south + 96000
    )
      throw Error('Unexpected carbon tile')
    return { id, extent, carbon: assets.carbon.href, status: assets.status.href }
  })
  return tiles.sort((a, b) => a.id.localeCompare(b.id))
}

// The approved polygon already has a continuous longitude domain.
function projectRing(ring: Point[]) {
  const shift = 360 * Math.round((150 - ring[0][0]) / 360)
  const points: Point[] = []
  for (let i = 1; i < ring.length; i++) {
    const [x, y] = ring[i - 1]
    const dx = ring[i][0] - x,
      dy = ring[i][1] - y
    const steps = dx && dy ? Math.ceil(Math.hypot(dx, dy) / 0.0001) : 1
    if (points.length + steps > 60_000) throw tooComplex
    for (let j = 0; j < steps; j++)
      points.push(project.forward([x + shift + (dx * j) / steps, y + (dy * j) / steps]))
  }
  return points
}

function clipBox(points: Point[], l: number, b: number, r: number, t: number) {
  return clip(clip(clip(clip(points, 0, l, 1), 0, r, -1), 1, b, 1), 1, t, -1)
}

// Split at COG block boundaries. Read only the clipped extent within each block.
function plan(points: Point[], tiles: Iterable<CarbonTile>) {
  const [x, y, X, Y] = bounds(points)
  const jobs = []
  let count = 0
  for (const tile of tiles) {
    const [w, s, e, n] = tile.extent
    if (X <= w || x >= e || Y <= s || y >= n) continue
    const local = clipBox(points, w, s, e, n)
    if (!local.length) continue
    const [l, b, r, t] = bounds(local)
    const windows = []
    for (let j = Math.floor((n - t) / 5120); j < Math.ceil((n - b) / 5120); j++) {
      for (let i = Math.floor((l - w) / 5120); i < Math.ceil((r - w) / 5120); i++) {
        const left = w + i * 5120,
          top = n - j * 5120
        const poly = clipBox(local, left, top - 5120, left + 5120, top)
        if (!poly.length || !areaHa(poly)) continue
        const [L, B, R, T] = bounds(poly)
        const win: Bounds = [
          Math.floor((L - w) / 10),
          Math.floor((n - T) / 10),
          Math.ceil((R - w) / 10),
          Math.ceil((n - B) / 10),
        ]
        if (++count > 32) throw tooComplex
        windows.push({ win, poly })
      }
    }
    if (windows.length) jobs.push({ tile, windows })
  }
  return jobs
}

function accumulate(
  totals: Totals,
  poly: Point[],
  x0: number,
  y0: number,
  width: number,
  height: number,
  carbon: TypedArray,
  status: TypedArray,
) {
  for (let row = 0; row < height; row++) {
    const top = y0 - 10 * row
    const band = clip(clip(poly, 1, top, -1), 1, top - 10, 1)
    if (!band.length) continue
    const { crossings, boundary } = scanRow(poly, top, x0, width)
    const full = fullPixelAreaHa(top)
    let cursor = 0
    for (let col = 0; col < width; col++) {
      const left = x0 + 10 * col
      while (cursor < crossings.length && crossings[cursor] <= left + 5) cursor++
      if (!boundary[col] && cursor % 2 === 0) continue
      const weight = boundary[col] ? areaHa(clip(clip(band, 0, left, 1), 0, left + 10, -1)) : full
      if (!weight) continue
      const k = row * width + col,
        code = status[k],
        density = carbon[k]

      if ((code !== 4 && code !== 7) || !Number.isFinite(density)) continue
      if (density < 0) throw Error('Negative classified density')
      totals.assessed += weight
      totals.stock += weight * density
    }
  }
}

function metrics(total: number, { assessed, stock }: Totals): Summary {
  // Match the national calculation's relative tolerance for area roundoff.
  if (!Number.isFinite(assessed + stock) || assessed - total > 1e-8 * Math.max(assessed, total))
    throw Error('Invalid area or stock')
  const ha = Math.min(total, assessed)
  return {
    total_area_ha: total,
    assessed_area_ha: ha,
    coverage_percent: Math.min(100, (100 * ha) / total),
    mean_carbon_density_tC_ha: ha ? stock / ha : null,
    estimated_carbon_stock_tC: ha ? stock : null,
  }
}

async function openBand(tile: CarbonTile, band: 'carbon' | 'status') {
  const tiff = await GeoTIFF.fromUrl(
    tile[band],
    {
      allowFullFile: false,
      blockSize: 16384,
      cacheSize: 128,
    },
    AbortSignal.timeout(30000),
  )
  const im = await tiff.getImage(0)
  const [x, y] = im.getOrigin(),
    [dx, dy] = im.getResolution()
  const carbon = band === 'carbon'
  if (
    x !== tile.extent[0] ||
    y !== tile.extent[3] ||
    dx !== 10 ||
    dy !== -10 ||
    im.getWidth() !== 9600 ||
    im.getHeight() !== 9600 ||
    im.getGeoKeys()?.ProjectedCSTypeGeoKey !== 3832 ||
    im.getTileWidth() !== 512 ||
    im.getTileHeight() !== 512 ||
    im.getSampleFormat() !== (carbon ? 3 : 1) ||
    im.getBitsPerSample() !== (carbon ? 32 : 8) ||
    (carbon ? !Number.isNaN(im.getGDALNoData()) : im.getGDALNoData() !== 255)
  )
    throw Error('Unexpected native COG ' + tile.id + ' ' + band)
  return im
}

async function calculate(request: Request) {
  const { area, year } = request
  const points = projectRing(area.polygon.coordinates[0])
  const jobs = plan(points, await regionalTiles(year))
  const totals = { assessed: 0, stock: 0 }
  if (jobs.length) await import(/* @vite-ignore */ geotiffUrl)
  for (const { tile, windows } of jobs) {
    const [west, , , north] = tile.extent
    const images = await Promise.all([openBand(tile, 'carbon'), openBand(tile, 'status')])
    for (const { win, poly } of windows) {
      const [carbon, status] = await Promise.all(
        images.map((im) =>
          im.readRasters({
            window: win,
            samples: [0],
            interleave: true,
            signal: AbortSignal.timeout(30000),
          }),
        ),
      )
      const [l, top, r, b] = win
      accumulate(totals, poly, west + 10 * l, north - 10 * top, r - l, b - top, carbon, status)
    }
  }
  return metrics(area.hectares, totals)
}

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    self.postMessage(await calculate(data))
  } catch (error) {
    self.postMessage(
      error === tooComplex ? 'Try a more compact area.' : 'Unable to calculate carbon statistics.',
    )
  }
}
