#!/usr/bin/env bash
set -euo pipefail
if [ "$#" != 6 ]; then
  printf 'Usage: verify.sh old-aeb-dir native-lanes-dir v3-receipt v2-receipt broadway-extracted-plan canonical-root\n' >&2; exit 64
fi
for p in "$@"; do test -e "$p"; done
aeb=$(realpath "$1"); export EXACT_STREET_LANES=$(realpath "$2")
v3=$(realpath "$3"); v2=$(realpath "$4"); network=$(realpath "$5"); canon=$(realpath "$6")
cd -- "$(dirname -- "$0")"
sha256sum -c SOURCE.sha256
gzip -dc LOT-GROUND.rgba.gz | cmp - LOT-GROUND.rgba
/usr/bin/python3 fit.py "$aeb" "$EXACT_STREET_LANES" "$v3" "$network" "$canon/public/world" | cmp - FIT.json
/usr/bin/python3 forecast.py "$aeb" "$EXACT_STREET_LANES" "$v2" | cmp - FORECAST.json
node --experimental-transform-types --no-warnings mapped-peers.mjs "$canon" "$v3" | cmp - dry/MAPPED-PEERS.json
./node_modules/.bin/tsc -p tsconfig.json
node --experimental-strip-types --test lot-ground.test.mjs
python3 check-glsl.py | cmp - dry/GLSL-CPU.json
printf 'Verified exact fixed chart/source, replay, and strict CPU tests. No WebGL launched.\n'
