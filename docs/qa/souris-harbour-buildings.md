# Souris waterfront: individual building fronts

![The same original flight frames, before and after rebuilding five façades.](souris-harbour-walls.webp)

Choose **Souris · waterfront pass** in Dispatch. The verified configuration is Standard, Chase, a **1200×760 content viewport** at **1×** and WebGL 2 with four-sample antialiasing. This local finish prepares while the ordinary scene loads. If you depart before it is ready or use another configuration, the original map still flies. Changing cameras or viewport keeps the rest of that flight on the original look. Start a new flight from Dispatch to prepare a different session.

Five existing waterfront shells have new façade layouts, colors, and materials. The 66 door and window openings have inset frames, jambs, and actual backing surfaces rather than uniformly stamped checkerboard windows. The original walls’ outer contours, roof and gable faces, neighboring scenery, pavement, and terrain remain in place. The detail is original art fitted to existing survey-derived footprints and modeled heights. It is not a survey of current architecture, and no third-party photos, signage or business names are replicated.

## Renderer scope

| Input or result | Checked value |
| --- | --- |
| Exact source | q130333, original rows 1, 75, 169, 180, 183 |
| Authored coverage | 35 original wall planes, 8,322 new vertices |
| Transfer | 48,893 bytes gzipped, only for an eligible local session |
| Draw count | One opaque building-tile submission, as before |
| Native source | Original 13,953 vertices retained as the source bank; original unaffected triangles in their previous order |
| Preserved data | Existing roof and gable geometry, original named school shader and live uniform, adjacent road bend, terrain and flight dynamics |

The renderer retains the original tile and material in Three.js’s opaque sort. At the original tile’s normal draw, it submits the ordered source and new wall indices in one call. The authored cut adds 2,704 triangles, not an extra world render or a new shadow pass. The route and proof checks allow the original assets to render first; a missing fixture or cancellation does not block flight. There is no user-device FPS claim.

## Flight evidence

The 1:1 pictures above crop two advancing ordinary flight frames, with no enlargement or retouching. The [scope report](souris-harbour-walls-native.json) records five same-frame arms at each pose: original, original again, treatment, treatment again, and restored original. The final paired render changed 10,330 and 12,567 RGB pixels in the two views; zero changes escaped the original projected 35 wall planes. The full scene and the existing native road draw agreed across arms. The separate named school’s uniform and geometry remained bound correctly; the actual school wall was offscreen in these two views, so this is not a direct visual comparison of the school.

The [separate roof material](souris-harbour-roof-finish.md) builds on this
fixed façade geometry. The street-material study is still not installed. See the [authoring source](../../tools/art/souris-harbour/) for exact regeneration and attribution.
