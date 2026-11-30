#!/usr/bin/env bash
set -euo pipefail
here=$(cd -- "$(dirname -- "$0")" && pwd -P)
player=$(cd -- "${1:?Usage: bash replay.sh PLAYER_ROOT NEW_OUTPUT_DIR}" && pwd -P)
out_parent=$(cd -- "$(dirname -- "${2:?Provide a new output directory}")" && pwd -P)
out="$out_parent/$(basename -- "$2")"
[ -f "$player/node_modules/vite/bin/vite.js" ] || { echo "Install the player's pinned dependencies first." >&2; exit 1; }
python - "$player" "$here/evidence/dry-geometry-index.json" <<'PYX'
import hashlib, json, sys
from pathlib import Path
player, proof = map(Path, sys.argv[1:])
data=json.loads(proof.read_text())
pins={'src/render/roads.ts':data['rendererSHA'],**data['additionalSourcePins']}
for file,expected in pins.items():
 if hashlib.sha256((player/file).read_bytes()).hexdigest()!=expected:
  sys.exit(f'Stock emitter/source does not match the study: {file}')
PYX
mkdir -- "$out"
python "$here/audit.py" "$player/public/world/roads.bin.gz" "$out/native-plan.json"
python "$here/occlusion.py" "$player/public/world/roads.bin.gz" "$out/native-plan.json" "$out/native-residue.json"
node --disable-warning=ExperimentalWarning --experimental-transform-types "$here/replay.mjs" "$player" "$out/native-emitted-corner-segments.json"
node --disable-warning=ExperimentalWarning --experimental-transform-types "$here/terrain-check.mjs" "$player" "$out/cpu-local-grade.json"
node --disable-warning=ExperimentalWarning --experimental-transform-types "$here/project-stock-routes.mjs" "$player" "$out/road-camera-forecast.json"
mkdir -- "$out/lab"
cp -- "$here/lab/"{index.html,lab.ts,vite.config.mjs} "$out/lab/"
cp -- "$out/native-emitted-corner-segments.json" "$out/lab/corners.json"
ln -s -- "$player/node_modules" "$out/lab/node_modules"
(
 cd -- "$out/lab"
 PLAYER_ROOT="$player" node node_modules/vite/bin/vite.js build --outDir dist
)
python - "$out/lab" "$player" <<'PY'
import hashlib, json, sys
from pathlib import Path
out, player = map(Path, sys.argv[1:])
h=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
manifest = {p.relative_to(out/'dist').as_posix():h(p) for p in sorted((out/'dist').rglob('*')) if p.is_file()}
print(f'Local detached output: {out/"dist"}')
with (out/'BENCH-INPUT.json').open('x') as dst:
 json.dump({'scope':'detached base road shader on synthetic flat grade', 'dist':manifest,
            'lockedSources':{k:h(out/k) for k in ('lab.ts','index.html','corners.json','vite.config.mjs')},
            'rendererSources':{k:h(player/k) for k in ('src/render/roads.ts','src/render/road-surface.ts','package-lock.json')}}, dst, indent=2)
 dst.write('\n')
PY
