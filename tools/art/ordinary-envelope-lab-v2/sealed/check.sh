#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "$0")"
sha256sum -c --quiet STOCK-INPUTS.sha256
sha256sum -c --quiet SOURCE.sha256
node --no-warnings --experimental-transform-types --test fixture.test.mjs
PYTHONDONTWRITEBYTECODE=1 python -m unittest test_verify.py
node --no-warnings --experimental-transform-types source-receipt.mjs | cmp - LAB-CPU.json
./node_modules/.bin/tsc --project tsconfig.json
sha256sum -c --quiet BUILD.sha256
printf '%s\n' 'Clean source, exact prebuilt bundle and deterministic CPU lab checks. No WebGL ran.'
