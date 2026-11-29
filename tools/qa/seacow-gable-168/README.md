# Replaying the Seacow gable comparison

This is detached rendering instrumentation for two genuine moving cameras. The source-qualified cap is not a claim that every edge, opening, shingle or present-day building was surveyed. The runnable checks do not require raw historical laser returns.

## Check the archived camera evidence

Python with NumPy, SciPy and Pillow:

~~~sh
python tools/qa/seacow-gable-168/capsule.py check docs/qa/seacow-gable-168 tools/qa/seacow-gable-168/row.json
~~~

Each compressed viewport delta stores sorted pixel indices and original four-channel XOR values. A native-scale context crop supplies the actual old values inside the exposed area. The original background outside is not shipped: only full raw PNG + decoded RGBA hashes are recorded. The separate old/new source/marker/restore XOR supports are retained for **every** viewport pixel, not just a screenshot crop. In the numerical replay, all untouched exterior background is replaced by a constant. Source-vs-candidate, marker differences, role colours on the house and the scope exclusions are reproducible; the original full-frame pictures cannot be reconstructed from this capsule alone.

## Rebuild the historical native test

Install the repository's locked JS dependencies; use Node 24, Three r187, Playwright with local Chromium, NumPy, SciPy and Pillow. The prep step requires Git history for the original application, then writes a fresh directory. It never modifies current Standard or starts a service externally. The source files under this directory are QA fixtures.

~~~sh
bash tools/qa/seacow-gable-168/prepare.sh /path/to/NEW-study
cd /path/to/NEW-study
(cd app && ./node_modules/.bin/tsc --noEmit)
node build.mjs
python qa/serve.py --port 4829
# Another shell, in the same study directory:
python qa/capture.py raw 4829 row.json
python qa/score.py raw row.json
~~~

The real ordinary app is booted with the existing Seacow departure only. It submits the real indexed lighthouse omission and true unmodified 272-row parent. The local roof program changes the 42 absolute vertex IDs of one original owner only, after original sort. It borrows the stock uniforms and retains its original fragment shading; diagnostic markers are deliberately different. The four original roof and ten original wall triangles are neither added nor removed. Version gates preserve the literal stock profiles, including approved sub-picometre JS projection rounding across engines; a foreign geometry/program is refused. Shader compilation costs are not benchmarked by the two optical frames.

Read the [numerical source protocol](author-protocol.md), [fixed optical acceptance gates](native-prelock.md), and [aggregate-only acquisition](../../../docs/qa/seacow-gable-168/source-aggregate.json). The approved model uses the locked historical source planes; the training-only offset for comparing the old stock shape is **not** a production height correction.
