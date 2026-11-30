#!/bin/bash
set -euo pipefail
# Supply immutable inputs (see README); does not write output, start an
# app or require networking. From another root use an absolute kit path.
[ "$#" = 7 ] || { echo "usage: bash verify.sh old-owners-dir previous-cast-dir old-port-dir NRN.zip canonical-read-only-tree sidewalk-dir old-exact-rows-dir" >&2; exit 2; }
archive=$1 cast=$2 port=$3 nrn=$4 repo=$5 walk=$6 old=$7
export FLOOR_LANES="$archive/inputs"
cd -- "$(dirname -- "$0")"
sha256sum -c SOURCE.sha256
/usr/bin/python3 associate.py "$archive" "$cast" "$port" "$nrn" "$repo" "$old" | cmp - ASSOCIATION.json
/usr/bin/python3 fit.py "$FLOOR_LANES" "$walk" "$repo" | cmp - FIT.json
node --experimental-strip-types emit.mjs | cmp - MESH.json
/usr/bin/python3 prove.py "$FLOOR_LANES" | cmp - PROOF.json
/usr/bin/python3 check-glsl.py | cmp - GRAMMAR.json
node --experimental-strip-types --test maple.test.mjs
node_modules/.bin/tsc --noEmit -p tsconfig.json
