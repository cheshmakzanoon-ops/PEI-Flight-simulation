# Souris Town Hall: original roof in the real waterfront flight

The existing town route flies past a generic building with a flat roof.
The [detached sandstone exterior and measured-roof workbench](../../art/souris-town-hall-study/)
is not yet seated in the playable map. This test identifies only the
exact original roof, without changing the scene or assuming clearance
to install any authored part.

![Unaltered crop from the later ordinary stock flight view](evidence/561-original-civic-crop.png)

Two actual Standard Chase frames, at **541.108** and **561.143 m** after
genuine Begin, had the same four original flat roof faces at virtual
world elevation **27.3104 m**, from tile `q130331`, source feature 72.
Their uncropped mathematical projected areas were 939 and 1,317 pixel².
Those are original triangle projections, not proof of visible rendered
foreground ownership or a range for real aircraft. A [separate native front-face check](../souris-civic-front-stock/)
identifies the original Main Street façade pixels without changing the roof.

The earlier attempted recorder assumed that the original building tile
was always nonindexed, as it is while stationary in Dispatch. It stopped
before any flight frame. In the two live flight views, the same current
tile had an independently checked existing Crockett House index that omits
exactly 48 vertices in a wholly different feature. The exact draw used
34,203 indices and retained the Town Hall’s original roof vertices
`[4902,4914)`. The current GPU position, roof-tag and index arrays
matched the source native buffers. The prior [refusal](evidence/initial-held-receipt.json)
and [Dispatch schema](evidence/dispatch-cpu-schema.json) stay separate.
No other building was hidden or toggled to make the result pass.

See the [live typed draw receipt](evidence/native-receipt.json) and
[roof projections made with its actual cameras](evidence/roof-apertures.json).
The survey’s unresolved upper-east roof shapes and supporting
foundations still block applying the whole exterior. Nothing here
adds paint, real building details, physical roof accuracy or a new
feature to the simulator.

## Reproduce the original observer

From exact Q669 source with root dependencies installed, use local
WebGL2 Chromium and Python Playwright, NumPy and Pillow:

```sh
python tools/qa/souris-civic-roof-stock/replay.py \
  --checkout /path/to/q669-checkout \
  --out /tmp/pei-souris-stock-roof \
  --chromium /path/to/chromium
```

The untouched checkout never imports this test. `--stage-only` verifies
the exact temporary build without a browser. The prior failed schema
case is not rerun. The neutral-path source forecast is available
separately to explain the original observation windows:

```sh
node --experimental-strip-types tools/qa/souris-civic-roof-stock/forecast.mts . /tmp/souris-camera-envelope.json
```
