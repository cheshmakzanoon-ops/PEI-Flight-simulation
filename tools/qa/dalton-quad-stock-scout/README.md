# Dalton Hall: southwest stock sightline

Two unchanged simulator frames from one neutral virtual flight. The
course is a detached scouting tool, not a playable replacement or a
new scenery option. Observed from a normal browser's actual four-sample
WebGL canvas in Chase. The browser was cloud software rendering; no FPS
or end-user hardware claim. The art, flight model and contact stay out.

![Two stock frames of the current UPEI campus, without the proposed paths](stock-context.webp)

On the older optional roof course, the decoded building geometry
screens almost all of the proposed paths in projection. This separate southwest course shows the
courtyard but also exposes the larger realism problem: generic
rectangular buildings with repeated windows and soft ground texture
dominate the approach. The [near imagery atlas](../../../public/world/detail/index.json)
lists both campus-side terrain tiles. Its 640 × 640 Sentinel assets
sample this local grid about every 9.52 × 9.16 m. That spacing cannot
describe individual footpaths or kerbs even when the finest tile is
resident; it is not a measurement of the camera's active texture LOD.
Existing foreground tree crowns partly hide
the ground. The proposed paths and the optional Dalton roof are not installed
in these images. Ground at the second view is partly behind the
on-screen instruments, not represented by the canvas-only images.

| Ordinary view | Prior paint | Captured paint | Virtual clearance | Calls |
|--|--:|--:|--:|--:|
| [334,342) m | 332.206 m | 337.557 m | 44.46 m | 247 |
| [382,390) m | 380.962 m | 386.313 m | 44.58 m | 247 |

The detached projection screen reports 1,414 / 4,221 candidate
pixel centres after testing frontmost known decoded stock building
geometry (1,414 / 3,805 after old HUD bounding boxes). These are
analytic, not native fragment counts: fog, trees, transparent
shade, filtered coverage, other scene owners, and actual drawn
geometry are not classified by the unmarked frames. The queued
N112 meshes are not a measurement of native receiver submission.
Do not admit paving, retime the older roof course, or infer
out-of-scope assets from these frames.

## Reproduce the isolated stock check

Start from a disposable checkout of Q678, commit
`56c4adb95954543fc800ea71729aadeeaf77c67a`. Use its exact unchanged
public assets and installed project modules. Apply `scout-only.patch`
there, **not** to the playable branch. Run `npm run build` with the
original config and public files, or turn off Vite public copying and
link the exact original `world`, `art` and `wing.svg` into the
isolated dist. `SOURCE.sha256` and `BUILD.sha256` identify the three
frozen observer inputs and observed entry chunk, respectively, in the
original staging layout, not a complete environment manifest. Native
frame sampling can differ in the registered half-open windows.

```sh
python capture.py --dist /isolated/dist --out /fresh/raw --chromium /path/to/chromium
```

Analytic screening uses the project-pinned stock buildings and the
detached [facet proof](../../art/dalton-hall/quad/stock-facets).
In the current checkout with installed modules:

```sh
REPO=/absolute/path/to/current/checkout
OUT=$(mktemp -d)
node --no-warnings --experimental-transform-types south-prospects.mts "$REPO" "$OUT/forecast.json"
python inspect-context.py --native /fresh/raw --seating "$REPO/tools/art/dalton-hall/quad/stock-facets/sealed-output" --forecast "$OUT/forecast.json" --out "$OUT/analysis"
```
The compact display above is reduced from the raw scene-only PNGs;
original SHA-256 and states are in [the stock capture receipt](stock-context-receipt.json).
Neither the stock PNG nor its plate contains the player's HUD.
