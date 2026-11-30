#!/bin/bash
set -euo pipefail
core="$(realpath "$1")"
d="$(realpath -m "$2")"
seed="$(realpath "$(dirname "$0")")"
mkdir "$d"
mkdir "$d/virtual-source" "$d/seat-geometry" "$d/seat-crossings"
ln -s "$(readlink -f "$core/node_modules")" "$d/node_modules"
ref="$core/tools/geodata/roadside-assembly-study/belvedere"
for part in virtual-source seat-geometry seat-crossings; do
  cp "$ref"/{BELVEDERE-CLOSED-PLANNING.json,BELVEDERE-SOURCE-GROUND.json,BELVEDERE-SEAT-F32.json} "$d/$part/"
  cp "$ref"/ramp/{AS_OF_OSM_SIDES.json,BELVEDERE-GROUND-PLAN.json,BELVEDERE-SEAT-PROOF-PLAN.json} "$d/$part/"
done
cp "$ref/ramp/anchored-contact-ramp.ts" "$seed"/{emit-old-belvedere.mjs,emit-road-seat-chart.mjs,emit-crossing-seat-proof.mjs,detached-road-seat-796.py} "$d/"
cd "$d"
node --no-warnings --experimental-transform-types emit-old-belvedere.mjs "$core" "$d/virtual-source" >/dev/null
node --no-warnings --experimental-transform-types emit-road-seat-chart.mjs "$core" "$d/seat-geometry" >/dev/null
node --no-warnings --experimental-transform-types emit-crossing-seat-proof.mjs "$core" "$d/seat-crossings" >/dev/null
for part in virtual-source seat-geometry seat-crossings; do
   cmp "$ref/ramp/BELVEDERE-ANCHORED-RAMP.json" "$d/$part/BELVEDERE-ANCHORED-RAMP.json"
done
python detached-road-seat-796.py "$d"
for n in TYPED-SEAT-CHART.json DETACHED-ROAD-796.json color.bin normal.bin position.bin roadSurface.bin; do
 cmp "$seed/../cpu/$n" "$d/seat-geometry/$n"
done
for n in CROSSING-SLOT-DETACHED.json crossingSlot.bin; do cmp "$seed/../cpu/$n" "$d/seat-crossings/$n"; done
sha256sum "$d/seat-geometry/DETACHED-ROAD-796.json" "$d/seat-crossings/CROSSING-SLOT-DETACHED.json"
