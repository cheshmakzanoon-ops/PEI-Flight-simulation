# Pedestrian crossings in low flight

On a low turn over Summerside, look for the twin white lines and ladder bars painted across the pavement. The northern Charlottetown rooftops route passes both barred and paired-line crossings. Farther out, a single marked roadway crossing is visible from the Hunter River trail departure. The markings sit in the asphalt itself: they follow the existing road grade and sunlight rather than floating above a bend.

![Three unaltered gameplay views with directly comparable stock and painted road crops](mapped-crossings-flight.webp)

*Left: the Chase frame. Middle and right: the same crop without and with the crossing material, magnified without smoothing. The only diagnostic overlays in this illustration are labels and crop locators; the road pixels come from the simulator. The frame comparisons below also cover other visible crossings, not just the three crops.*

**Find the examples:** Choose **Charlottetown · northern rooftops** in Dispatch and leave the controls centred through the first two seconds. On **Summerside waterfront · low pass**, bank right briefly after starting, then release the controls and look inland. On **Hunter River · Confederation Trail pass**, bank left after beginning the flight and look toward the village roadway. The plates use Chase view and the normal keyboard controls.

## Where the markings come from

The game renders **22 mapped crossings**: nine in northern Charlottetown, twelve in Summerside, and one in Hunter River. Eighteen have two white boundary lines, two have zebra bars, and two have bars with boundary lines (a ladder). These are examples in Queens and Prince counties, **not a complete inventory**, and this set makes no claim for Kings County.

Each comes from a dated OpenStreetMap footway that actually contains the matching marked node. Both features name the same style; they are not independent surveys. Its mapped path also has to cross one unambiguous paved, non-bridge panel in the game’s separately sourced National Road Network geometry. A source review against the public 2020 PEI orthophoto identified five clear older paint patterns (three paired lines, two ladders) and three conflicting alignments that were not shipped. The other seventeen retained patterns follow the later map, not a reading of the older imagery. No photo pixels are used as textures. See the [22 records and separate source notices](../../data/odbl/mapped-crossings/README.md), [dated visual check](../../data/odbl/mapped-crossings/history.json), and [offline registration replay](../../tools/geodata/mapped-crossings/README.md).

No selected source gives a measured crossing width. The artist’s representative passage is 2.4 m wide, with 19 cm boundary lines and 32 cm bars at a 68 cm repeat. Paint stops short of the existing asphalt edge; oblique, subpixel marks fade instead of turning into distant white noise. These footprints and colours do not report today’s paint, accessibility, traffic rules, or safe routes.

## Rendering and proof

There are no additional draw calls, road triangles, textures, physics objects, or per-frame CPU site searches. Four existing road meshes receive one byte per vertex (70,524 bytes total, 132 vertices marked); each needs a 288-byte logical shader parameter block before driver padding. Other road meshes stay on their original material. The renderer checks the decoded map sources, native Three.js layout, six vertices and normals for each road panel, original road roles/colour, and the expected shader. If the check fails, it leaves the stock road alone. Special comparison routes and the Borden bridge are excluded.

Six 1080 × 640 frames were taken during three ordinary, moving Chase flights. The original image submitted by the game, the matched current-material replay, and a restoration after the diagnostic passes were identical in each case. The camera, sun, alpha, triangle count and draw order did not change between stock and paint at the same instant. Counts below are the number of output pixels whose RGB changed anywhere on the screen, not a count of visible crossings. The two moments are separate flight samples, not a performance benchmark.

| Existing departure | Flight between samples | RGB pixels changed: first / second | Pixels outside paint mask |
| --- | ---: | ---: | ---: |
| Charlottetown · northern rooftops | 71.7 m | 329 / 47 | 0 / 0 |
| Summerside waterfront · low pass | 72.2 m | 111 / 209 | 0 / 0 |
| Hunter River · Confederation Trail pass | 49.6 m | 43 / 72 | 0 / 0 |

The two Summerside ladders visible in the older aerial reference each had pixels attributable to that crossing alone: 36 / 40 in the first frame, and 74 / 85 in the second. These pixels sit outside every other mapped crossing’s projected bounds.

The two diagnostic colours test the depth-tested paint itself. A second scorer independently rebuilds the selected panels in the four road meshes from their registered vertices and projects each crossing into the real camera: no ordinary or diagnostic change fell outside the conservative projected screen bounds. [Captured matrices and frame hashes](../../tools/qa/mapped-crossings/native-receipt.json) · [Replay the native comparison](../../tools/qa/mapped-crossings/README.md) · [Geographic and memory registration](../../tools/qa/mapped-crossings/geometry.json).

The later [Kings County source check](kings-crossing-source/) did not find a qualifying node and footway pair in the three fixed town areas. No crossings were inferred from roads alone.

The separate [Charlottetown historic-core audition](capital-crossing-audition/) matched three new source rows to old road panels but held them when the original road was not reliably visible in the two normal flight views.
