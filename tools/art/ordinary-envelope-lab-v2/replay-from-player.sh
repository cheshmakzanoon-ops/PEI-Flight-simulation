#!/usr/bin/env bash
set -euo pipefail
here=$(cd -- "$(dirname -- "$0")" && pwd)
player=$(cd -- "${1:-"$here/../../.."}" && pwd)
temp=$(mktemp -d "${TMPDIR:-/tmp}/pei-envelope-lab.XXXXXXXX")
cp -a "$here/sealed/." "$temp/"
ln -s "$player/src" "$temp/stock"
ln -s "$player/node_modules" "$temp/node_modules"
cd "$temp"
bash rebuild.sh
sha256sum -c --quiet STOCK-INPUTS.sha256
node --no-warnings --experimental-transform-types --test fixture.test.mjs
PYTHONDONTWRITEBYTECODE=1 python -m unittest test_verify.py
node --no-warnings --experimental-transform-types source-receipt.mjs | cmp - LAB-CPU.json
printf 'Sources and checks: %s\n' "$temp"
