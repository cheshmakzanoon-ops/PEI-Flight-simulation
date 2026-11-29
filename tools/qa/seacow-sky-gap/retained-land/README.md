# Replaying the Seacow colour-only ground comparison

From a checkout containing this study, Python 3 with NumPy and Pillow can check the bundled [two-frame evidence](../../../../docs/qa/seacow-sky-gap/retained-land/README.md) without starting a browser:

```sh
python tools/qa/seacow-sky-gap/retained-land/capsule.py .
```

The compact archive contains the true native-scale region, each signed palette/crop XOR, plus the lossless **entire 1080×640 RGBA XOR** for actual change and rollback. The rest of the old background is not shipped. Its full native PNG and decoded SHA-256 are recorded rather than reconstructed by this command.

## Rebuild the historical executable

Install the repository’s locked dependencies (Three r187) and use a new output directory. The builder reads the recorded application commit without altering the working branch:

```sh
bash tools/qa/seacow-sky-gap/retained-land/prepare.sh /path/to/NEW-study
cd /path/to/NEW-study
(cd app && ./node_modules/.bin/tsc --noEmit)
node build.mjs
python qa/serve.py --port 4828
# In another terminal, from the same new directory:
python qa/capture.py raw 4828
python qa/score.py raw
```

The capture uses Playwright + Chrome (`PEI_CHROME` may specify an installed executable), waits for genuine Standard readiness and clicks **Begin flight** on `?departure=seacow-head-coast`. It does not move the camera or plane. Actual wall-clock scheduling can differ; a new capture is not expected to have byte-identical scenery timestamps on another computer. In `raw/receipt.json`, check `strictBoth`, source identities, both restored full frames, linked actual default depth state, ordered queues and all palette controls; every restorable wet/opaque/alpha requirement must pass. Never replace thresholds with what a new machine happened to produce.

The source-only clipped polygon is in `SOURCE.json`, with its immutable `PRELOCK.json`. To reproduce it without changing the archived source file, first use the [original stock emitter](../emit.mjs) to produce old terrain/bank buffers and `pins.json` as in the [base replay](../replay.py), then run `python geometry.py PATH_TO_PINS ORIGINAL_STATCAN_GEOJSON` using Python GDAL/OGR + NumPy. With the complete original native study folder available, `python independent.py RAW_DIR THIS_TOOL_DIRECTORY GEOMETRY_PARENT_CONTAINING_RAY_DIR` independently verifies the linked sample evidence and true closed projected polygon. No remote data or physical hydro survey is required.
