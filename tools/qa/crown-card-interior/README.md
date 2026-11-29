# Synthetic tree-card interior: standalone Three.js method

This directory is an isolated test app, not imported by the PEI simulator. See [the native evidence](../../../docs/qa/crown-card-interior/README.md). Its original shader directory preserves the unmodified stock shader pair. The old texture, both trees, all donors and all scene objects are fabricated. Winning branches must be closer than the original receiving card, in that root’s current private chart. The original card alone decides which samples the scene sees and at what depth.

## Recreate

Use Node 24, Three.js r187, the Vite and TypeScript versions in this study’s package manifest, Python 3 with Playwright, Pillow and NumPy and WebGL2-capable Chromium. To reuse the matching installed repository dependencies in a fresh checkout:

    cd tools/qa/crown-card-interior
    ln -s ../../../node_modules node_modules
    node --experimental-strip-types qa/emit.mjs source
    npm run check
    sha256sum -c FROZEN.sha256

The emitter recreates the synthetic triangle, color, normal and primitive arrays, the complete old texture and all twenty-two physical-camera matrices from the archived source. If the prelocked bundled bytes or generated data differ, check versions rather than tuning to a screenshot. No source downloads are needed once dependencies are installed.

Serve only this synthetic dist on loopback (for example, python3 -m http.server 4874 --bind 127.0.0.1 --directory dist). In another process:

    PEI_CHROME=/absolute/path/to/chromium python3 qa/capture.py 4874 native-new
    python3 qa/score.py native-new > score.jsonl
    python3 qa/compact.py native-new score.jsonl observations-new.json
    python3 qa/plate.py native-new center-native.webp

A trusted local button starts a controlled camera sequence; the advancing index does not allow a pose retake. Allow several minutes and 250 MB output headroom. The driver compares every PNG with its actual bottom-up GL readback and records actual program, VAO, depth and scene ordering. The auxiliary captures are direct numeric bytes, not canvas-reencoded data. Hundreds of full native frames are deliberately not bundled. The source seal covers the original pre-output program and its reproducible artifacts, not later scoring or narrative additions. Results are not a hardware benchmark or a production memory/performance budget. No game or network data is used.

The independent CPU projection traces complete original card geometry and true contributing atlas taps at fixed world stations; it compares both lateral and forward calibrated views. After generating the original artifact files in this directory, run:

    python3 independent/independently-read-archive.py . native-new --manifest a56586479ebfa44e4853581291c94465c0b434bf037d20c34149ba12aaf6222c > independent.json

See also the separate partial-coverage diagnostics. The mixed shadow marker is not the original transparent shader: the copied marker used DoubleSide for both of the renderer’s actual front/back passes. Its resolved blended endpoint cannot be treated as the real shadow’s opacity or proof of per-sample permutation.
