import { useLayoutEffect, useRef, useState } from 'react'
import { AspectRatio, Flex, Heading, Link, Text } from '@radix-ui/themes'
import { DownloadIcon, FileTextIcon } from '@radix-ui/react-icons'
import { BackButton } from '../components/BackButton'
import { CarbonExportButton } from './CarbonExportButton'
import { TextButton } from '../components/TextButton'
import useCarbonResponsive from './useCarbonResponsive'
import { definitions } from './carbonData'
import overview from './assets/01-dashboard-overview.jpg'
import mapTools from './assets/02-map-tools.jpg'
import comparison from './assets/03-comparing-years.jpg'
import customArea from './assets/04-custom-area.jpg'
import styles from './CarbonDashboard.module.scss'

const glossary = {
  'Aboveground biomass': 'The dry mass of living vegetation above ground, including its carbon.',
  'Aboveground carbon': 'Carbon stored in living plant material above the ground.',
  'Area of interest': 'A selected area, such as a catchment or reserve.',
  'Assessed area': definitions['Assessed area'],
  'Carbon density': 'Carbon stored per unit area, measured here in t C/ha.',
  'Carbon dioxide (CO₂)': 'A greenhouse gas plants absorb during photosynthesis.',
  'Carbon sequestration':
    'Removing carbon dioxide from the atmosphere and storing carbon over time.',
  'Carbon stock':
    'The total amount of carbon stored within an area at a given time. The dashboard reports estimated aboveground carbon stock for the assessed area, expressed in tonnes of carbon (t C).',
  Coverage: definitions.Coverage,
  GeoJSON: 'A file format for geographical features and coordinates.',
  GeoMAD:
    'Geometric median and median absolute deviation. These methods summarise typical surface conditions and their variation.',
  'Hectare (ha)': '10,000 square metres, or one hundredth of a square kilometre.',
  'Land cover': 'What covers the ground, such as forest, water or buildings.',
  'Machine learning': 'Using patterns in data to make predictions.',
  'Mean carbon density': definitions['Mean carbon density'],
  'Normalised Difference Vegetation Index (NDVI)':
    'A measure of vegetation greenness derived from satellite observations.',
  Pixel: 'One cell in a mapped grid.',
  'Remote sensing': 'Observing from a distance, for example by satellite.',
  'Sentinel-2': 'A European satellite mission that images Earth’s surface.',
  'Spatial resolution': 'The size of mapped grid cells, here 10 metres.',
  'Tonnes of carbon (t C)':
    'The unit used to express the estimated amount of carbon stored in living aboveground vegetation. One tonne of carbon equals 1,000 kg of carbon.',
  'Tonnes of carbon per hectare (t C/ha)': 'A unit of carbon density.',
  'Total area': definitions['Total area'],
  'Unavailable data': 'Missing estimates. These do not count as zero.',
  Uncertainty: 'How much an estimate may differ from the actual value.',
  'Vegetation height': 'Plant height above ground, estimated from imagery.',
  Vertex: 'A point where two polygon edges meet.',
  WorldCover: 'A global land cover map from the ESA WorldCover consortium.',
}

const background = 'View Background Information'
const pages = [background, 'User guide', 'Glossary'] as const

