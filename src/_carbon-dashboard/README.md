# Aboveground Carbon

Vite builds the standalone page at `dist/carbon/index.html`. Serve the built
directory as static files. The page and its link to Coastline work at the site
root or under the repository path on GitHub Pages.

[`data/catalog.json`](data/catalog.json) is the release configuration. The
inventory URL points to the published STAC GeoParquet used to build the tile list.
Tile extents come from `proj:bbox` in WGS 84 / PDC Mercator (EPSG:3832). Each
entry contains the carbon and status asset paths from that STAC item. Keep those
paths paired. The same file lists the years shown in the panel. To change
release or host, update the release, inventory URL,
raster base URL, country/year entries, and totals URL together. Raster hosts
must allow browser CORS and single byte-range GET requests.

The map works independently of the country summary. It reads native carbon and
status bands together. Modelled carbon and NDVI-assumed zero use the density
ramp, including white for valid zero. Unavailable inputs use grey. Unknown
classification, water, and pixels outside coverage are transparent.

The location menu uses the shared DEP roster of 22 countries and territories.
Each location fits the map to its land extent and loads its local GADM 4.1 ADM0
display outline. When the catalogue has no raster years for a location, the
map shows the outline, all year buttons are disabled, and the panel displays
“Carbon data unavailable”.

Use the full-resolution country GeoPackage, layer `ADM_ADM_0`, for stock and
coverage calculations. The catalogue records the URL pattern used by
`dep-agc/src/print_tasks.py` and the GeoPackage SHA-256 where used. Where a
display outline was generated from the hosted GADM 4.1 ADM0 feature layer,
the catalogue identifies that copy and records its response SHA-256 separately.
The local display outlines are projected into EPSG:3832, joined across 180°
where needed, and simplified for rendering.
[GADM's terms](https://gadm.org/license.html) require permission for
redistribution or commercial use.

The totals file is keyed by ISO alpha-3 country code, four-digit year, and
the exact release key in the catalogue. Each matching record contains
`polygon_area_ha`, `assessed_area_ha`, `assessed_coverage_percent`,
`mean_carbon_density_tC_ha`, and `assessed_carbon_stock_tC`. Mean density and
stock can be `null` when the publisher has no estimate. The page keeps all
five rows visible and displays “Unavailable” for each missing value. The
publisher owns the precomputed summary.
