# Aboveground Carbon

Vite builds the standalone page at `dist/carbon/index.html`. Serve the built
directory as static files. The page and its link to Coastline work at the site
root or under the repository path on GitHub Pages.

[`data/catalog.json`](data/catalog.json) pairs each country's available years
with an AGC release and its tiles. Each release lists the source inventory,
raster base URL and published country totals URL. Staging release `0-1-3`
covers all 22 locations in 2024 (production GeoMAD `0.4.0`) and Fiji in 2022.
Fiji also has a 2025 preview in `0-1-4` using staging GeoMAD `1.0.0b5`.
French Polynesia has a gap at `108_017` in 2024 because GeoMAD is missing.

To refresh the catalogue, match the country summary workflow's tile assignments
to the release GeoParquet inventory and staging STAC Items by tile ID and year.
Keep shared tiles in each country and check the release in both asset paths.
For 2024 there are 521 assignments across 516 unique tiles. For a new release,
add its URLs under `releases` and add each published year to the relevant
country's `years` with the release key and sorted tiles. Extend the year selector
if needed. Verify the matching published totals before enabling the year.
Tile extents come from `proj:bbox` in WGS 84 / PDC Mercator (EPSG:3832). Each
tile lists the carbon and status asset paths from the same STAC Item.

The map opens on Fiji in 2024. MapLibre displays the staging DEP WMTS layer
`dep_s2_agc` with the carbon style and the selected year's January 1 date.
The service renders valid zero and NDVI-assumed zero in white, unavailable
inputs in grey, and water, unknown classification and NoData as transparent.
Below zoom 3.5 the map hides imagery to avoid broad coverage footprints.
Ordinary navigation does not fetch the scientific COGs.

Selecting a country fits the map to its catalogue extent in EPSG:3832 and
selects its national summary. The camera keeps longitudes continuous across
180°. Panning preserves the selected country and year. Imagery remains regional
and can extend across administrative borders. With no available year, the
map shows the basemap and the year buttons are disabled.

National statistics use full-resolution [GADM 4.1](https://gadm.org/) ADM0
boundaries (GeoPackage layer `ADM_ADM_0`). The catalogue's `boundarySource`
records the source URL pattern used by `dep-agc/src/print_tasks.py` and available
GeoPackage SHA-256 checksums by country code. The dashboard uses the extents
only for camera fitting and does not load boundary geometries.
[GADM's terms](https://gadm.org/license.html) require permission for
redistribution or commercial use.

The panel displays published statistics independently of the rendered map.
The totals file is keyed by ISO alpha-3 country code, four-digit year, and
the exact release key in the catalogue. Each matching record contains
`total_area_ha`, `assessed_area_ha`, `coverage_percent`,
`mean_carbon_density_tC_ha`, and `estimated_carbon_stock_tC`. With zero assessed
area, coverage is zero and both carbon values are `null` (“Unavailable”).
The panel keeps the metric labels in place and leaves the values blank until
a valid record is available. Failed or invalid summary requests and reported
carbon tile failures retry once in the background for the current selection.

The reader temporarily accepts `polygon_area_ha`, `assessed_coverage_percent`
and `assessed_carbon_stock_tC` together in the older Fiji previews. Mixed schemas
are invalid. Remove this conversion once the historical totals are standardised.
