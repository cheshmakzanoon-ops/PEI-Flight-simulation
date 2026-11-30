# Building shadow optics: rechecked in current Three.js

![Charlottetown: a fixed scene with the building cast pass off and on](charlottetown-replay.webp)

The test now installs on the actual main-scene continuation and can
load the checked-in art factories used by the current build. The
old text anchor matched a second render helper, and the isolated QA
checkout had no access to current imported art. No player setting
or shipping renderer changes in this checkpoint.

In the same legacy daylight profile, the actual 720 × 450 WebGL
comparison changed more than one RGB level at **10,315 pixels**.
The main draw census was unchanged (193 calls and 571,189 triangles).
An active refresh used five separate depth draws and 61,570 caster
triangles. The upper 80 rows remained exact. The shader-outside-range,
owner evicted, and restore checks matched their respective original
readbacks. A separate flat synthetic receiver had **zero** false
shadowing on 324,000 reference pixels; the known blocker correctly
darkened 11,356 interior pixels and none of 291,564 protected
lit pixels. The tests distinguish real per-pixel optical response
from selecting a UI mode or winning a software timing loop.

[Measured receipt](charlottetown-replay.json)

Run the isolated fixed-pose tool against a prepared checkout:

```sh
python tools/qa/building-shadow-receivers.py --checkout . --views charlottetown \
  --chromium /path/to/chromium --out /tmp/fresh-pei-shadows
```
