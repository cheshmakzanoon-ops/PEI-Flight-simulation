#!/usr/bin/env bash
set -eu
forecast="$1"; old="$2"; cd "$(cd -- "$(dirname -- "$0")" && pwd)"
export PYTHONDONTWRITEBYTECODE=1
sha256sum -c SOURCE.sha256 >/dev/null
x=$(mktemp -d /tmp/pei-lacardy-verify.XXXXXX)
trap 'rm -rf -- "$x"' EXIT
/usr/bin/python3 bind-owners.py "$forecast" "$old" > "$x/OWNERS.json"
cmp "$x/OWNERS.json" OWNERS.json
./node_modules/.bin/tsc --noEmit
node --no-warnings --experimental-transform-types export.mjs "$x" > "$x/GEOMETRY.json"
cmp "$x/GEOMETRY.json" GEOMETRY.json
for q in payload/*; do cmp "$q" "$x/${q##*/}"; done
/usr/bin/python3 aperture-scale.py "$forecast/WORLD.json.gz" > "$x/APERTURE-SCALE.json"
cmp "$x/APERTURE-SCALE.json" APERTURE-SCALE.json
node --no-warnings --experimental-transform-types --test physical.test.mjs
printf '%s\n' 'Exact two-wall geometry and evidence replayed offline.'
