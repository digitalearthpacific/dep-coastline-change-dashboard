import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Badge,
  Button,
  Flex,
  Grid,
  Heading,
  IconButton,
  RadioCards,
  Select,
  Spinner,
  Switch,
  Text,
  Tooltip,
} from '@radix-ui/themes'
import { Cross2Icon, InfoCircledIcon, TrashIcon, UploadIcon } from '@radix-ui/react-icons'
import clsx from 'clsx'
import useCarbonResponsive from './useCarbonResponsive'
import dashboardStyles from '../components/Dashboard/Dashboard.module.scss'
import mapStyles from '../components/MainMap/MainMap.module.scss'
import panelStyles from '../components/ResultPanel/ResultPanel.module.scss'
import { MobileResultBottomPanel } from '../components/MobileResultBottomPanel'
import { PACIFIC_COUNTRIES_NAMES as countries } from '../library/constants/constants'
import commonStyles from '../styles/common.module.scss'
import { CarbonHelp } from './CarbonHelp'
import { CarbonMap } from './CarbonMap'
import { DashboardNavigation } from './DashboardNavigation'
import { importArea, type Area, type Drawing } from './areaGeometry'
import {
  availableYears,
  annualCounts,
  countryExtents,
  release,
  totalsUrl,
  definitions,
  formatMetric,
  matchingSummary,
  type Summary,
} from './carbonData'
import styles from './CarbonDashboard.module.scss'

type SummaryMode = 'country' | 'custom'
type Mode = SummaryMode | Drawing
const calculationError = 'Unable to calculate carbon statistics.'
const version = release.replace(/-/g, '.')