export function CarbonHelp({ filename }: { filename?: string }) {
  const { isMobileWidth, isSmallerDesktopWidth } = useCarbonResponsive()
  const [page, setPage] = useState<(typeof pages)[number]>()
  const content = useRef<HTMLElement>(null)
  const previous = useRef<{ title: string; top: number }>(null)

  useLayoutEffect(() => {
    const view = content.current!
    const panel = view.parentElement!
    if (page) {
      panel.scrollTop = 0
      view.querySelector('button')?.focus({ preventScroll: true })
    } else if (previous.current) {
      const { title, top } = previous.current
      panel.scrollTop = top
      view
        .querySelector<HTMLButtonElement>(`[aria-label="${title}"]`)
        ?.focus({ preventScroll: true })
    }
  }, [page])

  if (!page) {
    const align = isSmallerDesktopWidth && !isMobileWidth ? 'end' : 'center'
    return (
      <Flex
        asChild
        direction={isSmallerDesktopWidth ? 'column-reverse' : 'row-reverse'}
        py='3'
        align={align}
        justify='between'
        className='hide-on-export'
      >
        <nav ref={content} aria-label='Product information'>
          {!isMobileWidth && filename && <CarbonExportButton filename={filename} />}
          <Flex
            gap={isSmallerDesktopWidth ? '1' : '4'}
            direction={isSmallerDesktopWidth ? 'column' : 'row'}
            align={align}
          >
            {pages.map((title) => (
              <TextButton
                key={title}
                className={styles.helpLink}
                ariaLabel={title}
                onClick={() => {
                  previous.current = {
                    title,
                    top: content.current!.parentElement!.scrollTop,
                  }
                  setPage(title)
                }}
              >
                {title.toUpperCase()}
              </TextButton>
            ))}
          </Flex>
        </nav>
      </Flex>
    )
  }

  return (
    <section ref={content} className={styles.help}>
      <BackButton onClick={() => setPage(undefined)} />
      <Heading as='h1' size='7'>
        {page === background ? 'Background Information' : page}
      </Heading>
      {page === background && <BackgroundInformation />}
      {page === 'User guide' && <UserGuide />}
      {page === 'Glossary' && (
        <dl>
          {Object.entries(glossary).map(([term, meaning]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}

function BackgroundInformation() {
  return (
    <>
      <h2>About aboveground carbon</h2>
      <p>
        Aboveground carbon is the carbon stored in living vegetation above the ground, including
        tree trunks, branches, stems and leaves.
      </p>
      <p>
        The Digital Earth Pacific Aboveground Carbon dashboard provides annual estimates of
        aboveground carbon density and carbon stock across 22 Pacific Island countries and
        territories, from 2017 to 2025, at a spatial resolution of 10 metres.
      </p>
      <p>
        Users can explore the geographical distribution of carbon, compare annual estimates and
        calculate statistics for individual countries, territories or areas of interest.
      </p>
      <p>The estimates exclude carbon stored in roots, soils, dead wood and leaf litter.</p>

      <h2>Why this information matters</h2>
      <p>
        Plants absorb carbon dioxide as they grow. When vegetation burns or decays, carbon returns
        to the atmosphere.
      </p>
      <p>
        Pacific forests, mangroves, agroforestry systems and other vegetation store carbon. Mapping
        these stores can help communities and agencies
      </p>
      <ul>
        <li>monitor vegetation and forests for national and regional environmental assessments</li>
        <li>plan conservation, restoration and climate change mitigation</li>
        <li>inform land-use planning and environmental impact assessments</li>
        <li>identify sites for further investigation and field surveys.</li>
      </ul>

      <h2>Geographic and temporal coverage</h2>
      <p>
        The 2017–2025 annual maps use a 10-metre grid across 22 countries and territories. Satellite
        observations vary by location and year. Earlier maps may cover fewer islands. Some years are
        unavailable locally.
      </p>

      <h2>How the estimates are produced</h2>
      <ol>
        <li>
          <strong>Satellite observations.</strong> Digital Earth Pacific’s GeoMAD combines
          Sentinel-2 observations into a representative image of surface conditions each year.
        </li>
        <li>
          <strong>Vegetation height estimation.</strong> A machine learning model developed by
          Geoneon estimates vegetation height from satellite imagery at 10-metre resolution.
        </li>
        <li>
          <strong>Carbon density estimation.</strong> Estimated vegetation height serves as a proxy
          for top-of-canopy height in the relationship published by Asner et al. (2016). Calibrated
          on Hawaiʻi Island, this relationship converts height to carbon density.
        </li>
        <li>
          <strong>Land cover and vegetation screening.</strong> European Space Agency (ESA)
          WorldCover 2021 identifies land cover and water bodies. The Normalised Difference
          Vegetation Index (NDVI) helps identify areas with limited green vegetation. Eligible areas
          with the required observations and NDVI below 0.3 are assigned a carbon density of zero.
        </li>
        <li>
          <strong>Carbon stock estimation.</strong> Each assessed pixel’s carbon density is
          multiplied by its physical area inside the boundary. These contributions are added
          together.
        </li>
      </ol>

      <h2>Understanding the statistics</h2>
      <p>
        <strong>Total area</strong> includes all land and water inside the national boundary or your
        custom area. <strong>Assessed area</strong> includes valid estimates of zero and excludes
        water and missing data. <strong>Coverage</strong> is the percentage of total area assessed.
      </p>
      <p>
        <strong>Mean carbon density</strong> is the average carbon stored per assessed hectare.{' '}
        <strong>Estimated carbon stock</strong> is the total across the assessed area. For boundary
        pixels, only the portion inside counts.
      </p>
      <p>
        For example, an area of 100 hectares with 80 hectares assessed has 80% coverage. If the mean
        carbon density across those 80 hectares is 50 tonnes of carbon per hectare, the estimated
        carbon stock is 4,000 tonnes of carbon.
      </p>
      <p>No carbon estimate is extrapolated to the remaining 20 hectares.</p>

      <h2>Comparing years</h2>
      <p>
        Compare assessed area and coverage first. A larger assessed area can increase estimated
        carbon stock. Similar coverage percentages can represent different locations.
      </p>
      <p>
        Annual differences may reflect vegetation change, available observations, geographical
        coverage or model uncertainty. Stock differences alone do not directly quantify carbon
        sequestration, emissions or removals.
      </p>

      <h2>Limitations and uncertainty</h2>
      <p>
        Satellite observations and models provide indirect estimates of vegetation height and carbon
        density. Vegetation of similar height can store different amounts of carbon depending on
        species, vegetation structure, wood density and environmental conditions.
      </p>
      <p>
        The relationship calibrated on Hawaiʻi Island may vary across Pacific vegetation types and
        environments. Cloud cover, observation availability, land cover classification and
        differences between mapped boundaries also affect estimates.
      </p>
      <p>
        The 10-metre resolution describes grid cell size. It does not imply independent validation
        of individual pixel estimates at that scale.
      </p>
      <p>
        Use local knowledge, other datasets and field observations, especially for small areas and
        individual sites.
      </p>

      <h2>Data sources and references</h2>
      <p>
        Digital Earth Pacific, Pacific Community (SPC). Vegetation height model developed by
        Geoneon.
      </p>
      <Link
        href='https://drive.google.com/uc?export=download&id=1RaQ9MxdiChhinn9vixMgbBntHNYm9Bfk'
        weight='medium'
      >
        <FileTextIcon aria-hidden='true' />
        Download white paper
        <DownloadIcon aria-hidden='true' />
      </Link>
      <Link
        href='https://stac-browser.digitalearthpacific.org/collections/dep_s2_agc'
        target='_blank'
        rel='noopener noreferrer'
      >
        Aboveground Carbon, release 0.1.5
      </Link>
      <Link
        href='https://stac-browser.digitalearthpacific.org/collections/dep_s2_geomad'
        target='_blank'
        rel='noopener noreferrer'
      >
        Sentinel-2 GeoMAD 0.4.0
      </Link>
      <Link href='https://doi.org/10.5281/zenodo.7254221' target='_blank' rel='noopener noreferrer'>
        ESA WorldCover 2021 v200
      </Link>
      <p>
        © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed
        by ESA WorldCover consortium.
      </p>
      <Link href='https://gadm.org/data.html' target='_blank' rel='noopener noreferrer'>
        GADM 4.1 administrative boundaries
      </Link>
      <Link
        href='https://doi.org/10.1186/s13021-015-0043-4'
        target='_blank'
        rel='noopener noreferrer'
      >
        Asner et al. (2016). Rapid forest carbon assessments of oceanic islands.
      </Link>
    </>
  )
}

function GuideFigure({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  return (
    <figure>
      <AspectRatio ratio={17 / 10}>
        <img src={src} alt={alt} loading='lazy' />
      </AspectRatio>
      <Text asChild size='2' color='gray'>
        <figcaption>{caption}</figcaption>
      </Text>
    </figure>
  )
}

function UserGuide() {
  return (
    <>
      <h2>1. Getting started</h2>
      <p>
        Under <strong>Select dashboard</strong>, choose <strong>Aboveground carbon</strong>. Under{' '}
        <strong>Select country</strong>, choose a country or territory.
      </p>
      <GuideFigure
        src={overview}
        alt='The dashboard and country selectors sit above the map and legend. The desktop results panel shows 2024 selected and 95.35% coverage for Fiji.'
        caption='Aboveground carbon density and national statistics for Fiji in 2024.'
      />
      <p>On mobile, drag the bottom handle up for results or down for more map space.</p>

      <h2>2. Exploring the map</h2>
      <p>
        Drag to pan. Zoom with + and −, the mouse wheel or a pinch gesture. If the carbon layer
        disappears, zoom in.
      </p>
      <GuideFigure
        src={mapTools}
        alt='Desktop tools from top to bottom. 1 Zoom in. 2 Zoom out. 3 Measure distance. 4 Reset to country view. 5 Change basemap. 6 Fullscreen.'
        caption='Map navigation, measurement, basemap and fullscreen controls.'
      />
      <p>
        Select <strong>Measure</strong> and place points along a route. Select the last point again
        to finish. Choose <strong>Stop Measuring</strong> to clear the distance.
      </p>
      <p>
        <strong>Reset to country view</strong> returns to the selected location without changing the
        year. Where available, <strong>Change basemap</strong> offers Satellite, Basic, Light and
        Dark.
      </p>
      <p>
        Choose <strong>Fullscreen</strong> to expand the map and <strong>Exit Fullscreen</strong> to
        restore the panels.
      </p>

      <h2>3. Selecting a year</h2>
      <p>
        Under <strong>Map year</strong>, select a year. Blue shows your selection. Grey marks
        unavailable years for this location.
      </p>

      <h2>4. Reading the legend</h2>
      <p>
        Open <strong>Legend</strong> to read carbon density in tonnes of carbon per hectare (t
        C/ha).
      </p>
      <ul>
        <li>White represents an estimated carbon density of zero.</li>
        <li>
          Pale yellow and light green indicate lower densities. Darker green indicates higher
          densities. 300+ means 300 t C/ha or more.
        </li>
        <li>
          Grey indicates unavailable observations. Water and excluded locations may show the
          underlying basemap.
        </li>
      </ul>
      <p>
        Both modelled zeros and zeros assigned through vegetation screening are valid. Vegetation
        may still be present.
      </p>

      <h2>5. Viewing country statistics</h2>
      <p>
        Select <strong>Country</strong> to view national results. Panning and zooming leave them
        unchanged. The information icons explain each statistic.
      </p>
      <p>Even with visible imagery, figures may be loading or unavailable.</p>

      <h2>6. Comparing two years</h2>
      <p>
        Turn on <strong>Compare years</strong>. Choose different years for <strong>Left</strong> and{' '}
        <strong>Right</strong>. Drag the divider across the map and read the results side by side.
      </p>
      <GuideFigure
        src={comparison}
        alt='The divider crosses Viti Levu. The two results columns show 95.35% coverage in both years, with slightly different assessed areas.'
        caption='Comparison of aboveground carbon density and national statistics for Fiji in 2024 (left) and 2025 (right).'
      />
      <p>
        Compare assessed areas, coverage and locations. Turn off <strong>Compare years</strong> for
        a single year.
      </p>

      <h2>7. Selecting a custom area</h2>
      <p>
        Zoom in and choose <strong>Custom area</strong>. On mobile, the panel closes as you draw.
        Tap to place points.
      </p>
      <ul>
        <li>
          <strong>Polygon.</strong> Mark the boundary, then reselect the first point to close it.
        </li>
        <li>
          <strong>Rectangle.</strong> Select two opposite corners.
        </li>
      </ul>
      <p>
        Select <strong>Cancel</strong> or press Escape to stop drawing.
      </p>
      <p>
        Drawn and imported areas can cover up to 100 km² (10,000 ha), including water. Use up to 250
        distinct vertices without crossing edges. If a shape is too complex, try a smaller, more
        compact area.
      </p>

      <h2>8. Importing a GeoJSON area</h2>
      <p>
        Select <strong>Import GeoJSON</strong> and choose a .geojson or .json file up to 1 MB.
      </p>
      <ul>
        <li>
          Supply one polygon without holes, directly or as a Feature or single-feature
          FeatureCollection.
        </li>
        <li>Use WGS 84 coordinates in longitude, latitude order.</li>
        <li>
          Use at least three distinct vertices. Repeat the first coordinate to close the polygon.
        </li>
      </ul>
      <p>The map moves to the imported area.</p>

      <h2>9. Managing your selection</h2>
      <p>
        Draw or import another valid area to replace your selection. Choose <strong>Country</strong>{' '}
        to hide it and <strong>Custom area</strong> to show it again.
      </p>
      <p>
        <strong>Clear selection</strong> removes the area and returns to country statistics.
        Changing country or reloading also removes it.
      </p>

      <h2>10. Understanding custom-area results</h2>
      <p>
        Results update automatically when you change the year. Total area includes your entire
        selection, even where it crosses a national boundary. Estimated carbon stock includes only
        the assessed area.
      </p>
      <GuideFigure
        src={customArea}
        alt='The outlined polygon covers 3,162.7 ha. The results show 3,098.7 ha assessed, 97.97% coverage and an estimated stock of 128,252 t C.'
        caption='Estimated aboveground carbon stock for a selected area near Navua, Fiji, in 2024.'
      />
      <p>
        Calculations are performed in your web browser. Processing time depends on the size and
        complexity of the selected area, your internet connection and your device’s performance.
        Comparing two years may take longer because each year is processed separately.
      </p>
      <p>
        With no assessed area, coverage is zero. Mean carbon density and estimated carbon stock are
        unavailable.
      </p>

      <h2>11. Example applications</h2>
      <p>
        <strong>Exploring national carbon estimates.</strong> Choose a country or territory and year
        to review stock, mean density and coverage.
      </p>
      <p>
        <strong>Assessing a conservation area.</strong> Draw or import its boundary to estimate
        aboveground carbon stock.
      </p>
      <p>
        <strong>Exploring vegetation change.</strong> Compare the same location before and after a
        disturbance, such as a tropical cyclone. Check observation availability and consider other
        evidence before attributing differences to the event.
      </p>
      <p>
        <strong>Supporting field investigations.</strong> Use carbon density patterns to select
        sites for field surveys.
      </p>

      <h2>12. Exporting results</h2>
      <p>
        On a desktop, select <strong>EXPORT RESULTS</strong> and choose <strong>PDF</strong> or{' '}
        <strong>JPG</strong>.
      </p>
      <p>
        The file captures the current map extent, selected years and visible results. Adjust the
        view and wait for calculations to finish before exporting.
      </p>
      <p>Export is unavailable in the mobile layout.</p>

      <h2>13. Help and feedback</h2>
      <p>For help, feedback or to report a problem, contact Digital Earth Pacific.</p>
      <Link href='mailto:askdepacific@spc.int'>askdepacific@spc.int</Link>
    </>
  )
}
