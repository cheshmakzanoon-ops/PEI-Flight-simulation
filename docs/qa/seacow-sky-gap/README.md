# Seacow Head: a line of sky through the original shore

![Two undistorted sections of the original coastline in the ordinary Chase view](stock-slit.webp)

**Decision: leave both the shoreline and ocean alone.** The pale line is consistent with the underside of the old sky showing through the scene. Two possible geometry fixes fail different ownership checks. Neither was submitted for a draw. The independent [clay material study](../seacow-clay/README.md) shades existing faces; it does not close this gap.

## What the existing flight showed

On the unmodified **Seacow Head Coast** departure, 80 pixels at 16.02 seconds and 141 at 18.08 seconds exactly match the Three.js r187 horizon-sky result (sRGB 201, 210, 216). At all 221 pixel centers, the original terrain was clipped, the original curtain missed, and the original ocean's local land/water field rejected water at its own plane. At 219 centers the view crossed the upward extension of a known curtain **0.19–1.22 m above its real top**; the remaining two are not attributed to that mechanism. On the 39 and 94 most stable pixels, both reflected four-sample test patterns and the center were empty. This is a CPU geometric explanation for genuine GPU images, not a readback of the driver's unknown per-sample provenance. Water, foam or beach color should not be inferred from a white pixel.

## Why not fill it?

1. **Meet the terrain on the original crest.** The exact old crest/terrain gap on faces 1236 and its neighbor 1221 represents 36.09 m² before the guard. Requiring the complete source-filter uncertainty rectangle to remain on ground removes all of 1221 and leaves just 9.45 m of 1236. Across those 9.45 m, there were **zero robust blank rays on either flight frame**; a single later center grazes a mixed edge. No fill was displayed. The [independent dry-interval checks](crest-independent.json) and [undrawn witness](undrawn-crest.json) preserve what failed.
2. **Move inward to the signed positive contour.** These two original texture cells touch only at a diagonal corner. Its original byte is 128, meaning zero, not the required positive 129. **No continuous strictly positive path** in the union of the two cells reaches both interiors. Adjacent cells were not borrowed, endpoints were not moved, and the threshold was not relaxed. [Independent original texels](inward-independent.json).

These are diagnoses of one virtual bank and two game cameras. They say nothing about present tides, real water extent, geology, or aviation. This archive adds no runtime code, changes no visual material or simulation contact and is not a game feature.

## Recheck

With Node 24, installed project dependencies and Python 3 with NumPy and Pillow, run:

```sh
python tools/qa/seacow-sky-gap/replay.py .
```

The checker reconstructs the actual stitched 8-14 mesh, original curtain batch and signed cover, then verifies both decisions. For the complete optical replay, pass `--raw /path/to/original-stock-capture` for the two full old RGB and role pairs whose SHA-256 values are in the [source receipt](source-receipt.json). The small image here is a cropped illustration, not a substitute for the full native optical test. These source files are pinned to original renderer semantics; an incompatible new world implementation should fail instead of silently rebaselining.

## Follow-up tests

- [Why an ocean fill would be wrong](ocean-plane.md): every sampled historical gap footprint is inside the original land polygon.
- [Restore only existing terrain colour](retained-land/): a detached test partly closes the slit in two real flight frames, without altering the original water. Not shipped.
