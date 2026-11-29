# Westerly Prince: verify the original live crown inputs

The separate [woodland studio](../../art/western-prince-woodland/) models
191 reconstructed virtual tree slots, but its reference shrubs are not
scenery taken from the game. This stock-only test establishes which of
those ordinal-independent inputs are actually submitted by the ordinary
flight renderer in the same area.

The original geometry, material and flight camera still ran on the normal
renderer. The test observed one matching old crown draw and read back the
existing active GPU index, position, UV, stem and shape lanes. Their
actual bytes matched the same active CPU prefixes. No material was
replaced and no proof colors or alternate crowns were drawn.

| Fixed checkpoint | Real indexed canopy instances | Ordinary rows in focus | Exact 191-scope tuples |
| ---: | ---: | ---: | ---: |
| 303.0968 m | 13,022 | 216 | 191 / 191 |
| 653.4816 m | 14,855 | 216 | 191 / 191 |

The seven compared words are X, Y, Z, H, W, family and tone. The other
25 original focus rows are outside the nominated group. All values are
the simulator's existing inferred inputs, not a survey of real trees.
Both measurements used a genuine Begin from the fixed West virtual
departure and the ordinary Chase camera, without the optional survey
relief mode. This says neither how many individual roots are visible
from these views nor whether a proposed model may replace them. A [separate optical test](../west-native-crown-optics/)
records which original crowns were actually visible at two flight views;
it is not an art or product approval.

See the [native receipt excerpt](recorded-native.json) and the
[independent byte/roster summary](stock-owner-readback.json).

## Reproduce

Install the root locked Node dependencies first. Use a compatible
WebGL2 Chromium and a Python environment with Playwright, NumPy and
Pillow. The actual test output path must be unused. Build and record
from the original Q664 code baseline (current changes in this directory
remain outside the player) with:

```sh
python tools/qa/west-ordinary-crown-owner/replay.py \
  --checkout /path/to/q664-checkout \
  --out /tmp/pei-west-stock-crowns \
  --chromium /path/to/chromium
```

`--stage-only` checks exact built code without launching Chromium. The
tool only inserts observer code into a separate workbench. This
benchmark uses the supported WebGL2 software renderer and is not a
hardware performance claim.
