#!/usr/bin/env bash
set -euo pipefail
if [ "$#" -lt 1 ] || [ "$#" -gt 2 ]; then
  echo 'Usage: bash prepare.sh <new output directory> [--sparse|--aperiodic|--filtered-aperiodic]' >&2; exit 64
fi
variant=${2-}
case "$variant" in
  ''|--sparse|--aperiodic|--filtered-aperiodic) ;;
  *) echo "Unknown study variant: $variant" >&2; exit 64 ;;
esac
here=$(cd "$(dirname "$0")" && pwd -P)
src=$(git -C "$here" rev-parse --show-toplevel)
ref=4f5a2c111cd16607efc51c056fd1d224a9aa9262
mkdir -- "$1"
work=$(cd -- "$1" && pwd -P)
mkdir "$work/app" "$work/qa"
git -C "$src" archive "$ref" src index.html package.json tsconfig.json vite.config.ts \
  tools/art/hangar9-nw-finish tools/art/basin-head-cannery-finish \
  tools/art/north-cape-lighthouse tools/art/summerside-station/roof-finish \
  tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz | tar -x -C "$work/app"
cp "$here"/seacow-clay-*.ts "$here/seacow-native.ts" "$here/seacow-owner-local.json" "$work/app/src"
cp "$here/seacow-stock-witness.ts" "$work/app/src/render"
cp "$here/capture.py" "$here/serve.py" "$work/qa"
cp "$here/build.mjs" "$work"
test -d "$src/node_modules"
ln -s "$src/node_modules" "$work/app/node_modules"
ln -s "$src/public" "$work/app/public"
patch -d "$work/app" -p1 < "$here/main.patch"
if [ -n "$variant" ]; then
  for s in seacow-clay-study seacow-clay-receiver seacow-native; do
    cp "$work/app/src/$s.ts" "$work/app/src/$s-dense-v1.ts"
    cp "$here/sparse/$s.ts" "$work/app/src/$s.ts"
  done
  sed -i 's|./seacow-clay-study.ts|./seacow-clay-study-dense-v1.ts|' "$work/app/src/seacow-clay-receiver-dense-v1.ts"
  sed -i 's|./seacow-clay-receiver.ts|./seacow-clay-receiver-dense-v1.ts|' "$work/app/src/seacow-native-dense-v1.ts"
  cp "$here/sparse/capture.py" "$work/qa/capture.py"
  patch -d "$work/app" -p1 < "$here/sparse/main.patch"
fi
if [ "$variant" = "--aperiodic" ] || [ "$variant" = "--filtered-aperiodic" ]; then
  control=sparse-v2
  variantDir=v3
  if [ "$variant" = "--filtered-aperiodic" ]; then
    variantDir=v4
    for s in seacow-clay-study seacow-clay-receiver seacow-native; do
      cp "$here/aperiodic/v3/$s.ts" "$work/app/src/$s.ts"
    done
    control=sparse-v3
  fi
  for s in seacow-clay-study seacow-clay-receiver seacow-native; do
    cp "$work/app/src/$s.ts" "$work/app/src/$s-$control.ts"
    cp "$here/aperiodic/$variantDir/$s.ts" "$work/app/src/$s.ts"
  done
  sed -i "s|./seacow-clay-study.ts|./seacow-clay-study-$control.ts|" "$work/app/src/seacow-clay-receiver-$control.ts"
  sed -i "s|./seacow-clay-receiver.ts|./seacow-clay-receiver-$control.ts|" "$work/app/src/seacow-native-$control.ts"
  if [ "$control" = "sparse-v3" ]; then
    for s in seacow-clay-study seacow-clay-receiver seacow-native; do
      cp "$here/sparse/$s.ts" "$work/app/src/$s-sparse-v2.ts"
    done
    sed -i 's|./seacow-clay-study.ts|./seacow-clay-study-sparse-v2.ts|' "$work/app/src/seacow-clay-receiver-sparse-v2.ts"
    sed -i 's|./seacow-clay-receiver.ts|./seacow-clay-receiver-sparse-v2.ts|' "$work/app/src/seacow-native-sparse-v2.ts"
  fi
  cp "$here/aperiodic/$variantDir/capture.py" "$work/qa/capture.py"
  patch -d "$work/app" -p1 < "$here/aperiodic/$variantDir/main.patch"
fi
(cd "$work/app"; node_modules/.bin/tsc --noEmit -p tsconfig.json)
(cd "$work"; node build.mjs)
echo "Serve from the scratch directory with: python3 qa/serve.py --port 4819"
echo "Then capture with: PEI_CHROME=/path/to/chromium python3 qa/capture.py raw 4819"
