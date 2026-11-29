# Cape Bear yard: original grass material

This is a detached material experiment on the archival terrain and lighthouse from the [compound yard replay](../). It neither classifies current ground cover nor turns on scenery in the game.

## Measured placement, original colour

The original satellite colour remains available throughout. The [2020 reporting polygon](https://gis.princeedwardisland.ca/server/rest/services/Hosted/CLUI2020_OpenData/FeatureServer/0) describes predominantly grassy use, not the appearance of individual pixels. The [1 m Canada terrain and surface models](https://datacube.services.geo.ca/pgstac/api/collections/hrdem-lidar/items/PEI-Prince_Edward_Island_2020-1m) screen for a shallow, dry, open portion of that old polygon. The [prelocked rules](coverage-prelock.json) are independent of the green finish. They identify 2,237 square metres in the largest connected candidate; no photo RGB, lidar reflectance, or scanned grass texture is included.

A tighter [binary-weight derivative](coverage-receipt.json) retains 1,050 one-metre game-space texels. The complete, rotated interpolation footprint of each positive texel is at least 1.54 m within the admitted source cell union. The replay uses clamped linear sampling with no mipmaps and a separate soft fade over the admitted weights. The old native shader accepts only its mapped vegetated classes 10 and 30, signed dry distance above nine metres, and height above three metres. These are bounds on this comparison, not an assessment of the present lawn, grass species, or unrecorded paths.

The texture stores **weights only**. Authored reflectance borrows the simulator's original lighting and keeps its original fog formulation, receiver mesh, coast, shadow submissions and flight behaviour. The [first colour-only comparison](recorded-colour-only.json) drew the same 203 calls and 308,090 triangles on each arm. It changed 39,714 RGB pixels, 32,599 by more than two channel levels. No change appeared outside the native material marker or among 21,326 independently identified fully wet and cliff-curtain pixels. Alpha and the exact return to stock matched. This was one low observer view, not a regional visual or performance benchmark.

![Stock colour and an original tint rendered from the same moving Scenery frame](colour-only-comparison.webp)

## Same-frame comparison with added variation

The [three-way native replay](recorded-material-compare.json) adds original coarse moisture variation, intermediate grass irregularity, and fine filtered grain without extending the same coverage or increasing draw size. The varied material looks less uniformly green than the first tint; both remain provisional. There is no inferred mowing orientation or present-day texture. The existing flat-looking cliff, generic canopy and missing small objects remain limits on realism here.

![Same Scenery instant: stock, original tint, and varied original grass material](material-arms.webp)

| Colour-only change from stock | RGB pixels | More than two levels |
| --- | ---: | ---: |
| First tint, same comparison frame | 40,014 | 32,871 |
| Varied grass material | 39,704 | 31,828 |

Both treatments held the observed order, calls and submitted triangles, and changed no alpha, no pixel outside the material witness, and no pixel in the 20,407 wholly wet or curtain witness set. Actual water and terrain geometry and contact are not edited. A separate observer angle or default-scene integration is still untested for this treatment.

## Reproduce

Use the [pre-Kings source worktree](../../cape-bear-compound/#reproduce-the-recorded-runs), then run the current comparison recipe from your current repository, not from the historical worktree:

```sh
MATERIAL=$(mktemp -d)
python tools/qa/cape-bear-compound/prepare.py "$MATERIAL" --source-root "$ARCHIVE/replay" --dated-bearing --compose-historic-yard --with-yard-turf
PEI_CHROME=/path/to/chromium python "$MATERIAL/qa/capture_turf_material.py" "$MATERIAL" 4766 --base-look --all-frames
```

`rebuild.py` takes the frozen source-selection inputs, the exact verified public inventory response, and the original named COGs. It writes binary weights, not downloaded land-cover geometry or imagery. Licensed Canada elevation source: [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
