# Utility facades: model the right kind of building

The generic office-window grid is a poor fit for a small utility
building. This intake checks whether a dated typed feature and an old
survey footprint really belong to the same sole building. It does not
infer window locations, roof conditions, door orientations, cladding,
occupants, or any view inside. No simulator geometry, colour, serving
mode or departure changes in this checkpoint.

| Exact bounded districts | Geometry source check |
| --- | --- |
| Summerside, Prince County | 40 garage and 22 shed tags in the newer response. None clear the unchanged signed single-shell and cross-date agreement. |
| Charlottetown, Queens County | 13 exact one-to-one garage shapes in the dated extract; no independently matched later response at that whole aperture. Dated leads only, not an art grant. |
| Souris, Kings County | 12 current shed tags. None clear signed old shell and cross-date coverage. |

The [conservative unchanged-course forecast](capacity.json) places
only one of the 13 dated shapes in the best original northern
Charlottetown view, at about 758 projected wall centers before
unknown scene occlusion. This cannot justify a native flight or
a live typology. The two other low routes have zero usable candidates
in this frozen roster. Do not stretch that course or use an old held
type as a better-sounding name for the building.

## Replay

The [frozen identity lock](UTILITY-LOCK.json) identifies the geographic
queries and exact required bytes. Raw donor maps and photos are not
bundled. Retain the 2026-11-01 local OSM extract and the separately
dated bounded current replies with their digests shown in
[`bounded-current-intake.json`](bounded-current-intake.json);
later endpoint responses are different snapshots and are not accepted.
Python needs GDAL, NumPy, and SciPy. Use Node with locally installed
Three.js for the old-shell projection.

```sh
REPO=/absolute/path/to/current/checkout
OUT=$(mktemp -d)
sha256sum -c METHOD.sha256
bash extract.sh /exact/prince-edward-island-261101.osm.pbf "$OUT/donor.gpkg"
python utility.py "$REPO" "$OUT/donor.gpkg" /exact/archive "$OUT/identity.json"
cmp UTILITY-RESULT.json "$OUT/identity.json"
node --no-warnings --experimental-transform-types forecast.mjs "$REPO" queens-dated.json "$OUT/forecast.json"
python scan.py "$OUT/forecast.json" "$OUT/capacity.json"
cmp capacity.json "$OUT/capacity.json"
```

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright),
[ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Separately
uses NRCan 2020 building geometry under the [Open Government Licence –
Canada](https://open.canada.ca/en/open-government-licence-canada).
No source photos, addresses, occupancy or business inventory.
