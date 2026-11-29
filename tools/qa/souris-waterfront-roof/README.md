# Reproduce the original Souris roof footprint witness

This standalone observer copies the exact earlier player source that produced
the baseline. It never edits the shipping application. Checkout the project
with the original world assets, install the locked Node dependencies, and
install Python with NumPy, Pillow and Playwright for the separate checks.

From the repository root:

```sh
q="$PWD/tools/qa/souris-waterfront-roof"
d="$PWD/docs/qa/souris-waterfront-roof"
python -B "$q/qa/signed-optical.py" "$d/native.json" "$d/original-triangles.json" "$d/optical-sparse.npz"
out="$(mktemp -d)/souris-stock"
python "$q/prepare.py" "$PWD" "$out"
(cd "$out"; ./app/node_modules/.bin/tsc -p app/tsconfig.json --noEmit; node build.mjs)
python "$out/qa/serve.py" --port 4875
```

In another shell use the same paths. The browser is restricted to loopback.

```sh
export PEI_CHROME=/path/to/chrome-headless-shell
python "$q/qa/capture.py" 4875 "$out/raw" souris-waterfront-pass "$d/original-triangles.json"
python "$q/qa/souris-stock-plate.py" "$out/raw" "$d/original-triangles.json" "$out/native-comparison.webp"
```

A new software or hardware run may choose another genuine tick inside one of
the same 18/22/26 s apertures. Do not retime, change the route, or add a new row
to reproduce a desired result. The old canopy, geometry, terrain and
flight all remain in their original programs. A role check verifies original
visibility, not suitability of a replacement shell.
