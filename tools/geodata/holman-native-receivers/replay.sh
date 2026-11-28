#!/usr/bin/env bash
# Recreate numeric inputs from original source assets. No network, display, render or grade fit.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/../../.." && pwd)
out=${1:?Provide a new temporary directory}; mkdir "$out"; out=$(cd "$out" && pwd)
py=${PYTHON:-python3}; numeric=${NUMERIC_PYTHON:-$py}
export OPENBLAS_NUM_THREADS=1 PYTHONDONTWRITEBYTECODE=1
node --experimental-transform-types "$here/stock-inputs.mjs" "$root" "$out/raw" > "$out/input-sha.json"
node --experimental-transform-types "$here/terrain-facets.mjs" "$root" "$out/raw" > "$out/terrain.json"
node --experimental-transform-types "$here/source-rows.mjs" "$root" "$out/source-rows" > "$out/pieces.log"
"$py" - "$here" "$out/raw" <<'PY'
from pathlib import Path
from zipfile import ZipFile
import hashlib,json,re,sys
src,dest=map(Path,sys.argv[1:]);sha=lambda b:hashlib.sha256(b).hexdigest()
with ZipFile(src/'native-inputs.zip') as z:
 f=z.namelist();assert len(f)==len(set(f))==5 and 'receipt.json' in f
 for k in f:
  assert k=='receipt.json' or re.fullmatch(r'[0-9a-f]{64}\.glsl',k);r=z.getinfo(k);assert 0<r.file_size<250000
  b=z.read(r);assert (sha(b)==json.loads((src/'result.json').read_bytes())['receiptSHA256'] if k=='receipt.json' else sha(b)+'.glsl'==k);(dest/k).write_bytes(b)
PY
"$py" "$here/project-controls.py" "$root/tools/qa/data/holman-ground/reserved-controls.json" > "$out/centres.json"
"$numeric" "$here/score-submitted.py" "$out/raw/receipt.json" "$out/centres.json" > "$out/physical-receiver-result.json"
"$numeric" "$here/score-spans.py" "$out/raw/receipt.json" "$out/physical-receiver-result.json" "$out/source-rows/registry.json" > "$out/source-span-result.json"
"$py" "$here/score-cells.py" "$out/raw/receipt.json" "$out/source-span-result.json" "$root/tools/qa/data/holman-ground/reserved-controls.json" "$out/centres.json" > "$out/cell-result.json"
"$py" "$here/score-clearance.py" "$out/raw/receipt.json" "$out/source-span-result.json" "$out/terrain.json" "$out/raw" > "$out/clearance-result.json"
"$py" "$here/verify.py" "$here/result.json" "$out"
