#!/usr/bin/env bash
set -eu
repo="$1"; old="$2"; six="$3"; root="$(cd -- "$(dirname -- "$0")" && pwd)"
cd "$root"; export PYTHONDONTWRITEBYTECODE=1
export PYTHONPATH=/workspace/shared/pei-copc-gate/vendor
x=$(mktemp -d /tmp/pei-cornwall-eave-replay.XXXXXX)
trap 'rm -rf -- "$x"' EXIT
sha256sum -c SOURCE.sha256 >/dev/null
sha256sum -c PREREG.sha256 >/dev/null
sha256sum -c DATUM-PREREG.sha256 >/dev/null
python3 plan.py "$repo" "$old" "$six" > "$x/PRELOCK.json"
env -u PYTHONPATH /usr/bin/python3 registry.py "$x/PRELOCK.json" > "$x/REGISTRY.json"
python3 census.py "$repo" > "$x/NO-Z-CENSUS.json"
env -u PYTHONPATH /usr/bin/python3 dated-dtm.py "$repo" > "$x/DTM-RECEIPT.json"
python3 ground-tie.py "$repo" 787e0c9f274d68b3324c6859962f180da92c2271ab04b74f44d79ab80551a66c 20ca08c4b43ecc22038a683382338802a8ec3131a3d653e5af2c76e93498d4f0 > "$x/DATUM.json"
python3 edge-roles.py > "$x/EDGE-ROLES.json"
for f in PRELOCK REGISTRY NO-Z-CENSUS DTM-RECEIPT DATUM EDGE-ROLES; do cmp "$x/$f.json" "$f.json"; done
python3 test.py
printf '%s\n' 'All exact archived counts, typed-class2 statistics, terrain source bytes and custody canaries replayed without network.'
