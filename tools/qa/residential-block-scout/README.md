# Choosing a residential block for in-flight review

This offline tool finds groups of adjacent houses on the same existing road.
It screens the geometry already in PEI Flight Sim, so an art pass can treat
a stretch of street as a unit instead of replacing isolated houses. The
shortlist is a research input, **not** new scenery or proof of visibility.
The 632 typed house plans come from a geographically skewed subset of the
atlas, not an inventory of the province.

The frozen screen found 418 houses with a unique roadward association and
15 eligible four-house runs. It retained three non-overlapping groups.
The lead is a 68.33 m stretch along signed road ordinal 1168; the largest
gap between its four building footprints is 5.417 m. The first output
explains the selection. The second confirms the six stock vertex arrays
for each house turned up by the normal Three.js building emitter.
Neither result measures facades, roofs, current pavement, or visibility.

## Replay

Use Bash, Node 24, the project's locked npm dependencies, and Python 3
with GDAL's `osgeo` bindings. Run from the project root. The tool reads the
repository and writes only to the output directory shown below. It does
not fetch maps or alter the application. Files must match the exact pins
in [PRELOCK.json](PRELOCK.json); if inputs have changed, run against commit
`3d732f9f03bd6f3ec2a25c6324221a891ea697f8` with dependencies installed
and point `base` to that checkout. See the [pre-screen erratum](ROLE-ERRATUM-PRE-SCREEN.md)
for the Indian River exclusion.

```bash
set -euo pipefail
base="$PWD"
scout="$PWD/tools/qa/residential-block-scout"
out="$(mktemp -d)"
node --disable-warning=ExperimentalWarning --experimental-transform-types "$scout/read-sources.mjs" "$base" |
  PROJ_NETWORK=OFF PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 \
  /usr/bin/python3 "$scout/select-blocks.py" > "$out/shortlist.json"
node --disable-warning=ExperimentalWarning --experimental-transform-types \
  "$scout/exact-old-banks.mjs" "$base" "$out/shortlist.json" > "$out/stock-banks.json"
(cd "$out"; sha256sum -c "$scout/EXPECTED.sha256")
printf 'Replay outputs: %s\n' "$out"
```

The next acceptance step is a normal Standard departure at native scale
with the stock renderer. Check that the houses and road are visible
together before commissioning art. Keep survey geometry, facade details
and current road features as separate evidence requirements.

Roads are the existing Statistics Canada National Road Network PEI 22_1
edition, not a live condition or legal access record. Building plans are
from NRCan; typed house categories are from the archived Geofabrik
OpenStreetMap extract, © OpenStreetMap contributors, under ODbL 1.0.
See the [role census and licensing](../../../data/odbl/facade-candidates/README.md)
and [world sources](../../../docs/WORLD.md). The replay products are not
shipped as application data.
