#!/usr/bin/env bash
set -euo pipefail
dir=$(cd -- "$(dirname -- "$0")" && pwd)
player=$(cd -- "${1:-"$dir/../../.."}" && pwd)
scratch=$(mktemp -d "${TMPDIR:-/tmp}/pei-kensington-fit.XXXXXXXX")
cp "$dir/kensington/"{fit.mjs,EXACT-CLIP.json,FOOTWAYS-INPUT.sha,SHAPE-PLAN.json,source-footways.json} "$scratch/"
ln -s "$player/node_modules" "$scratch/node_modules"
node --no-warnings --experimental-transform-types "$scratch/fit.mjs" "$player" "$scratch"
cmp "$scratch/FIT.json" "$dir/kensington/FIT.json"
printf 'Exact geometry replay: %s/FIT.json\n' "$scratch"
