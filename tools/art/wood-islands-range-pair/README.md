# Wood Islands retired range-light pair

Original detached Three.js/TypeScript models of the two smaller range lights, distinct from the keeper’s house and lighthouse. The scene contains no source pixels or third-party textures. It is not placed in the game.

![Reciprocal studio inspection, cropped at native size](studio/range-pair-close-reciprocal.webp)

- **Front, approximately 5.8 m interpretive scale:** battered shingled shed, short glazed square cap and red gabled roof. The photographed side sash is modelled with a real recess under an integrated secondary gable. The little roof actually replaces the underlying roof planes where it crosses them. The other photographed broad wall stays blank. The location of a front entrance is not assumed from the older prose.
- **Rear, approximately 9.7 m interpretive scale:** square taper, projecting annular gallery and red cross-rails with seated brackets, distinct sheltered entry/window and unequal upper panes. Unverified side openings stay blank. Hardware is a static cap/vent interpretation, not a working or glowing light.

![Two reciprocal local-metre views at 129.535 m; native 1:1 pixels](studio/range-pair-native-reciprocal.webp)

The fixed close views are **24.781 m**. The matched virtual fly-by-scale views are **129.535 m**, at reciprocal local views with the same lens/elevation. They are independent studio renders, not in-game or a reconstruction of a vantage. [Whole frame A](studio/virtual-flight-a.webp) and [whole frame B](studio/virtual-flight-b.webp) are **1200 × 760**, rendered through actual four-sample Mesa GLES and r187 shader expansion. Here “1×” means one unscaled recorded device pixel, not one sample per pixel. Independent physically rendered role masks count front/rear **923/1,529** and **845/1,638** pixels. The sub-pixel overlap means the union need not be the sum. No detail is upsized or sharpened for those crops. The neutral flat display floor and local analytical body shadows are studio context only.

## Source bounds

The [Canadian Coast Guard's December 2007 chart update](https://www.notmar.gc.ca/archive-en?page=eas12e07) deletes both old range lights (front 973, rear 974). The [2011 FHBRO inventory](https://archive.nationaltrustcanada.ca/sites/heritagecanada.org/files/FHBRO%20Lighthouses%20-%20%20February%2017%202011.pdf) lists both as then not recognized; the larger keeper tower has a separate record. The [individual front record](https://peilighthousesociety.ca/index.php/lighthouses/range-lights/63-wood-islands-front-range) describes the short shed profile and ~5.8 m, and the [individual rear record](https://peilighthousesociety.ca/index.php/lighthouses/range-lights/62-wood-islands-back-range) describes the ~9.7 m cross-braced profile. The shared [Society history](https://peilighthousesociety.ca/index.php/history/lighthouses/wood-islands) gives the inconsistent front “4.5 m (18.4 feet)” and the individual front page repeats the rear's 9.7 m technical block. The scales used here are chosen from the individual descriptive sections, **not reconciled or surveyed heights**.

[Markus Gregory's June 2014 park photo](https://commons.wikimedia.org/wiki/File:Phare_et_sifflet_de_brume_à_Wood_Islands.jpg) shows both moved, independently from Dennis G. Jarvis's actual separate [front](https://commons.wikimedia.org/wiki/File:Wood_Islands_Front_Range_Lighthouse_(21665777924).jpg), [front reverse](https://commons.wikimedia.org/wiki/File:Night_is_Coming_(21667525893).jpg) and [rear](https://commons.wikimedia.org/wiki/File:Wood_Islands_Back_Range_Lighthouse_(22288436255).jpg) 2015 views. Credit, license and exact reference limits are in `SOURCES.json`. Red roof and red hardware are not restored wall-length daymarks. No daymarks, lighting animation, modeled interior, flags, site decks, stairs, ramps or cable routing are included. Near textures, sash dimensions and vent details are authored interpretations, not a material or window survey. Neither the 2012/13 relocation records nor the files demonstrate exact present yaw, companion distance or a registered support. The studio pair offsets are intentionally fictional.

## Reproduce, no browser

Each subject is independently available from `makeWoodIslandsRangeLight('front' | 'rear')`. The returned mesh is parentless in local metres; call its `dispose()` when done. `makeWoodIslandsRangePair()` is a convenience for a purely detached layout. **749 + 1,256 triangles**, one opaque combined draw, zero textures and no renderer required to construct. The capture adds one separate studio floor draw. It never imports a world/terrain/app loader or changes a host scene.

From the repo root with project dependencies, Node 24, Three 0.187.0, TypeScript 5.9, Linux Mesa EGL/GLES and Python 3 NumPy/Pillow:

```sh
d=tools/art/wood-islands-range-pair
./node_modules/.bin/tsc -p "$d/tsconfig.json"
node --experimental-transform-types --test "$d/range-lights.test.mjs"
bash "$d/capture.sh" ./wood-range-new-capture
python3 "$d/compare-capture.py" ./wood-range-new-capture
(cd "$d" && sha256sum -c SHA256SUMS)
```

The capture refuses an existing destination, regenerates all four whole views, native crops and owner masks, and never requires internet or image donors. The frozen comparison checks decoded pixels and typed buffers because WebP file encodings can differ despite identical pixels. Other GPU drivers may render different pixels. The first-light receipt demonstrates that the later paint/glass/grounding polish left every submitted shape word, camera and role marker exact.
