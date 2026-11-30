#!/usr/bin/env bash
set -euo pipefail
if [ "$#" != 5 ]; then
 printf 'Usage: verify.sh exact-port-fixture original-port-receipt exact-old-AEB-dir N112-owner-lanes prior-native-N112-receipt\n' >&2;exit 64
fi
A=$(realpath "$1");export PORT_RECEIPT=$(realpath "$2") EXACT_ATLAS_LANES=$(realpath "$3")
G=$(realpath "$4");R=$(realpath "$5")
cd -- "$(dirname -- "$0")"
sha256sum -c SOURCE.sha256
/usr/bin/python3 issue.py "$A" "$PORT_RECEIPT" "$EXACT_ATLAS_LANES" "$G" "$R" | cmp - OWNER-PACKET.json
./node_modules/.bin/tsc --noEmit -p tsconfig.json
node --experimental-strip-types --test port.test.mjs
node --experimental-strip-types emit.mjs | cmp - OWNERSHIP.json
python3 check-glsl.py | cmp - dry/GLSL.json
printf 'Matched exact predecessor data and detached artwork hashes. No browser, app build or native graphics.\n'
