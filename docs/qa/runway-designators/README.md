# Runway numbers | facing the right direction

The painted numbers on all three registered simulator runways were flipped top
to bottom. At Summerside, the approaching **05** looked like **02** in the old
ground view. The fix reflects only each number’s local drawing coordinates.
The numeral is now upright from its own end, including the reciprocal ends at
Charlottetown and Summerside.

![Summerside’s runway 05, before at left and corrected at right, from the ordinary game camera](ordinary-cysu.webp)

**Why this happened:** rows of the browser canvas advance *into* the runway
from the near end. Lettering drawn in its normal desktop orientation has the
top nearer the aircraft rather than farther away. The runway material already
accounts for the texture upload’s vertical flip, so changing the terrain UVs
would also have turned other markings around. Only the glyph frame changed.
The existing 58 m text anchor, canvas dimensions, reciprocal rotation, runway
geometry, paint colours, lighting, sampling and flight controls remain the
same. A reflected shape does **not** keep precisely the old ink footprint:
part of the difference near the threshold is previously covered edge paint
showing again. This does not establish the current markings of a real airport.

## What the pilot sees

- [Charlottetown 03: ordinary Chase view](ordinary-cyyg.webp) and
  [Summerside 05: ordinary Chase view](ordinary-cysu.webp) are unresized,
  lossless pairs from the simulator after selecting the standard airport
  departure and pressing **Begin flight**. Both runs leave the aircraft,
  pilot state and camera unmodified.
- [Charlottetown 28: close orientation diagnostic](registered-28.webp) makes
  the original reversed **2** especially clear. This is an isolated registered
  runway plane, rendered with the stock terrain’s texture-coordinate formula,
  not another captured flight. The camera looks along 28 from above a point
  11 m inside the runway end.
- The [native atlas receipt](atlas-receipt.json) tests all six numbers: **03,
  21, 10, 28, 05 and 23**. Against an independently drawn upright template,
  the old atlas scores best as an up/down mirror and the revised atlas scores
  best upright for every end. Exactly **6,635 of 786,432** RGBA texels differ
  in this Chromium run; none are outside the six number regions. Results use
  the installed canvas font, not an airport-specific stencil or a survey.
- The [ordinary-flight receipt](ordinary-receipt.json) records equal draw
  counts, equal triangles and pixel-exact restoration within each test.
  Original-to-corrected frames changed **8,769 pixels at Charlottetown 03**
  and **13,366 at Summerside 05**. These are per-view observations, not
  cross-machine performance figures. In two further flights, independently
  colouring the six predefined numeric regions gave **23,271 / 44,538**
  visible guard pixels. **None** of the 8,769 / 13,361 number differences in
  those second captures fell outside that guard.

## Repeat the checks

The normal Node test suite checks the physical orientation for both ends of
every registered runway, including the saved text anchors. For the separate
actual browser/renderer replay, use Node with the locked dependencies,
Chromium, and Python with Playwright, NumPy, Pillow and SciPy:

```sh
npm ci
node --experimental-strip-types --test test/runway-designator-orientation.test.ts
python3 tools/qa/runway-designators/replay.py \
  --chromium /path/to/chromium --out /path/to/a/new/temporary-directory
```

The replay runs the real game in a temporary checkout, through a localhost
server with byte-range support. It captures original/corrected/removed/
independently coloured number regions and restores the prior map within one
synchronous comparison. Device, font and asynchronous scenery residency may
change exact counts; the orientation, same-frame geometry and locality checks
are the relevant invariants.
