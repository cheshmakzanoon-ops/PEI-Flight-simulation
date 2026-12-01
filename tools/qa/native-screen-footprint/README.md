# Closed-pixel projected support

This offline geometry helper asks whether a known original triangle could
contribute one or more samples to a pixel. It clips original homogeneous
triangles to the viewport, then tests intersection with the closed pixel
square using both screen axes and every triangle edge axis. It does not
measure a sample pattern, shader coverage, ownership, or foreground depth.

A center-sample mask, even after a one-pixel dilation, can miss the sample
support of a thin acute tip. A pure bounding box can admit apparent changes
outside the triangle. This helper handles both cases without introducing
a screen-space tolerance other than floating-point roundoff. The 4× MSAA
position-only support is still deliberately a superset. For an actual
visual change, independently establish the right original draw, current
material, and foreground or role attribution.

## Souris diagnostic

A full-scene test of weathered asphalt on Colville Street remains **held**.
It captured the true paints, but one diagnostic-only pixel at the sharp tip
of the already released adjacent bend escaped the center+dilate observer at
each view. In both cases the pixel square intersects the original signed
bend, and the candidate and stock RGB are identical there. No material
change falls outside the physically projected source road squares. The
separate signed donor and sufficient body-coverage requirements also did
not qualify, so this is not a result that installs the material or alters
the old score. [Captured diagnostic facts](souris-observation.json).

Run the independent synthetic fixtures with Python and NumPy:

```sh
python tools/qa/native-screen-footprint/footprint-test.py
```
