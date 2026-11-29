#!/usr/bin/env bash
# Create a disposable copy only. No edits to the tracked application.
set -euo pipefail
if [[ $# -lt 1 || $# -gt 2 ]]; then echo 'Usage: bash prepare.sh NEW_DIRECTORY [REPOSITORY]' >&2; exit 64; fi
here=$(cd "$(dirname "$0")" && pwd -P)
repo=$(git -C "${2:-$here}" rev-parse --show-toplevel)
ref=4f5a2c111cd16607efc51c056fd1d224a9aa9262
old="$repo/tools/art/seacow-clay-study"; deps="${PEI_NODE_ROOT:-$repo}"; test -f "$deps/node_modules/three/package.json"
mkdir -- "$1"; work=$(cd "$1" && pwd -P); mkdir "$work/app" "$work/qa"
git -C "$repo" archive "$ref" src index.html package.json tsconfig.json vite.config.ts tools/art/hangar9-nw-finish tools/art/basin-head-cannery-finish tools/art/north-cape-lighthouse tools/art/summerside-station/roof-finish tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz | tar x -C "$work/app"
cp "$old/seacow-stock-witness.ts" "$work/app/src/render"
cp "$old/serve.py" "$work/qa"; cp "$old/build.mjs" "$work/"; cp "$here/capture.py" "$here/score.py" "$work/qa/"
ln -s "$deps/node_modules" "$work/app/node_modules"; ln -s "$repo/public" "$work/app/public"
patch -d "$work/app" -p1 < "$here/main.patch"
