#!/usr/bin/env bash
set -euo pipefail
BASE=$(cd -- "$(dirname -- "$0")" && pwd)
cd -- "$BASE"
sha256sum -c --quiet STOCK-INPUTS.sha256
sha256sum -c --quiet SOURCE.sha256
OUT=$(mktemp -d /tmp/pei-ordinary-wall-lab-rebuild.XXXXXX)
./node_modules/.bin/tsc --project tsconfig.json
./node_modules/.bin/vite build --config vite.config.mjs --outDir "$OUT/dist"
(cd "$OUT" && sha256sum -c --quiet "$BASE/BUILD.sha256")
printf 'Verified independent lab bundle: %s/dist\n' "$OUT"
