# Ferry logarithmic depth compatibility workbench

The detached ferry's studio uses conventional perspective depth. The flying
game uses Three.js logarithmic depth for stock land and ocean. Importing the
studio material directly could make a distant surface hide a near ferry. The
optional adapter here adds the ordinary r187 log-depth shader chunks to the
original opaque subject, including its earliest fragment-return path; it
does not add a water, reflection, decal, shadow, lighting or movement system.

A real 1200 × 760, four-sample Mesa EGL run uses the exact closed subject
attributes and compares it with common-log-depth opaque planes at 128 and
440 m. Reversing submission order left both valid outcomes unchanged.
The far plane preserved all 6,143 subject pixels (5,743 with full coverage).
The unadapted material incorrectly lost all 6,143 pixels behind that same
far plane. These are native role frames, not maritime scenery or a performance
claim. This test fixes neither a world placement nor a render-order policy
for translucent water. No runtime code imports this adapter.

The replay verifies the actual attribute format and byte extent before every
submission. The paint-role lane is unnormalized unsigned byte, not Float32.
Earlier depth-only evidence used the wrong binding type for that lane. The
corrected replay independently reproduces the four depth frame hashes and
adds a fifth capture with 2,060 visible role-only raised-aperture pixels to
prove that the linked role lane is active and useful.

[Exact run receipt](native-depth-receipt.json)

After installing the same dependencies as the parent studio, invoke from
the repo root with a new output path:

```sh
bash tools/art/mv-confederation-exterior/depth/run.sh /tmp/new-pei-ferry-depth
```

The runner produces five native PNGs in the named directory and prints
decoded evidence to stdout. The current fixture uses OpenGL ES 3.2 Mesa
software (see receipt); compare full-frame decoded hashes on matching
drivers. It makes no network requests. Before considering an optional
virtual exhibit, independently test signed wet scope, live opaque
water/land depth, exact restoration and ordinary free-flight views.
