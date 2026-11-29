# Replay the banked Seacow roof comparison

This follow-up reuses the accepted single-house geometry and source pins from the [straight-flight study](../README.md). It never modifies the installed flight simulator or re-fits the source. The stronger [two-pose prelock](prelock.md) defines the input, camera, optical, lower-facade and exterior gates.

From the repository root, check the archived result without graphics or new source data:

~~~sh
python tools/qa/seacow-gable-168/piloted/capsule.py check docs/qa/seacow-gable-168/piloted tools/qa/seacow-gable-168/row.json
~~~

The compressed fixtures contain the unaltered 260×112 native context per pose and every changed RGBA word in each entire viewport as a sparse XOR. They do not reconstruct the full unchanged background; the original full PNG and decoded RGBA hashes remain in the receipt. Run `plate.py` with that capsule directory and a new output WebP to rebuild the artwork.

For the actual moving render, use Node 24, locked dependencies, Playwright with Chromium, Python, NumPy, SciPy and Pillow as in the [original generator](../README.md). The prepare command checks immutable original and instrumented main hashes and refuses an existing destination.

~~~sh
python tools/qa/seacow-gable-168/piloted/prepare.py /path/to/NEW-pilot-study
cd /path/to/NEW-pilot-study
(cd app && ./node_modules/.bin/tsc --noEmit)
node build.mjs
python qa/serve.py --port 4830
# In another local shell:
python qa/capture.py raw 4830 row.json
python qa/score.py raw row.json
~~~

The runner clicks the real Begin control and sends only a browser-trusted right-arrow key down and up during the predeclared windows. Both later exposures have neutral inputs; this is not the input-free route used in the earlier study. No simulated player or camera teleport, forced pose or terrain shortcut is used. Realtime hardware can reach the input and capture windows at slightly different times. Missed timing, geometry, role or image gates must be recorded as a failed run rather than steering the camera into a cosmetically better position.
