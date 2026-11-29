#!/usr/bin/env bash
# Produce a new study checkout only; never modify the live application during a historical replay.
set -eu -o pipefail
[[ $# -ge 1 && $# -le 2 ]] || { echo 'Usage: bash prepare.sh NEW_DIRECTORY [REPOSITORY]' >&2; exit 64; }
here=$(cd "$(dirname "$0")" && pwd -P)
repo=$(git -C "${2:-$here}" rev-parse --show-toplevel)
ref=23cbfc2f7e68c190fc21edb82b21bdd4fc8d78d8
base="$repo/tools/art/seacow-clay-study"; deps="${PEI_NODE_ROOT:-$repo}"; test -e "$deps/node_modules/three/package.json"
mkdir -- "$1"; work=$(cd "$1" && pwd -P); mkdir "$work/app" "$work/qa"
git -C "$repo" archive "$ref" src index.html package.json tsconfig.json vite.config.ts tools/art/hangar9-nw-finish tools/art/basin-head-cannery-finish tools/art/north-cape-lighthouse tools/art/summerside-station/roof-finish tools/art/kings-field-shoulder/geometry/farm-v2.bin.gz | tar x -C "$work/app"
cp "$base/serve.py" "$work/qa"; cp "$base/build.mjs" "$work/"; cp "$here/"{capture.py,score.py} "$work/qa"; cp "$here/row.json" "$work/"
cp "$here/"house168-{data,pins,warp}.ts "$work/app/src"
ln -s "$deps/node_modules" "$work/app/node_modules"; ln -s "$repo/public" "$work/app/public"
python3 - "$work/app/src/main.ts" "$here/snippet.ts.txt" <<'PY'
import hashlib,sys
from pathlib import Path
p,s=map(Path,sys.argv[1:]);old=p.read_bytes()
assert hashlib.sha256(old).hexdigest()=='0aa15cd024bab143846b7562a4f8ed018ef5e67cf4c7108e886b5cde591b72f7'
imports=b"import {auditedRoofMaterial as auditedRoofMaterial168} from './house168-warp.ts';\nimport {PINS as PINS168} from './house168-pins.ts';\nimport {DATA as DATA168} from './house168-data.ts';\n";marker=b' const pause=()=>'
assert old.count(marker)==1;p.write_bytes(imports+old.replace(marker,s.read_bytes()+b'\n'+marker))
PY
