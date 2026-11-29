# Original Souris Town Hall: which frontage pixels are visible?

This [separate continuation of the native stock-roof check](../souris-civic-roof-stock/)
draws the exact original Main Street face as a colour-coded diagnostic.
It does not add a sandstone finish or change the roof. The other
Souris buildings, protected Crockett House index, game geometry,
aircraft, time and camera remain as they were in the original frame.

| Native stock Chase view | Original façade pixels with full ownership |
| ---: | ---: |
| 538.818 m from the virtual start | 1,746 |
| 561.143 m from the virtual start | 1,513 |

![Original native crop alongside the exact opposed-role render's first code](evidence/frontage-original-and-role.png)

The two opposed colours and an exact same-frame neutral and stock
restore show that these counts belong to the two literal original
frontage triangles, not a separate texture or projected decal. No alpha
or exterior RGB changed. Exact prior P, roof-tag, and E bytes were
checked, all seven live shader vertex lanes kept their original
buffers, and the six absolute three-dimensional face points were
verified independently. The other already-installed Crockett rendering
continues to own its disjoint geo-index scope; it isn't toggled off.

This counts the *whole original face*. It does not license colouring
old windows, prove how much opaque masonry remains inside their
existing filter footprints, qualify the separate dated sandstone material
study, or change unresolved roof shape or ground contact. The
[native receipt](evidence/native-receipt.json), [holdout point identities](evidence/front-proof.json)
and [original optical result](evidence/front-stock-optics.json) preserve
those distinctions.

With matching Q670 code and root dependencies installed, run the test
on a compatible local WebGL2 Chromium with Python Playwright, Pillow,
NumPy and SciPy:

```sh
python tools/qa/souris-civic-front-stock/replay.py \
  --checkout /path/to/q670-checkout \
  --out /tmp/pei-souris-stock-front \
  --chromium /path/to/chromium
```

Use a new output path. `--stage-only` verifies the exact detached build
without launching Chromium. Nothing here is imported by the player.
