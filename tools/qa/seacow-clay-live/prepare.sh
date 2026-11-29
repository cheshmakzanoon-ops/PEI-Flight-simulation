#!/usr/bin/env bash
set -euo pipefail
if [ "$#" -lt 1 ] || [ "$#" -gt 2 ] || { [ "$#" -eq 2 ] && [ "$2" != "--software-timer" ]; }; then
 printf '%s\n' 'Usage: bash prepare.sh <new-output-directory> [--software-timer]' >&2; exit 64
fi
here=$(cd "$(dirname "$0")" && pwd -P)
repo=$(git -C "$here" rev-parse --show-toplevel)
(cd "$repo"; sha256sum -c "$here/player.sha256")
mkdir -- "$1"
out=$(cd -- "$1" && pwd -P)
mkdir "$out/app" "$out/qa"
git -C "$repo" archive HEAD src index.html package.json tsconfig.json vite.config.ts \
 tools/art/hangar9-nw-finish tools/art/basin-head-cannery-finish tools/art/north-cape-lighthouse \
 tools/art/summerside-station/roof-finish tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz | tar -x -C "$out/app"
(cd "$out/app"; sha256sum -c "$here/player.sha256")
ln -s "$repo/node_modules" "$out/app/node_modules"
ln -s "$repo/public" "$out/app/public"
cp "$here/capture.py" "$here/serve.py" "$here/check-optional-optics.py" "$out/qa/"
cp "$here/build.mjs" "$out/"
if [ "${2-}" = "--software-timer" ]; then
 cp "$here/software-timer.ts" "$out/app/src/render/seacow-clay-preview/paired-detached.ts"
 cp "$here/timing.py" "$out/qa/"
else
 cp "$here/paired-detached.ts" "$out/app/src/render/seacow-clay-preview/"
fi
patch --fuzz 0 -d "$out/app" -p1 < "$here/native.patch"
(cd "$out/app"; node_modules/.bin/tsc --noEmit -p tsconfig.json)
(cd "$out"; node build.mjs)
