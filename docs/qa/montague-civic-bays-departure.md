# Montague former Town Hall departure

This is a separate optional start for the already-modeled former Town Hall
at 567 Main Street. It does not change any terrain, flight dynamics, roof,
building appearance, tree, river, or existing departure.

1. Start the local build and append `?departure=montague-civic-bays`.
2. Use Standard scenery and Chase at one of the two validated content
   viewports: **1080 × 700** or **1280 × 720**, DPR 1, with 4× MSAA.
   These are two exact tested sizes, not a range or a claim about all devices.
3. Wait for **Former Town Hall scenery: Ready**, then choose **Begin flight**.
   Look just below the aircraft. The three garage bays face north and
   separate into view as the flight approaches Montague.

The original higher **Montague River** departure is the fallback if the
close pass cannot be verified, you begin before Ready, or the view is not
supported. The separate Montague river bridge preview remains unchanged.
This is virtual sightseeing, not an aviation route.

[Original flight views](../../tools/qa/montague-civic-bays-scout/native-views.jpg)
show the existing model; there is no new photoreal town, building finish,
or 571 Main verandah treatment in this change. The scene uses the existing
signed building atlas and existing lighting. Source details and limits:
[former Town Hall model](montague-hall.md), [north original flight scout](../../tools/qa/montague-civic-bays-scout/).

Both original 1080 × 700 prelocked stock Chase views isolate all three panes: **84 / 73 /
72** and **173 / 152 / 127** fully assigned pixels at 319.849 and 378.920 m
of travel respectively. All other scenery, alpha and restored frames are
unchanged within each comparison. This is a route readability test,
not fidelity or performance certification. The largest connected pure
apertures still miss the separately frozen material gate, so no repaint
was made. The [exact evidence index](montague-civic-bays-departure-evidence.json)
pins the captures and the tested player artifact.

### 1280 × 720 verification

The [wider original flight views](montague-civic-bays-wide-views.jpg) show
the same model. In two independently locked native comparisons, at 320.422
and 378.347 m of travel, the three bays own **84 / 89 / 69** and
**173 / 155 / 137** fully assigned pixels respectively. No stock alpha,
other scenery or restoration changed. The separate [wider evidence
index](montague-civic-bays-wide-evidence.json) records the actual GUI
checks too: the HUD misses the bay area in both fixed flight windows,
both supported sizes return to fresh Ready, and a one-pixel miss, a
different device pixel ratio with the same backing dimensions, and a
real resize all use the ordinary River departure. This is not a claim
about frame rate, arbitrary screen sizes, new art or real-world flying.
