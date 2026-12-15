import { Heading, Link } from '@radix-ui/themes'
import {
  ChevronRightIcon,
  DownloadIcon,
  FileTextIcon,
  InfoCircledIcon,
  ListBulletIcon,
} from '@radix-ui/react-icons'
import { definitions } from './metricDefinitions'
import styles from './CarbonDashboard.module.scss'

const glossary = {
  ...definitions,
  ha: 'Hectare. One hectare equals 10,000 square metres.',
  't C': 'Tonnes of carbon.',
  't C/ha': 'Tonnes of carbon per hectare.',
}

export function CarbonHelp() {
  return (
    <section className={styles.help} aria-labelledby='carbon-help'>
      <Heading as='h2' size='3' id='carbon-help' mb='1'>
        About &amp; help
      </Heading>
      <details>
        <summary>
          <InfoCircledIcon aria-hidden='true' />
          About the product
          <ChevronRightIcon aria-hidden='true' />
        </summary>
        <h3>What the map shows</h3>
        <p>
          Digital Earth Pacific estimates how much carbon living vegetation stores above ground
          across the Pacific. The map shows carbon density in tonnes of carbon per hectare. Darker
          greens indicate higher density.
        </p>
        <h3>Understanding the estimates</h3>
        <p>
          Carbon stock is the estimated amount of carbon stored in the assessed area. These annual
          estimates do not directly measure carbon emissions or removals.
        </p>
        <h3>Country boundaries and land cover</h3>
        <p>
          Country boundaries and land cover come from different maps. Their coastlines can differ,
          especially around small islands, reefs and river mouths.
        </p>
        <p>
          Total area includes water inside the boundary. Only areas with a valid estimate count
          towards assessed area, even when the estimate is zero.
        </p>
        <h3>Comparing years</h3>
        <p>
          Check assessed area and coverage before comparing years. Differences can reflect changes
          in vegetation, the area assessed, available imagery or how the data were processed.
        </p>
        <h3>Data sources</h3>
        <p>
          The estimates use Digital Earth Pacific Sentinel-2 GeoMAD imagery and ESA WorldCover 2021
          land cover. Country statistics use GADM 4.1 administrative boundaries.
        </p>
      </details>
      <details>
        <summary>
          <svg
            viewBox='0 0 18 18'
            fill='none'
            stroke='currentColor'
            strokeLinejoin='round'
            aria-hidden='true'
          >
            <path d='M9 4Q5 2 1.5 3v11Q5 13 9 15q4-2 7.5-1V3Q13 2 9 4v11' />
          </svg>
          User guide
          <ChevronRightIcon aria-hidden='true' />
        </summary>
        <h3>Select a country</h3>
        <p>Choose a country or territory from the country selector. The map moves to show it.</p>
        <h3>Select a year</h3>
        <p>
          Choose an available year under Map year. The selected year has a solid blue background.
          Grey years are unavailable for the selected country or territory.
        </p>
        <h3>Explore the map</h3>
        <p>
          Drag to move around and use the zoom controls to see more detail. If the carbon layer
          disappears, zoom in. Use the reset button to return to the selected country.
        </p>
        <h3>Read the results</h3>
        <p>
          Select Country to see statistics for the whole country or territory in the selected year.
          Moving or zooming the map leaves these figures unchanged. Use the information icons beside
          the figures to see what they mean.
        </p>
      </details>
      <details>
        <summary>
          <ListBulletIcon aria-hidden='true' />
          Glossary
          <ChevronRightIcon aria-hidden='true' />
        </summary>
        <dl>
          {Object.entries(glossary).map(([term, meaning]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      </details>
      <Link
        href='https://drive.google.com/uc?export=download&id=1UE8daUrzEtq-_jGJq3aqnRzeShoYTTgY'
        size='2'
      >
        <FileTextIcon aria-hidden='true' />
        Download white paper
        <DownloadIcon aria-hidden='true' />
      </Link>
    </section>
  )
}
