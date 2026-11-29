# Seacow motion QA: verify the actual old wall cell

This supplements the [detached sixteen-frame study](../../../tools/qa/seacow-stock-openings/motion/README.md).
It makes no change to Standard scenery, stock walls, textures, geometry, contact,
or shader behaviour. The numbers describe simulated windows on signed original
wall charts, not measured windows at actual properties.

The two role renders assign complementary red endpoints and encode a
window identifier and a footprint-width band in green and blue. Exact
red endpoints confirm that every contributing coverage sample received
a role colour. They do **not** guarantee that all samples came from a
single original window. A resolved mixture can have a legal-looking
green and blue code. Treat those codes as candidates.

A separate source-side replay regenerates the twelve signed q03020 wall
charts with Three r187 and the original packed building atlas, verifies
the original position and UV words and the old active lighthouse index,
and independently clips each original face in the original UV grid to
its allowed cell. It projects the result through the recorded native
camera, clips at all six view-frustum planes, and intersects each
candidate's closed one-pixel square with **every** signed cell. A candidate
certifies geometry only if exactly one has positive area and that cell
matches the code. No padded rectangles, new material, or visibility
inference from a centre ray. Hidden neighbouring geometry may make
a pixel ambiguous; the verifier discards it rather than deciding which
surface should have won.

In the [first actual 11-frame flight](motion-first-flight.json), 642
pixels met the complementary endpoint gate. **463** matched only their
physically possible registered cell; **179** lay in the support of
multiple cells. Seven of those ambiguous cases did not intersect the
decoded cell itself. This does not identify the exact subpixel mixture or
certify a phase change by itself. The incomplete flight still lacks
the required three-band progression on the same window. No default
adoption, performance or visual fidelity claim follows.

[Per-frame independent result](motion-physical-cell-first-flight.json) ·
[Compact replay inputs](motion-physical-cell-first-flight.json.gz)

## Replay without a renderer

Run from the repo root with Node 24, the existing dependencies, and
Python with NumPy and Pillow:

```sh
audit=tools/qa/seacow-stock-openings/motion
out=$(mktemp -d)
node "$audit/emit-stock-wall-cells.mjs" "$PWD" "$out/stock-cells.json" browser
python "$audit/verify-physical-cell-ids.py" \
  docs/qa/seacow-stock-openings/motion-physical-cell-first-flight.json.gz \
  "$out/stock-cells.json"
```

The compact capsule carries only the signed first-run camera matrices,
the original receipt hash, and screen indices and encoded codes of
full-role pixel candidates. It does not carry images or real field
data and does not, alone, authenticate how the renderer made them.
The checker also takes the original raw run directory as its first
argument. That mode rebuilds both complete RGBA arms from their sparse
recordings and checks their original hashes before deriving the pixel
candidates. If supplied, `--write-capsule` saves the same compact inputs.

A full motion qualification still requires every predeclared timed
sample, at least two uniquely matched pixels of the **same original cell**
in each qualifying exposure, at least three qualifying exposures per
band, and all original ramp, retained-window, alpha, isolation, queue
and restoration gates. This geometric witness cannot replace those
checks, determine source acquisition, or authorize live deployment.

For a **new** diagnostic, the [opposed binary role helper](../../../tools/qa/signed-msaa-roles/)
shows how to refuse arithmetic mixtures of otherwise valid role codes.
Its fixtures are synthetic; they do not change either captured run.
