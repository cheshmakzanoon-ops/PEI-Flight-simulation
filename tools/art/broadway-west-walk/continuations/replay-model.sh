#!/usr/bin/env bash
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../../../.." && pwd)"
input="$(cd "${1:?pass the folder of exact public OSM API input responses}" && pwd)"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
for n in WAY NODE-11921082128 NODE-11921082129 NODE-11921082130 NODE-11921082131; do
 cp "$input/$n.json" "$work/"
done
node --no-warnings --experimental-transform-types "$here/coowner-source.mjs" "$root" > "$work/LOCAL-OLD-COOWNERS.json"
node --no-warnings --experimental-transform-types "$here/extract-plan.mjs" "$root" "$work"
"${PYTHON:-python3}" "$here/clip-network-protected.py" "$work" "$work/LOCAL-OLD-COOWNERS.json"
node --no-warnings --experimental-transform-types "$here/fit-full-literal.mjs" "$root" "$work"
for n in BROADWAY-PROTECTED-CONTINUATIONS BROADWAY-FULL-LITERAL-CPU; do
 cmp "$here/$n.json" "$work/$n.json"
done
node --no-warnings --experimental-transform-types "$here/three-runs.test.mjs" "$root" "$work"
node --no-warnings --experimental-transform-types "$here/composite-wear.test.mjs" "$root" "$work"
for n in THREE-RUNS-AUTHOR COMPOSITE-AUTHOR; do
 cmp "$here/$n.json" "$work/$n.json"
done
