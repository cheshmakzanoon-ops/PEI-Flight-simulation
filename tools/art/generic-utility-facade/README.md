# Illustrative utility-cladding study

![Two matched comparisons of the same anonymous low stock building with and without the generic window grid](service-wall-comparison.webp)

The old generic shader draws office-scale glass even on this low
stock shell. This detached alternative models a neutral visual
service finish: solid shaded material with fine vertical panel seams.
It does not place a real door, infer that a specific building has
no windows, or claim to know a property's current paint or siding.
The anonymous original stock shell, roof, lighting, axes, camera and
world alignment are unchanged for each comparison. No game mesh,
ground or flight route is changed.

The actual standalone WebGL study used the same four-sample,
960 × 600 canvas for all arms. The original image, a compiled
zero-strength arm, and the restored original were byte-identical.
Repeated candidate images were exact with the same alpha, camera
and two draws, 16 triangles in all renders. The visible RGB change
was 37,799 pixels in the close view, 3,392 in the low view, and
35,967 from the opposite side. The [render receipt](render-receipt.json)
records source, poses, untouched-image and repeat hashes. Counts do
not measure whole-town visibility or player performance.

The [three-town identity audit](../../qa/typed-utility-census/)
does not authorize mapping this anonymous finish to garages or sheds
in the game. Reliable selection and flight viewing would be separate
work. The checked-in study is **not installed** in the playable atlas.
No source images were used. The original anonymous stock geometry
is derived from NRCan survey data under the Open Government Licence –
Canada; the uniform studio ground and siding art are original.

## Replay locally

In a prepared project checkout with the pinned dependency modules:

```sh
cd tools/art/generic-utility-facade
sha256sum -c STUDIO-SOURCE.sha256
node --experimental-strip-types --test test/service.test.ts
npm run build
python witness.py --dist dist --chromium /path/to/chromium --out /tmp/fresh-utility-studio --views joinery,low,return
```
