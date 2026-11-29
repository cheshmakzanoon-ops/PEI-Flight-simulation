# Hunter River: what the measured rise looks like in flight

![Stock and measured height-only results at the same Chase frame, with a magnified detail below](../evidence/native-hunter-comparison.webp)

This is a **detached geometry-to-render test**, with no feature available in
the player build. The measured rise is real in the submitted Three.js draw,
but it is barely visible without magnification. The neutral retessellation
and the height change use the same new topology and the same imagery,
materials, lights, trees, aircraft and native camera.
It does not meet a visual production bar on its own.

At two unassisted Chase samples, approximately **275.5 m** and **328.2 m**
from the trusted Standard departure, **106** and **191** display pixels
respectively changed more than two levels in any RGB channel from
the exact same-topology zero-height comparison.
Old vs zero had **zero** pixels above two levels.
The earlier 276 m sample measured **99** and failed the original
100-pixel gate; the two stricter captures above do not erase that result.
Neither establishes robust visibility across close natural camera positions.
At most six display codes changed in either strict height-only sample.
See the [independent comparison](../evidence/native-hunter-independent.json).

## Custody

The eight comparison arms share the ordinary projector, the world's
stock contact surface and verified land program. The normal attribute is
not active in the linked shader. Changes are isolated to one live
original N112 draw and add **836 triangles without adding a draw**.
The shader marker selects the same existing primitive owner **after**
the ordinary queue sorts; no textures are cloned or revised. Its two
palettes expose the conservative support, not a changed color treatment.
The optional result records exact archived replacement words and unchanged
live exterior words separately: live adjacent LOD stitching can change the
complete old buffer hash from the offline archive. Stock restore and the
immediately drawn ordinary primary are byte-identical. No significant
changed pixels were found outside the independent projected old/new affected
triangle support. One-code differences are not treated as robust visual
changes. Elevation validation and live collision admission were not done.

## Rebuild the isolated app and replay

Run from the repository root with `npm ci`, Python with NumPy, SciPy,
Pillow and Playwright, and a local Chromium executable. This builds
just the historical app source, with the review hook patched solely
inside a new scratch directory. Serve only to loopback; it never calls
an imagery provider. Ordinary simulation state is not overridden.
Full software-rendered runs may take several minutes; avoid running
multiple Chromium or full test suites concurrently on a small system.

```sh
Y=$(mktemp -d)
Q=tools/terrain/inland-focal-scout/hunter-prospect/native
bash "$Q/prepare.sh" "$Y/hunter"
PEI_CHROME=/path/to/chromium python "$Y/hunter/capture.py" "$PWD"
```

Raw frames and receipt remain under that scratch directory. An ordinary
flight's real render timing can move the exact capture a few metres;
preserve and report any sample that misses the displayed visibility
threshold rather than moving the threshold.
