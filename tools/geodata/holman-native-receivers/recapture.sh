#!/usr/bin/env bash
# Disposable localhost observer only. No edits to or deployments of the game.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); root=${BASE_REPO:-$(cd "$here/../../.." && pwd)}
D=${1:?Provide a new capture directory}; mkdir "$D"; D=$(cd "$D" && pwd); mkdir "$D/app"
base=50d22912858cc30115e7412f72ebb54bd3f707db
# Art sources, world and packages are from the installed checkout; the optional observer and app code are pinned.
git -C "$root" archive "$base" src tools/art index.html package.json tsconfig.json vite.config.ts | tar -xf - -C "$D/app"
ln -s "$root/public" "$D/app/public"; ln -s "${NODE_MODULES:-$root/node_modules}" "$D/app/node_modules"
patch -s -d "$D/app" -p1 < "$here/instrument.patch"; cp "$here/probe.ts" "$D/app/src/render/qa-holman-stock-owners.ts"; cp "$here/plan.json" "$D/plan.json"
cd "$D"; node --input-type=module -e "import {build} from './app/node_modules/vite/dist/node/index.js';await build({root:'./app',build:{outDir:'../build',emptyOutDir:true,copyPublicDir:false}});"
LC_ALL=C find build -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > BUILD.sha256
actual=$(sha256sum BUILD.sha256|cut -d' ' -f1); [[ "$actual" == 1ebaeb4486545c5a5f131bc605eade3d23f8eb79b022b21c8ce97ebff2672f84 ]] || { echo "Build differs; no stock claim" >&2; exit 1; }
[[ ${2:-} != --build-only ]] || { echo "PASS archived stock application build";exit 0; }
: "${CHROMIUM:?Set CHROMIUM to the Chromium executable; Python Playwright must be installed.}"
port=${PORT:-4711}; python3 "$here/serve.py" --root "$D" --port "$port" > "$D/serve.log" 2>&1 & pid=$!; trap 'kill "$pid" 2>/dev/null || :' EXIT
for i in $(seq 1 60);do curl -fsSI "http://127.0.0.1:$port/" >/dev/null 2>&1 && break;sleep .2;done
python3 "$here/capture.py" capture "$CHROMIUM" "$port" "$actual" "$D"
