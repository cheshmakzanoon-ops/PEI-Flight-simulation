# Aperiodic detached Seacow clay study

This test material affects only the original signed seven shore quads
near Seacow Head. It does not modify a terrain asset or the live runtime.
The independently reviewed scope and appearance results are in
[the Seacow evidence archive](../../../../docs/qa/seacow-clay/).

- `--aperiodic` reconstructs the V3 alternative, with V2 as the
  same-frame mask control. Its lone measured frame failed the locked
  brightness limit and the capture exited early.
- `--filtered-aperiodic` reconstructs V4, with V3 as the same-frame mask
  and color control. It uses analytic phase derivatives for the
  distorted marks, directional projected footprints for fine detail,
  and 0.72 of the art layer versus V3's 0.84. Its two independently
  validated captures do not authorize default-flight adoption.

From this repository after installing its existing dependencies:

```sh
bash tools/art/seacow-clay-study/prepare.sh /tmp/seacow-v4 --filtered-aperiodic
cd /tmp/seacow-v4
python3 qa/serve.py --port 4819
```

Run `PEI_CHROME=/path/to/chromium python3 qa/capture.py raw 4819` from the
same detached directory in another terminal, with Playwright, Pillow
and NumPy available. The capture verifies lossless changes against the
real frame before emitting hashes. It uses the original public terrain
resources and original pinned Three.js shader for the seven quads.
Absolute pose times, scores, and raw PNG digests belong to the archived
native run; a reproduction must still pass the same mask and negative
controls on its own measured frames. The V3 and V4 predeclared checks
live next to their respective implementation. Run the analytic
gradient check with `node v4/verify-phase-gradient.mjs` from this folder.
