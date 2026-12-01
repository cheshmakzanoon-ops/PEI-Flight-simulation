#!/usr/bin/env bash
set -euo pipefail
if [[ $# != 2 || ! -d "$1/node_modules/three" || ! -d "$2" ]]; then
  printf 'Usage: %s player-root-with-dependencies existing-empty-output-directory\n' "$0" >&2
  exit 2
fi
src=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)
player=$(cd "$1" && pwd -P)
out=$(cd "$2" && pwd -P)
if [[ -n "$(find "$out" -mindepth 1 -maxdepth 1 -print -quit)" ]]; then
  echo 'Output directory must be empty.' >&2
  exit 2
fi
ln -s "$player/node_modules" "$out/node_modules"
for stage in two-walls continuous; do
  mkdir "$out/$stage"
  cp "$src/$stage/"{build.mjs,SCOPE-SOURCE.json} "$out/$stage/"
  (cd "$out/$stage" && node build.mjs)
done
(cd "$out" && sha256sum --check <<'PIN'
a8ff7c928fcd6c6c070dd4182676b9b1aa269334e20895bcaa6edd594fee93e2  two-walls/MODELS.json
13f0b07355c00cc959fa69687ff2a42d65615791f23d65973416bbcf20230f5e  continuous/MODELS.json
PIN
)