export function CarbonDashboard() {
  const { isMobileWidth } = useCarbonResponsive()
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [country, setCountry] = useState('FJI')
  const [preferredYear, setPreferredYear] = useState('2025')
  const [leftYear, setLeftYear] = useState<string>()
  const [mode, setMode] = useState<Mode>('country')
  const [area, setArea] = useState<Area>()
  const [results, setResults] = useState<Record<string, Summary | string>>({})
  const [feedback, setFeedback] = useState('')
  const [availability, setAvailability] = useState<Partial<Record<string, string[] | null>>>({})
  const available = availability[country]
  useEffect(() => {
    if (available !== undefined) return
    const request = new AbortController()
    let retry: number | undefined
    const load = async () => {
      try {
        const years = await availableYears(country, request.signal)
        if (!request.signal.aborted) setAvailability((prev) => ({ ...prev, [country]: years }))
      } catch (error) {
        if (request.signal.aborted) return
        if (retry === undefined) retry = window.setTimeout(load, 1000)
        else {
          console.error(error)
          setAvailability((prev) => ({ ...prev, [country]: null }))
        }
      }
    }
    load()
    return () => {
      request.abort()
      window.clearTimeout(retry)
    }
  }, [country, available])

  const countryName = countries.find(({ id }) => id === country)?.name ?? country
  const years = available ?? []
  const year = years.includes(preferredYear) ? preferredYear : (years[0] ?? '')
  const custom = mode !== 'country'
  const summaryMode = custom ? 'custom' : 'country'
  const drawing = mode === 'polygon' || mode === 'rectangle' ? mode : undefined
  const columns = useMemo(() => (leftYear ? [leftYear, year] : [year]), [leftYear, year])
  const national = useNationalSummaries(country, columns)
  const filename = `${custom ? 'custom-area' : countryName}-carbon-results-${columns.join('-')}`
  // Keep the current year first in the queue when comparison is switched on.
  const pending = [year, leftYear].find((value) => value && !results[value])
  const error = columns.map((value) => results[value]).find((result) => typeof result === 'string')

  function compareYears(enabled: boolean) {
    if (!enabled) return setLeftYear(undefined)
    // Available years are newest first. Keep the current year on the right when possible.
    const index = years.indexOf(year)
    const previous = years[index + 1]
    setLeftYear(previous ?? year)
    if (!previous) setPreferredYear(years[index - 1])
  }

  // Keep failures visible until the user leaves that year, then allow a fresh attempt.
  useEffect(() => {
    setResults((previous) => {
      const entries = Object.entries(previous)
      const retained = entries.filter(
        ([key, result]) => result !== calculationError || (custom && columns.includes(key)),
      )
      return retained.length === entries.length ? previous : Object.fromEntries(retained)
    })
  }, [custom, columns])

  useEffect(() => {
    if (!custom || !area || !pending) return
    let worker: Worker | undefined
    const complete = (result: Summary | string = calculationError) => {
      worker?.terminate()
      setResults((previous) => ({ ...previous, [pending]: result }))
    }
    try {
      worker = new Worker(new URL('./carbon.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }) => complete(data)
      worker.onerror = () => complete()
      worker.postMessage({ area, year: pending })
      return () => worker?.terminate()
    } catch {
      complete()
    }
  }, [custom, area, pending])

  function selectMode(next: Mode) {
    setMode(next)
    setFeedback('')
  }

  const finish = useCallback((result?: Area | string) => {
    setMode('custom')
    setFeedback(typeof result === 'string' ? result : '')
    if (typeof result === 'object') {
      setArea(result)
      setResults({})
    }
  }, [])

  // The mobile panel is unmounted during drawing.
  useEffect(() => {
    if (!drawing) return
    const cancel = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finish()
    }
    window.addEventListener('keydown', cancel)
    return () => window.removeEventListener('keydown', cancel)
  }, [drawing, finish])

  function clearArea() {
    selectMode('country')
    setArea(undefined)
    setResults({})
  }

  function resultContent() {
    return (
      <>
        <div className={commonStyles.appCard}>
          <Flex direction='column' gap='2' align='start'>
            <Flex align='center' wrap='wrap' gapX='2' gapY='1'>
              <Text asChild m='0' size={isMobileWidth ? '6' : '7'} weight='bold'>
                <h1>Aboveground Carbon</h1>
              </Text>
              <Flex align='center' gap={isMobileWidth ? '1' : '2'}>
                <Text size={isMobileWidth ? '1' : '2'} color='gray'>
                  v{version}
                </Text>
                <Badge color='amber'>BETA</Badge>
              </Flex>
            </Flex>
            <Text as='div' size={isMobileWidth ? '2' : '3'} color='gray'>
              Explore estimated aboveground carbon across the Pacific.
            </Text>
          </Flex>
        </div>
        <CarbonHelp filename={drawing || !year ? undefined : filename} />
        <section className={commonStyles.appCard}>
          <Flex direction='column' gap='2'>
            <Flex align='center' justify='between'>
              <Heading as='h2' id='map-year' size='4'>
                Map year
              </Heading>
              <Text as='label' size='2'>
                <Flex as='span' align='center' gap='2'>
                  Compare years
                  <Switch
                    size='1'
                    checked={!!leftYear}
                    disabled={years.length < 2}
                    onCheckedChange={compareYears}
                  />
                </Flex>
              </Text>
            </Flex>
            {leftYear ? (
              <Grid columns='2' gap='2'>
                {['Left', 'Right'].map((side) => {
                  const left = side === 'Left'
                  return (
                    <Flex key={side} direction='column' gap='1'>
                      <Text size='2'>{side}</Text>
                      <Select.Root
                        value={left ? leftYear : year}
                        onValueChange={left ? setLeftYear : setPreferredYear}
                      >
                        <Select.Trigger aria-label={side} />
                        <Select.Content position='popper'>
                          {years.map((value) => (
                            <Select.Item
                              key={value}
                              value={value}
                              disabled={value === (left ? year : leftYear)}
                            >
                              {value}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select.Root>
                    </Flex>
                  )
                })}
              </Grid>
            ) : (
              <Grid
                columns='5'
                gap='2'
                className={styles.years}
                role='group'
                aria-labelledby='map-year'
                aria-busy={available === undefined}
                aria-description={
                  available === null
                    ? 'Year search failed. Switch country and back to retry.'
                    : undefined
                }
              >
                {Object.keys(annualCounts).map((value) => (
                  <Button
                    key={value}
                    type='button'
                    variant={value === year ? 'solid' : 'outline'}
                    disabled={!years.includes(value)}
                    aria-pressed={value === year}
                    onClick={() => setPreferredYear(value)}
                  >
                    {value}
                  </Button>
                ))}
              </Grid>
            )}
          </Flex>
        </section>
        <section
          aria-label='Area summary'
          className={clsx(commonStyles.appCard, styles.results)}
          data-compare={!!leftYear}
        >
          <AreaSelector value={summaryMode} onChange={selectMode} />
          <div aria-live='polite'>
            <Flex align='center' justify='between' gap='3' mt='3' className={styles.context}>
              <Heading as='h2' size='4'>
                {custom ? 'Custom area' : countryName}
              </Heading>
              {columns.map((value) => (
                <Flex key={value} align='center' justify='end' gap='2'>
                  {custom && area && value && !results[value] && (
                    <Spinner size='1' aria-label='Calculating statistics' />
                  )}
                  <Text size='2'>{value}</Text>
                </Flex>
              ))}
            </Flex>
            {custom && (
              <CustomArea
                area={area}
                drawing={drawing}
                feedback={feedback || error || ''}
                onDraw={selectMode}
                onFinish={finish}
                onClear={clearArea}
              />
            )}
            <SummaryValues
              national={national}
              country={country}
              columns={columns}
              custom={custom}
              area={drawing ? undefined : area}
              results={results}
            />
          </div>
        </section>
      </>
    )
  }

  return (
    <main
      className={clsx(
        dashboardStyles.dashboardContainer,
        isMobileWidth ? styles.mobile : styles.desktop,
        isFullscreen && styles.fullscreen,
      )}
    >
      <DashboardNavigation
        country={country}
        countryLabel={countryName}
        onCountryChange={(next) => {
          if (next !== country) {
            clearArea()
            setLeftYear(undefined)
          }
          if (availability[next] === null)
            setAvailability((prev) => ({ ...prev, [next]: undefined }))
          setCountry(next)
        }}
      />
      <div
        className={clsx(
          styles.mapPanel,
          mapStyles.mapContainer,
          isMobileWidth || isFullscreen ? mapStyles.fullWidth : mapStyles.withResultPanel,
        )}
      >
        <CarbonMap
          isFullscreen={isFullscreen}
          onFullscreenChange={setIsFullscreen}
          year={year}
          leftYear={leftYear}
          extent={countryExtents[country]}
          area={area}
          custom={custom}
          drawing={drawing}
          onFinish={finish}
        />
      </div>
      <aside
        className={clsx(styles.panel, !isMobileWidth && panelStyles.resultSideContainer)}
        aria-label='Aboveground carbon data'
      >
        {isMobileWidth ? (
          <MobileResultBottomPanel open={!drawing}>{resultContent()}</MobileResultBottomPanel>
        ) : (
          resultContent()
        )}
      </aside>
    </main>
  )
}

function AreaSelector({
  value,
  onChange,
}: {
  value: SummaryMode
  onChange: (mode: SummaryMode) => void
}) {
  return (
    <RadioCards.Root
      aria-label='Summary area'
      columns='2'
      gap='1'
      size='1'
      value={value}
      onValueChange={(value) => onChange(value === 'custom' ? 'custom' : 'country')}
    >
      <RadioCards.Item value='country'>
        <svg
          width='17'
          height='17'
          viewBox='0 0 17 17'
          fill='none'
          stroke='currentColor'
          strokeWidth='1.4'
          aria-hidden='true'
        >
          <circle cx='8.5' cy='8.5' r='7.4' />
          <ellipse cx='8.5' cy='8.5' rx='3.2' ry='7.4' />
          <path d='M1 8.5h15' />
        </svg>
        Country
      </RadioCards.Item>
      <RadioCards.Item value='custom'>
        <AreaIcon />
        Custom area
      </RadioCards.Item>
    </RadioCards.Root>
  )
}

function AreaIcon({ rectangle = false }: { rectangle?: boolean }) {
  const corners = rectangle
    ? [
        [4, 6],
        [19, 6],
        [19, 17],
        [4, 17],
      ]
    : [
        [6, 8],
        [16, 5.5],
        [17.5, 16],
        [5.5, 17.5],
      ]
  return (
    <svg width='23' height='23' viewBox='0 0 23 23' fill='currentColor' aria-hidden='true'>
      <polygon points={corners.join(' ')} fill='none' stroke='currentColor' strokeWidth='1.5' />
      {corners.map(([x, y]) => (
        <rect key={x + ',' + y} x={x - 2} y={y - 2} width='4' height='4' />
      ))}
    </svg>
  )
}

type Controls = {
  area?: Area
  drawing?: Drawing
  feedback: string
  onDraw: (tool: Drawing) => void
  onFinish: (result?: Area | string) => void
  onClear: () => void
}

function CustomArea({ area, drawing, feedback, onDraw, onFinish, onClear }: Controls) {
  const input = useRef<HTMLInputElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!drawing) return
    const controls = panel.current
    return () => controls?.focus()
  }, [drawing])

  return (
    <Flex
      direction='column'
      gap='3'
      mt='3'
      className={`${styles.areaTools} hide-on-export`}
      ref={panel}
      tabIndex={-1}
    >
      <Grid columns='2' gap='2'>
        {(['polygon', 'rectangle'] as const).map((tool) => (
          <Button
            key={tool}
            variant={drawing === tool ? 'solid' : 'outline'}
            aria-label={`Draw ${tool}`}
            aria-pressed={drawing === tool}
            disabled={!!drawing && drawing !== tool}
            onClick={() => (drawing ? onFinish() : onDraw(tool))}
          >
            <AreaIcon rectangle={tool === 'rectangle'} />
            {tool === 'polygon' ? 'Polygon' : 'Rectangle'}
          </Button>
        ))}
      </Grid>
      {drawing ? (
        <Button variant='outline' onClick={() => onFinish()}>
          <Cross2Icon /> Cancel
        </Button>
      ) : (
        <>
          <Button
            variant='outline'
            onClick={() => {
              onFinish()
              input.current?.click()
            }}
          >
            <UploadIcon /> Import GeoJSON
          </Button>
          <input
            hidden
            ref={input}
            type='file'
            accept='.geojson,.json'
            aria-label='GeoJSON file'
            onClick={(event) => {
              event.currentTarget.value = ''
            }}
            onChange={async (event) => {
              const field = event.currentTarget
              const file = field.files?.[0]
              if (!file) return
              const result = await importArea(file)
              if (field.isConnected && field.files?.[0] === file) onFinish(result)
            }}
          />
        </>
      )}
      {drawing && (
        <Text size='2'>
          {drawing === 'polygon'
            ? 'Select points. Select the first point to finish.'
            : 'Select two opposite corners.'}
        </Text>
      )}
      {feedback && (
        <Text role='alert' color='red' size='2'>
          {feedback}
        </Text>
      )}
      <Text size='1' color='gray'>
        Maximum area: 100 km² (10,000 ha)
      </Text>
      {area && (
        <Button color='gray' variant='soft' onClick={onClear}>
          <TrashIcon /> Clear selection
        </Button>
      )}
    </Flex>
  )
}

type Selection = {
  national: Record<string, Summary | null>
  country: string
  columns: string[]
  custom: boolean
  area?: Area
  results: Record<string, Summary | string>
}

const metrics = [
  ['Total area', 'total_area_ha', 'total-area', 'ha', 1],
  ['Assessed area', 'assessed_area_ha', 'assessed-area', 'ha', 1],
  ['Coverage', 'coverage_percent', 'coverage', '%', 2],
  ['Mean carbon density', 'mean_carbon_density_tC_ha', 'mean-carbon-density', 't C/ha', 1],
  ['Estimated carbon stock', 'estimated_carbon_stock_tC', 'estimated-carbon-stock', 't C', 0],
] as const

function useNationalSummaries(country: string, columns: string[]) {
  // Several country/year selections can share the same published totals file.
  const file = useRef<unknown>(null)
  const [national, setNational] = useState<Record<string, Summary | null>>({})

  useEffect(() => {
    if (!columns[0]) return
    const request = new AbortController()
    const retries: number[] = []
    const save = (year: string, summary: Summary | null) => {
      const key = `${country}/${year}`
      setNational((previous) => ({ ...previous, [key]: summary ?? previous[key] ?? null }))
    }
    const load = async (retry = true) => {
      try {
        let data = file.current
        if (!data) {
          const response = await fetch(totalsUrl, { signal: request.signal })
          if (!response.ok) throw new Error(response.statusText)
          data = await response.json()
          if (request.signal.aborted) return
          file.current = data
        }
        let invalid = false
        for (const year of columns) {
          const result = matchingSummary(data, country, year, release)
          if (result === 'invalid') invalid = true
          else save(year, result)
        }
        if (invalid) {
          file.current = null
          throw new Error('Invalid country summary')
        }
      } catch (error) {
        if (request.signal.aborted) return
        console.error(error)
        if (retry) retries.push(window.setTimeout(() => load(false), 1000))
        else columns.forEach((year) => save(year, null))
      }
    }
    load()
    return () => {
      request.abort()
      retries.forEach(window.clearTimeout)
    }
  }, [country, columns])

  return national
}

function SummaryValues({ national, country, columns, custom, area, results }: Selection) {
  const touchPress = useRef(false)
  if (custom && !area) return null
  const compare = columns.length === 2
  const summaries = columns.map((year) => {
    const result = custom ? results[year] : national[`${country}/${year}`]
    return { year, summary: typeof result === 'string' ? null : result }
  })

  return (
    <dl>
      {metrics.map(([name, key, id, unit, digits]) => (
        <Fragment key={id}>
          <Text asChild size='2' color='gray'>
            <dt className={styles.metricLabel}>
              {compare ? `${name} (${unit.replace(' ', '\u00a0')})` : name}
              <Tooltip
                content={definitions[name]}
                maxWidth='min(360px, var(--radix-tooltip-content-available-width))'
              >
                <IconButton
                  className='hide-on-export'
                  size='1'
                  variant='ghost'
                  color='gray'
                  aria-label={`About ${name.toLowerCase()}`}
                  onPointerDown={(event) => {
                    // Handle a tap once, before the synthetic click can close the tooltip.
                    touchPress.current = event.pointerType === 'touch'
                    if (touchPress.current) event.preventDefault()
                  }}
                  onClick={(event) => {
                    if (!touchPress.current || event.detail === 0) return
                    event.preventDefault()
                    const button = event.currentTarget
                    const open = button.hasAttribute('aria-describedby')
                    button.blur()
                    if (!open) button.focus({ preventScroll: true })
                  }}
                >
                  <InfoCircledIcon />
                </IconButton>
              </Tooltip>
            </dt>
          </Text>
          {summaries.map(({ year, summary }) => {
            const value = custom && key === 'total_area_ha' ? area?.hectares : summary?.[key]
            return (
              <Text
                key={year}
                asChild
                weight='bold'
                size={key === 'estimated_carbon_stock_tC' ? '5' : '4'}
              >
                <dd data-testid={id} data-year={year} aria-label={compare ? year : undefined}>
                  {(value !== undefined || (compare && summary === null)) &&
                    formatMetric(value, compare ? '' : unit, digits)}
                </dd>
              </Text>
            )
          })}
        </Fragment>
      ))}
    </dl>
  )
}
