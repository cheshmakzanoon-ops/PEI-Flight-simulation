# Which original Western Prince crowns reach the pilot's view?

[The stock input check](../west-ordinary-crown-owner/) found 191
nominated virtual tree rows in the live renderer. It did not establish
which tree's foliage was actually visible. This separate, stock-only
diagnostic traces exact original visible roles without modifying the
underlying environment or creating a new player feature.

| Actual ordinary flight checkpoint | Single-owner pixels | Distinct old crowns contributing | Crowns with at least 40 single-owner pixels |
| ---: | ---: | ---: | ---: |
| 303.097 m from the virtual start | 3,811 | 187 | 13 |
| 650.690 m from the virtual start | 12,977 | 146 | 124 |

Seven reached 40 at **both** views; the per-view criterion did not
require it to be the same ten. These are ordinary virtual simulator
crowns, not known individual physical trees or a survey. The count
includes only whole output pixels that could be assigned to one
nominated root. Mixed coverage is excluded.

![Exact crop of ordinary Western Prince and its magenta stock foliage diagnostic](650-native-role.png)

The right-hand colors are **not new art**. Opposed full-color and
three-bit ID arms run on the same original stock geometry, in the same
original room and camera instant. The original ground, aircraft, off-scope
crowns and foliage alpha are unchanged. The 12 PNG and native readback
pairs at each checkpoint, exact neutral render and exact stock restoration
confirm what the output can support. An independent decoder also requires
each counted pixel to intersect its exact projected original card, with
no dilation of the per-owner acceptance area. No selected owner lies
outside that undilated scope.

A [separate linker probe](DRIVER-CORRECTION.md) diagnosed a software-WebGL
enumeration difference without retrying the original held capture. The
final check verifies the real canopy and exact owner-table upload are bound
to the local marked draw, all four real original attribute lanes retain
their original buffer handles, and no spurious bindable input is admitted.
See the [thresholds](PRELOCK.md), [native receipt](native-receipt-summary.json)
and [exact visible counts](optical-stock-score.json).

This does not install new trees, certify visual appearance, qualify an
alternate shader or claim hardware frame times. Run the recipe from the
matching Q666 source with root dependencies installed, a compatible WebGL2
Chromium and Python Playwright, Pillow, NumPy and SciPy:

```sh
python tools/qa/west-native-crown-optics/replay.py \
  --checkout /path/to/q666-checkout \
  --out /tmp/pei-west-old-crown-optics \
  --chromium /path/to/chromium
```

Use a new output directory. Add `--stage-only` to check the exact detached
source build without launching Chromium. No runtime import or new game
route comes from this directory.
