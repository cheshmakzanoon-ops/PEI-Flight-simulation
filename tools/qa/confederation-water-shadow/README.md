# Repeat the bridge water-shadow views

Run `npm ci`. Use a local Chromium supporting 4× MSAA WebGL2, Python
Playwright, NumPy and Pillow. Use a new directory for each capture so its
receipt is not overwritten.

~~~sh
W=$(mktemp -d)
python tools/qa/confederation-water-shadow/prepare.py "$W"
PEI_CHROME=/path/to/chromium python "$W/qa/capture.py" "$W" --kind flight --port 4778
mv "$W/native" "$W/ordinary"
PEI_CHROME=/path/to/chromium python "$W/qa/capture.py" "$W" --kind oblique --port 4779
mv "$W/native" "$W/oblique"
python tools/qa/confederation-water-shadow/verify.py "$W/ordinary"
python tools/qa/confederation-water-shadow/verify.py "$W/oblique"
~~~

The browser launches the usual **Confederation Bridge** departure with the
unchanged Standard scenery query, then uses the actual **Begin flight** UI.
Instrumentation is installed only in the copy and enabled with a browser
init flag, not an extra scenery option. It waits for the original renderer
and measures two separate ordinary Chase frames. The additional fixed oblique
pose is a supplemental renderer diagnostic, not a player frame.

The harness measures before/after RGB, alpha, exact restore, original-ocean
and effect support independently, queue adjacency, and occlusion by exact-depth
stock-order foreground geometry. The synthetic foreground is a test fixture
only. One final forced failure follows a successful draw and verifies stock
water RGB recovery. Optional fair comparison: run again with `--kind first-flight --dpr 1.5` in
a clean directory. Timings are opt-in (`--timing`) and synchronize the test GPU; the harness
interleaves same-scene stock/uncropped/cropped submissions; none of those
waits or diagnostic toggles is part of gameplay. Hardware and browser stacks
differ; these timing statistics do not certify a frame rate or latency.

[Recorded results and frame hashes](native-receipt.json).
