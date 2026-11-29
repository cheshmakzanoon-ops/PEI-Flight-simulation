# Borden Standard aerial-transition depth verification

Two exact shader bodies are qualified, not an entire class of custom
materials. Run the offline source reconstruction with the locked npm
dependencies installed:

```sh
node tools/qa/borden-orthophoto/regenerate.mjs .
```

To replay the current later positive, create an empty directory outside the
repository, then stage the committed source and use Chromium with Python
Playwright, Pillow, and NumPy. Hooks run only on the disposable copy.

```sh
repo="$PWD"
work="$(mktemp -d)"
python "$repo/tools/qa/borden-orthophoto/stage.py" "$repo" "$work" "$repo/node_modules" HEAD
(cd "$work" && npm run build)
python "$repo/tools/qa/borden-orthophoto/capture.py" "$work" /path/to/chromium
```

Expect the first two resident-geometry holds to remain stock on the reference
software-rendered profile. The third actual Chase frame is compared with the
exact two-body denial at the same camera, unchanged source, independent sky
markers and a genuine transparent foreground obstruction. A skipped or held
result is not a successful later comparison.

## Observe ordinary rendering without changing its GPU timing

Use a separate empty output directory. No screenshot, canvas readback,
extra scene render, or explicit fence flush is requested by this fixture.

```sh
repo="$PWD"
work="$(mktemp -d)"
python "$repo/tools/qa/borden-orthophoto/passive-stage.py" "$repo" "$work" HEAD
(cd "$work" && npm run build)
for asset in art world wing.svg; do ln -s "$repo/public/$asset" "$work/dist/$asset"; done
python "$repo/tools/qa/borden-orthophoto/passive-capture.py" "$work" /path/to/chromium
```

The retained raw telemetry is labelled by an earlier generic trial script;
it is the upload-only run, with zero explicit flushes and the two exact
source digests listed in the score. The legacy earliest-view liveness
still has its own separate criteria.
