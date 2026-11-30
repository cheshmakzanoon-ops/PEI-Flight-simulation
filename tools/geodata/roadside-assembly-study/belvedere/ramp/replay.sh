#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../../../.." && pwd)"
out="$(mktemp -d)"
trap 'rm -rf -- "$out"' EXIT
cp "$here/"{AS_OF_OSM_SIDES,BELVEDERE-GROUND-PLAN,BELVEDERE-SEAT-PROOF-PLAN}.json "$out/"
cp "$here/../"{BELVEDERE-CLOSED-PLANNING,BELVEDERE-SEAT-F32,BELVEDERE-SOURCE-GROUND}.json "$out/"
node --experimental-transform-types "$here/belvedere-anchored-ramp.mjs" "$root" "$out"
cmp "$out/BELVEDERE-ANCHORED-RAMP.json" "$here/BELVEDERE-ANCHORED-RAMP.json"
