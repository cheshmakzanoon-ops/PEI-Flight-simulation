# Souris Town Hall · lower Main Street frontage

![Original generic lower windows and the lower documentary finish at actual native scale](evidence/raw-compare-1x-review.png)

The detached comparison replaces the generic window paint on two original
street-front triangles with a lower sandstone, pale trim, pair of arch forms,
and the documented lower and second-tier opening arrangement. The original
[Three.js exterior study](../souris-town-hall-study/) supplied authored wall,
trim, frame and glazing surfaces. A separate orthographic bake reads their
depth order to build the original plate. It includes no photo pixels. The
historic register and dated visual materials are attributed in that study.
This is a documentary appearance approximation, not a survey of current
paint or glazing and not modelling actual recesses in the game mesh.

Only the region between 12.58 and 21.69 m on the original façade carries
the new art. The original roof, upper height, other walls, ground, steps,
roads, terrain, flight and existing disjoint Crockett mask are unchanged.
The old upper grid and the change in the finish remain visible; the full
building and surrounding town are not presented as complete. The game
does not install this detached comparison automatically.

## Native observations

| Ordinary advancing Chase distance | Changed by >3 RGB values, outside the actual HUD | Strong exact old owner pixels in the four sash footprints |
|---|---:|---|
| 523.363 m | 885 | 12 / 7 / 7 / 15 |
| 534.239 m | 979 | 11 / 7 / 7 / 15 |

Both cuts used faithful 1080 × 700, four-sample, 24-bit-depth original
world rendering. Compare the ordinary original, the opposed original role
witness, the new shader with zero gain, the applied plate, its exact repeat
and the literal stock restore. Original geometry and vertex/index buffers
never change. Every changed pixel is within the actual original role and
the physical registered lower plate, and alpha is exact. The paired
independent review sees the contrasting outer and central rhythms at
native size. The measurements do not imply dark pane interiors are resolved
or certify unrestricted or default rollout. An earlier 561 m source view
cannot qualify this detail because the stock HUD covers it; it was not
used for this independent advance.

[The native scores](evidence/FINAL-SCORE.json) ·
[Machine receipt](evidence/receipt.json) ·
[Predeclared approach](PRELOCK.json) ·
[Bake receipt](evidence/bake.json)

## Rebuild

Use a disposable Q693 checkout and its locked npm dependencies.
The source files required to reconstruct the temporary render witness are under
[host](host/). Apply main.patch there, copy the four TypeScript files to
src/render, take the supplied Vite configuration, build and use the original
public world/art/wing files plus the single verified plate. With a matching
Chromium WebGL2 setup, run capture.py and score.py only on that local build.
No game entry point imports the diagnostic scripts.

For the pure CPU bake, run:

    node --experimental-transform-types tools/art/souris-lower-frontage/bake-front.mjs       tools/art/souris-town-hall-study/src /path/to/empty-output

Re-encode the RGBA as 512 × 544 lossless WebP with hidden RGB preserved;
the distributed original source asset is
[souris-town-front.webp](../../../public/art/souris-town-front.webp).
