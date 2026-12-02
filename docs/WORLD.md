# World data and scale

PEI Flight Sim uses a local WGS84 tangent approximation centred at 46.5° N,
63.2° W. X is east, Y is up, and Z is south. A world unit is a metre.
Terrain and texture bounds are `[-64.47, 45.94, -61.93, 47.10]` in
west–south–east–north order. Both rasters are north-first and pixel-area
registered. This is not a surveyed or navigation-grade projection.

| Layer | Input | In-game representation |
| --- | --- | --- |
| Land and coast | Statistics Canada 2021 Census cartographic boundary, PRUID 11 | Rasterized coast mask at approximately 47 m spacing. Narrow sandbars and small islands can disappear at this spacing. |
| Elevation | NRCan CanElevation HRDEM Mosaic, bare-earth LiDAR | 4,096 × 2,720 signed little-endian metre samples. Of 2,536,776 land cells, 2,536,619 have measured data. 157 missing near-shore samples are filled at sea level. |
| Surface colour | Copernicus Sentinel-2 L2A, nine scenes acquired in 2025 | Cloud-screened 4,096 × 3,072 natural-colour mosaic. All mask land pixels have an image value; 99.958% passed the accepted scene-class filter. Fine street and roof detail do not come from this texture. |
| Roads | Statistics Canada National Road Network, PEI 22_1 | 19,465 source centreline segments. [Mapped dirt, gravel and paved surfaces](qa/road-surface-types.md) have distinct treatments, with an optional [close gravel material](qa/gravel-surface-study.md); widths and grades remain visual approximations. |
| Sidewalks | Explicit OpenStreetMap sidewalk ways with surface tags | [Selected mapped pedestrian paths](qa/mapped-sidewalks.md), rendered as terrain-conforming 3D edges. Widths are approximated where absent. |
| Parking surfaces | Explicit OpenStreetMap ground parking outlines and surface tags | [Ground-seated surface meshes](qa/mapped-parking-surfaces.md), without guessed spacing or striping. |
| Buildings | NRCan Automatically Extracted Buildings, PEI 2020 airborne LiDAR | 85,866 detected roof outlines with height data across 295 chunks. The [source specification](https://download-telecharger.services.geo.ca/pub/nrcan_rncan/extraction/auto_building/pdf/AutoExtractBuilding_en_Specifications.pdf) describes roof footprints, not surveyed ground-level wall lines. Ordinary building shells approximate walls, setbacks and eaves. These data do not establish facade materials, signs, floor plans, occupancy or current businesses. |
| Runways | OurAirports public-domain threshold coordinates | Three strips at Charlottetown and Summerside. Paint and ground detail are simplified. |

[Water Street in Summerside](qa/water-street-shells.md) includes selected survey-fit
commercial groupings and independently authored exterior materials. [Victoria Row in
Charlottetown](qa/victoria-row-shell.md) preserves one original block outline with
measured attached roof volumes and original brick-and-stone frontage. The
[guarded Victoria Row paver finish](qa/victoria-pavers.md) affects only the
source-confirmed carriageway, not the nearby intersections or sidewalks.
[Montague’s former first Town Hall](qa/montague-hall.md) retains its original
outline with a measured shallow roof and independently authored recessed fire bays. Nearby [571 Main Street](qa/montague-macdonald.md)
uses a separately fitted cross-gable, two lower roof planes and an original covered verandah.
In Georgetown, the [St. David’s United Church exterior](qa/st-davids-church-study.md) replaces one flat cover shell in Standard with a survey-fitted gable and tower and original Gothic joinery. The separate shadow study includes a matched caster.

The [mapped lane canopy study](qa/mapped-lane-canopy.md) leaves the 2020 road and
terrain intact while skipping four exact generated stems where the dated survey
shows open ground at the mapped gravel centreline. It does not remove the
surrounding groves or generalize the correction to other roads.

## Attribution

Contains modified Copernicus Sentinel data 2025. The source scenes were
accessed via [Earth Search / Sentinel-2 COGs](https://registry.opendata.aws/sentinel-2-l2a-cogs/)
and are used under the [Copernicus Sentinel data licence](https://ewds.climate.copernicus.eu/licences/ec-sentinel).

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
Sources: [Natural Resources Canada HRDEM Mosaic](https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b),
[Statistics Canada 2021 Census cartographic boundaries](https://www150.statcan.gc.ca/n1/pub/92-160-g/92-160-g2021001-eng.htm),
[Statistics Canada National Road Network](https://open.canada.ca/data/en/dataset/3d282116-e556-400c-9306-ca1a3cada77f),
and [NRCan Automatically Extracted Buildings](https://open.canada.ca/data/en/dataset/7a5cda52-c7df-427f-9ced-26f19a8a64d6).
Runway thresholds are from the [OurAirports data export](https://ourairports.com/data/).
No Google Maps, Google Earth or Street View assets are shipped.

## Verify and rebuild

```sh
node tools/verify-world.mjs
```

The verifier checks the committed assets and manifests without contacting
any provider. The scripts under `tools/geodata/` regenerate the data
from the versioned sources listed in `public/world/`. GDAL and its Python
bindings are required for the vector and terrain tools; the colour tool
uses Rasterio, NumPy, Pillow and Requests. Read each script's `--help`
before running it. The colour script caches gigabytes of source scenes;
do not add source TIFFs or GeoPackages to Git. Check the manifests and
regenerate the checksums whenever a source version or processing rule changes.

## Detail production

The island-wide dataset makes geography continuous; it does not make
every scene photorealistic. The next visual pass adds higher-resolution
terrain tiles, legally reusable regional aerial photography, detailed
materials for sandstone and tidal flats, and surveyed or hand-modelled
landmarks. Assess these at both cruise altitude and approach altitude.

### Building streaming

The building layer starts with the index and loads compressed tiles near the
aircraft. On static hosts that support HTTP byte ranges, it transfers only the
requested tile spans of the 3.84 MB pack. Simple servers that return the full
file still work: a single shared download supplies all subsequent tile reads.
The same geometry is used in both cases; the pack does not shrink or change.
This is separate from the satellite imagery stream.

The browser gate waited for every requested mesh at Cavendish, Charlottetown,
Summerside and Montague, then flew from Montague. At the cold Cavendish
departure it transferred 128,524 bytes over 8 range responses instead of the
complete 3,844,984-byte pack (96.7% fewer building bytes). Across all four
locations the range server delivered 1,242,972 bytes in 87 responses (67.7%
fewer), while the fallback server delivered the full pack exactly once. Mesh,
draw, and triangle counts matched between servers. These are building bytes,
not total download size, frame rate, or a player throughput benchmark.

Repeat the browser test locally with `npm run build`, Python Playwright and
Chromium. Run `tools/qa/building-range-gate.py` for both `--mode 200` and
`--mode 206`; see its command line help for paths.
Add `--first-pack-503` to deliberately interrupt the first tile request.
The client keeps concurrent waiters behind the initial probe while it retries.
Transient connections and selected temporary server errors get at most two
retries; missing files, rate limits, and invalid ranges or lengths fail without
retry. Both host modes recovered every requested building mesh in browser testing;
the range-less server still transferred the complete pack only once.

### Survey-supported roofs

Three fitted roofs are rendered from screened 1 m LiDAR samples, one per
county. Read the [geometry gate](qa/ROOF-GEOMETRY.md) for the exact coverage,
measurement method and unchanged fallbacks. This does not imply that other
roofs or street-level details were surveyed at the same resolution. Larger
complexes use separate roof planes where supported: [Charlottetown waterfront](qa/quartermaster-roof.md)
and [Souris](qa/souris-roof.md).
The [farm scenery pass](qa/farm-architecture.md) separately fits
929 selected roofs from native LiDAR in all three counties and uses
original agricultural cladding and joinery. It does not identify
the use, façade, or current condition of a specific building.
The [residential scenery pass](qa/residential-envelopes.md) fits 928
additional roof shapes and gives selected houses original-scale glazing,
siding and joinery. The building types are matched external area/outline
data, not verified current occupancy or ownership records.



### Optional close building shadows

The [building shadow preview](qa/local-building-shadows.md) adds cast
shade on terrain, roads and buildings when the simulator URL has
`?buildingShadows`. Standard rendering is unchanged without it.

### Measured inland relief preview

The [three-county near terrain preview](qa/inland-relief-preview.md)
uses finer terrain and synchronized road surfaces at three test
locations when the simulator URL includes `?inlandRelief`.
Off by default; not a province-wide high-resolution terrain claim.

### Near-detail scenes

The regional texture sits underneath **245** 640 × 640 WebP tiles with
roughly 9–10 m ground sampling. Tiles share a common island-wide grid,
are individually checksummed, and load around the aircraft instead of
all at once. Range-aware static hosts send a single tile's bytes; other
hosts can serve the same bundle as a fallback. Run `build_detail.py` with
the pinned colour cache to regenerate them. The source is still
satellite imagery, not street-level photography. Both texture levels use the
[same Sentinel reflectance transfer](qa/satellite-color.md). The terrain no longer draws
[synthetic furrows](qa/field-surface.md) on the generic crop category.

### Additional environment sources

- Land cover is adapted from [ESA WorldCover 2021 v200](https://doi.org/10.5281/zenodo.7254221),
  [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Contains modified
  Copernicus Sentinel data (2021), processed by the ESA WorldCover consortium.
  Broad classification informs vegetation placement, not exact tree positions.
- The photographic sky is [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)
  by Greg Zaal and Jarod Guest, [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
  It's a lighting reference, not satellite weather or a photograph of PEI. The [background coverage check](qa/sky-coverage.md) verifies its rendering in matched low-flight views.

### Confederation Bridge

The visible bridge follows the [National Road Network](https://open.canada.ca/data/en/dataset/3d282116-e556-400c-9306-ca1a3cada77f)
linework in the PEI 22_1 and New Brunswick 15_0 GeoPackages, joined at their
shared endpoint. Mesh dimensions follow published design references from
the [operator](https://www.confederationbridge.com/about-us/),
[VINCI](https://www.vinci-construction-projets.com/en/realisations/confederation-bridge/)
and [Transport Canada](https://tc.canada.ca/en/marine-transportation/publications/tp-13681-guidelines-navigation-under-confederation-bridge-04-2025).
The deck profile and pier details are visual approximations, not a
structural or navigation model.


### Charlottetown and mainland context

St. Dunstan's Basilica uses an original approximate exterior model. The
nave centre and orientation follow the 2020 NRCan building footprint; the
twin spires, roofline, sanctuary, and Gothic facade are based on the
[Parks Canada heritage description](https://www.pc.gc.ca/apps/dfhd/page_nhs_eng.aspx?id=581).
No photographs are baked into the landmark.

The bridge joins the visible Cape Jourimain shoreline. A low-detail
New Brunswick and Nova Scotia backdrop provides the view across the
strait; those provinces have no playable airfields or ground operations.
The backdrop manifest records the source, resolution and fallback used
for its colours and elevations.

## Near-shore continuity

Land, sea and the low-altitude shore mesh use the same province-wide
signed-distance shoreline raster. The new faces connect the shoreline mask
to sea level so raised sections cannot expose the sky beneath them. The
cliff material and shoreline shape are approximations at the atlas resolution,
not a survey of rock strata, beaches or tides. At longer distances these
additional meshes are culled.

The [East and West Point light stations](landmarks/lighthouses.md) are
original, site-specific exteriors. Near both lighthouses, [playable coastal
relief](coastal-relief.md) replaces the regional terrain triangles with
heights derived from native 1 m bare-earth LiDAR. It does not add a new
shoreline or turn the remainder of PEI into a high-resolution survey.

The [western Hog Island dune ground study](qa/hog-island-west-dune-ground.md) seats a bounded dry contour mesh in the 1 m measured source and pairs it with a separate dated dry aerial crop. It does not change the shoreline or the east island building atlas.

The optional [dry dune surface detail](qa/dry-dune-surface-detail.md) adds closely sampled sand grain and lighting only on source-qualified material windows across all three counties. It preserves the measured East and West Point coastal terrain and makes no change to the land mask.

The optional [measured dune relief](qa/measured-dune-relief.md) adds two guarded Prince and Kings dry ground insets backed by native LiDAR. Queens and the shoreline remain on stock geometry.

The [coastal grass surface](qa/coastal-grass-surface.md) adds a separately classified close grass-and-soil material with matched terrain tile borders. It adds no individual plants and preserves the dunes, shoreline and existing roads.

The [coastal marsh layer](qa/coastal-marsh.md) adds source-bounded ground shading and nearby grass instances at Cascumpec, Tracadie Bay and Morell. Its PEI inventory footprints protect other terrain and material owners; it does not reposition the shoreline, raise the terrain, or change aircraft contact.

The [measured O’Leary railway-approach roof](qa/oleary-compound-roof.md) replaces one generic slab with a surveyed compound silhouette while keeping its inherited plan and original wall feet.

## Woodland height and clearance

The offline [neighbourhood vegetation screen](../tools/geodata/cover-evidence/README.md) identifies places worth a separate scenery study from registered optical and elevation data. Its report does not place vegetation or change terrain.

[Measured provincial stand heights](qa/forest-height-stream.md) set the
local canopy scale where inventory coverage is available. The optional
layer does not place individual trees or affect collision.
[Mapped hedgerows](qa/mapped-hedgerows.md) fill missing field edges while
keeping existing woodland and protecting roads, roofs and wet surfaces.

The [building-aware vegetation pass](vegetation-clearance.md) excludes
synthetic stems inside all shipped source roof footprints without applying a
broad clearance buffer. Nearby natural-looking canopies may still overlap
roof outlines; the pass is not a survey of individual trees.

- [Optional streamed 16 m inland relief](qa/adaptive-relief.md):
  selected protected inland surfaces, exact runtime mesh/contact, source pins, and limitations.

- [Close paved-road material](qa/paved-road-material.md): calibrated stock photographic aggregate, existing road ribbons only.

- [Optional terrain-seated road preview](qa/seated-road-preview.md): original plan geometry and material classes, regular near contact only.

- [Woodland edge compositing](qa/canopy-coverage-alpha.md): stock crown cards keep the scene behind their covered samples opaque without changing leaf coverage.
- [Optional near branched woodland](qa/branched-woodland-preview.md): true 3D near canopy, source stem positions preserved.

- [Optional woodland floor surface](qa/forest-floor-preview.md): exact forest category gating and licensed stock leaf litter, no added geometry.

- [Optional close terrain-seated forest shade](qa/seated-forest-shadow.md): existing canopy shade follows verified ground in low-altitude woodland views, with mapped corridors protected.

The [three-county ground study](../tools/art/province-ground-relief/README.md) compares paired 1 m source data inside six recorded ground apertures. Neither the paired height contrast nor the separate bare-earth shading forecast cleared both stations; no ground material or elevation is installed.
