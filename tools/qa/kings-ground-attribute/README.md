# Original Kings woodland tone boundary, read-only causal witness

The published measurements are in [the Kings woodland ground seam record](../../../docs/qa/kings-ground-attribute/).
The exact locked scope is [PRELOCK.md](PRELOCK.md). This is not a repair or
configuration users can enable in the game.

From the repository root after installing the pinned dependencies:

```sh
q="$PWD/tools/qa/kings-ground-attribute"
d="$PWD/docs/qa/kings-ground-attribute"
python -B "$q/qa/signed-edge.py" "$d/native.json" "$d/edge-sparse.npz"
stage="$(mktemp -d)"
cp -a "$q/." "$stage/"
r="$stage/sealed-stock"
python "$stage/prepare.py" "$PWD" "$r"
(cd "$r"; ./app/node_modules/.bin/tsc -p app/tsconfig.json --noEmit; node build.mjs; sha256sum -c "$stage/BUILT.sha256")
(cd "$stage"; sha256sum -c SOURCE.sha256)
python "$r/qa/serve.py" --port 4876
```

The preparation reconstructs the exact original stock Q619 player plus just
the diagnostic delegate and original loader receipt. In another terminal use
the same paths, a local WebGL 2 Chromium, Playwright, NumPy, SciPy, and Pillow:

```sh
PEI_CHROME=/path/to/chrome-headless-shell python "$stage/qa/capture.py" 4876 "$stage/raw"
python -B "$stage/review/review-kings-ground-native.py" "$stage" "$stage/raw"
```

Only the trusted original Dispatch and its fixed 240 m and first advancing
companion windows are evaluated. No viewpoints may be adjusted to reproduce
an archival result. The compact archive records exact signed pixels in the
visible role support; it does not recreate the original full backgrounds.
The independent script consumes the complete original raw images and permits
a different natural tick inside each frozen window. The published run used
software WebGL; the original cause-attribution result remains inconclusive.
