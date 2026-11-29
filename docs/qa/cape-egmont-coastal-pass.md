# Cape Egmont coastal pass

Choose **Cape Egmont · coastal pass** in Dispatch (Prince County), or select it in
the Atlas. The Standard bookmark is `?departure=cape-egmont-coastal-pass`.
The simulator starts already flying east over the Northumberland Strait,
at 64 virtual metres above its starting surface. It uses existing terrain,
shoreline, water, buildings, aircraft and contact. There is no separate option,
readiness prompt, new art or altered seat. The existing stream can still use its
ordinary fallback; choosing the route is not a promise that every streamed
building is ready.

The [unaltered compiled player](../../tools/qa/cape-egmont-stock-course/ordinary-compiled-entry.json)
started the bookmarked flight and traveled more than 660 m with no
controls. Dispatch selection and the Atlas **Fly from here** launched
the same course. Standard and Detail keep their original menu order
and default, with exactly one Cape Egmont row appended.


The [detached tower and cornice](cape-egmont-cornice-study.md) are **not**
installed; the original mapped building remains exactly as it was. This
departure is virtual sightseeing only, not navigation or real-world clearance.

## CPU checks, not rendered samples

The exact spawn is longitude −64.14312980659052, latitude 46.402723545106895,
heading 90° east, 64 m above original sea. Replaying the actual fixed-step
solver and original `World.surface` reached the first positive Cover at
615.04 m, with minimum body-to-contact height 62.53 m through the fixed
course. Those are properties of the in-game atlas, not survey measurements.

The signed q0230 atlas range `[188124, 188124 + 33089)` decodes 741 original
rows. The original nonindexed resident q0230 has 42,441 vertices. Its /258
roof and wall span is `[17226,17283)` (five roof and fourteen wall triangles).
The original nearby /38 control is `[2376,2424)`. The complete P/N/UV/color,
top and facade bytes and all role-local attributes are authenticated; ordinal
tagging for this CPU receipt is independently byte-equal to the plain loaded
resident. The binding original land patch is `4-13`; its unstitched CPU
N112 geometry is not a claim about live seam words. No mask, terrain grade,
authored structure, textures or collision are added.

Run from the repository with Three r187 installed:

```sh
node --no-warnings --experimental-transform-types tools/qa/cape-egmont-stock-course/verify.mjs
node --no-warnings --experimental-transform-types tools/qa/cape-egmont-stock-course/verify.mjs --next-lon-word
```

The second receipt models a specified adjacent Float64 longitude scale (only
the full source tuple may qualify later), not a measured browser profile.
The proof reads the checked-in stock assets only.

## Recorded first-paint approach and exit

One trusted default **Begin flight**, no controls/camera toggles/teleport
or simulated-RAF change, ordinary **Chase** with 53° vertical lens,
1080×700 render pixels at DPR 1, real 4× multisampling. Capture the first
actually painted flight frame in each half-open range of displacement
from the unmodified spawn: `[420,426.5)`, `[535,541.5)`, `[820,826.5)` m.
The first two windows are positives and the third is a true exit. An absent
window or target is a refusal, not a reason to move the camera.

In the first two windows assert genuine old /258 roof and wall, the original
nearby /38 role, and original ocean, ground and aircraft. In the last, retain
the original q0230 stream and genuine controls, but both building roles must
produce no signed contribution and their full old triangles must be out of
clip. An observer may use same-draw, opposed opaque diagnostic colors and
must verify original/off/restore RGBA (including alpha), exact matched queue,
actual transform and whole typed attributes, zero unpadded role spill, no
asset errors, and unchanged attachment and viewport for all arms. The first proposed line was rejected because the nearby house was behind
the original plane. The separate north-offset line passes the same exact
qualifying windows. The applied change is the real virtual start, not a
different chase camera or a re-timed picture.

| Actual travel | Original cap pixels | Original walls | Nearby house |
| --- | ---: | ---: | ---: |
| 424.919 m | 13 | 492 | 221 |
| 538.863 m | 79 | 1,378 | 626 |
| 822.621 m | 0 | 0 | 0 |

Both positive views still fly over old water; the final visual control is
over old dry land. All RGB diagnostics stayed in their respective exact
projected geometry and none colored full original aircraft, land or sea
samples. Original neutral, no-marker and restore buffers are byte-exact.
Native verification uses the original application and a separate detached
observer; it offers no guarantee about all devices or every viewing angle.

![Actual original-scene second window on the Cape Egmont coastal pass](../../tools/qa/cape-egmont-stock-course/course-b-second-window.webp)

The [reproducible route and native review](../../tools/qa/cape-egmont-stock-course/)
documents the source, true semantics and scope. The [separate dry-ground
intake](../../tools/qa/cape-egmont-stock-course/terrain-intake/) measures the
still-unresolved approximately 3.3 m simulated terrain discrepancy near
the historical light. No new values are applied to the running game.

A [separate shoreline diagnostic](cape-egmont-coast-aperture/) confirms
where the original sky shows through a small gap in two flight views.
It does not install a repair or change the coastline.
