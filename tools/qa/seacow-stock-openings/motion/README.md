# Moving stock-window acceptance, detached only

This instrument reuses the original q03020 material test in the
[parent experiment](../). It adds sixteen fixed Chase frame times and
two complementary shader role reads to decode intact aperture coverage,
window identity and derivative band. No instrumented shader goes into
the game. The [pre-run lock](LOCK.md) defines the input, view, renderer
and optical gates.

Run from the repository root with the same local dependencies as the
[parent replay](../README.md):

```sh
python tools/qa/seacow-stock-openings/motion/prepare.py /tmp/seacow-motion
cd /tmp/seacow-motion
(cd app && ./node_modules/.bin/tsc --noEmit)
node build.mjs
python qa/serve.py --port 4845
# In a second shell inside the same detached directory:
PEI_CHROME=/path/to/chromium python qa/capture.py 4845 raw
```

This repeated full-frame WebGL readback can take several minutes on a
software renderer. Use a fresh output directory. If the wall cap ends
first, keep the partial receipt; neither missing slots nor warm-up
frames count. Pixels, simulation time, world/camera controls, candidate
or gates must not be changed to make a rerun qualify.

Run the second sparse-frame verifier and the separate exact interval
calculation from the project root:

```sh
python tools/qa/seacow-stock-openings/motion/check-sweep.py /tmp/seacow-motion/raw
python tools/qa/seacow-stock-openings/motion/interval-audit.py
```

The algebra checks shader footprint support and smoothstep limits; it
does not prove movement, whole-map adoption, physical window placement,
actual render cost, or an FPS gain.
