# Pavement split and attribute format are neutral in one exact frame

A real Kensington flight paused in Scenery at 243.565 m. Compare the intact
road, an unchanged 24-vertex patch with its original Int8 normalized lane,
the same patch with just that lane converted to numerically equivalent
Float32, dense flat retessellation, repeat and restore.

The original, both unsplit 24-vertex geometry controls, and restoration have
byte-identical opaque pixels. In both controls the road uses the original
linked program, raster settings and material; its original ordinal 155
becomes the 9,234-entry retained draw at 155 and the patch immediately at
156. The 75,264-entry ground draw remains at 148. The native buffer
witness records exact lane hashes, not merely matching draw lengths.

Only the dense flat retessellation changes pixels: 4,855 RGB, 40 at least
three values, maximum 7, zero outside the projected road. Repeat matches.
This isolates retessellation/rasterization at this camera; none of the
arms lower the road or modify the shoulder. Two real optional duplicate
transfer attempts still canceled despite successful responses on other
attempts. No transport or release gate is waived.
