# Roadside furniture: dated PEI source anchors

The [2026-11-01 Geofabrik Prince Edward Island extract](https://download.geofabrik.de/north-america/canada/prince-edward-island/prince-edward-island-261101.osm.pbf) supplies 493 relevant point records in this source census. The extract SHA-256 is `a194019961a640669474f9679a23a8fb9a7522d3ff08f0852e61c4d20d6d4bd7`, using replication sequence 4954. This is a historical coverage screen, not a source of driving instructions, current sign status, or surveyed fixture models.

| What the source records | Count | How to treat it |
| --- | ---: | --- |
| Stop or give-way control nodes | 287 | Do not infer physical post positions from logical way controls. |
| Traffic-signal control nodes | 135 | Do not infer individual heads, poles, timing, or the equipment currently installed. |
| Explicit `traffic_sign` point tags | 22 | Candidate coordinates only; 15 have strict numeric direction. Confirm shape, anchor, route visibility and surroundings independently. |
| Street-lamp point tags | 49 | One is explicitly high-mast; the remaining 48 do not establish a fixture family. |

The source does not imply that untagged streets lack furniture. No game
positions, materials, shadows, lighting, or sign text are installed by
this audit. A later separate art test needs signed road and ground
contact, a normal simulator viewpoint, the recorded date and a visual
review before any of these points appears in the player.

## Reproduce the source screen

With Python 3 and existing GDAL OSM vector support, run from this folder,
using the exact downloaded extract:

```sh
python census.py "$PEI_EXTRACT" > /tmp/pei-raw-furniture.json
python physical-anchors.py /tmp/pei-raw-furniture.json > /tmp/pei-furniture-anchors.json
cmp ANCHORS.json /tmp/pei-furniture-anchors.json
```

The CSV-like source tags are read only; the output changes neither the
supplied PBF nor native meshes. The separate logical point totals are
not an approximate physical device count. Interval values and compass
conversion are not inferred from ambiguous direction strings.

Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the Open Database License 1.0. The derived anchor data in this folder is distributed under the same license.
