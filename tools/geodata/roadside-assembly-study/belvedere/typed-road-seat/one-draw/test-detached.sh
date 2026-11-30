#!/bin/bash
set -euo pipefail
src="$(realpath "$1")"
tmp="$(realpath -m "$2")"
base="$(realpath "$(dirname "$0")")"
mkdir "$tmp"
python "$base/assemble-road-single-draw.py" "$src" "$tmp/pass-a"
python "$base/assemble-road-single-draw.py" "$src" "$tmp/pass-b"
diff -qr "$tmp/pass-a" "$tmp/pass-b"
cmp "$base/DETACHED-ONE-DRAW-PLAN.json" "$tmp/pass-b/DETACHED-ONE-DRAW-PLAN.json"
mkdir "$tmp/tampered"
cp -a "$src/virtual-source" "$src/seat-geometry" "$tmp/tampered/"
python - "$tmp/tampered/virtual-source/road-position.bin" <<'PY'
import sys
from pathlib import Path
p=Path(sys.argv[1]); data=bytearray(p.read_bytes())
data[133]=data[133]^1
p.write_bytes(data)
PY
if python "$base/assemble-road-single-draw.py" "$tmp/tampered" "$tmp/no-output" > "$tmp/reject.log" 2>&1; then
  echo 'unexpected acceptance' >&2
  exit 1
fi
test ! -e "$tmp/no-output"
printf '%s\n' 'exact repeat and tampered original buffer rejected'
