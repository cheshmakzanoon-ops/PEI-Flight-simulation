#!/usr/bin/env bash
set -euo pipefail
if [ "$#" != 1 ]; then echo 'Usage: bash prepare.sh <new output directory>' >&2; exit 64; fi
here=$(cd "$(dirname "$0")" && pwd -P)
src=$(git -C "$here" rev-parse --show-toplevel)
ref=56594ca16fc8d8ba01b45b65ec30324ae553fb66
mkdir -- "$1"
work=$(cd -- "$1" && pwd -P)
mkdir "$work/app"
# Data under public/ is read directly, not copied or modified in this worktree.
git -C "$src" archive "$ref" src index.html package.json tsconfig.json vite.config.ts \
  tools/art/hangar9-nw-finish tools/art/basin-head-cannery-finish \
  tools/art/north-cape-lighthouse tools/art/summerside-station/roof-finish \
  tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz | tar -x -C "$work/app"
cp "$here/../evidence/detached-wire.json" "$work/app/src/hunter-proof.json"
cp "$here/measure.ts" "$work/app/src/hunter-native.ts"
cp "$here/capture.py" "$work/capture.py"
test -d "$src/node_modules"
ln -s "$src/node_modules" "$work/app/node_modules"
patch -d "$work/app" -p1 < "$here/main.patch"
(cd "$work/app"; node_modules/.bin/tsc --noEmit -p tsconfig.json; node_modules/.bin/vite build)
printf 'Offline local capture: PEI_CHROME=/path/to/chromium python3 "%s/capture.py" "%s"\n' "$work" "$src"
