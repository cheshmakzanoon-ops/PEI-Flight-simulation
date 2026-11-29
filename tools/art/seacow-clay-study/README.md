# Rebuild the detached Seacow Head clay comparison

This folder contains original Three.js material and native validation
instrumentation, not a playable scenery update. See the
[actual flight comparison and independent review](../../../docs/qa/seacow-clay/).
The original geometry source and data are those of the game at the pinned
revision. The scene has no downloads beyond the local checkout’s
existing files and no camera, clock, simulation or pilot overrides.

From the repository root with project dependencies available:

```sh
npm ci
W=$(mktemp -d)
bash tools/art/seacow-clay-study/prepare.sh "$W/seacow"
cd "$W/seacow"
python3 qa/serve.py --port 4819 &
SERVER=$!
PEI_CHROME=/path/to/chromium python3 qa/capture.py raw 4819
kill "$SERVER"
```

Capture needs Python with Pillow, NumPy and Playwright. Geometry and
program fingerprints, the old external wet and adjacent owner arms,
unchanged peer draw order, four-sample MSAA and exact restore are checked.
The two full old/fit PNGs for each pose are lossless. Each other arm is
stored as a sparse set of changed RGBA pixels applied to the actual
ordinary base frame; the reconstructed RGBA hash is checked.

The [frozen artist protocol](art-lock.json) fixes the geometry, route,
material-only scope and pixel limits. The earlier stock-fragment-hinge
failure and its exact ordinary-program correction are preserved in the
[preflight note](preflight-custody.md). No appearance scored in that failed
attempt. Review at actual flight size before treating numerical evidence
as an art pass.
