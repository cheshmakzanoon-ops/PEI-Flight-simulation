# Frozen native distance comparison (not accepted)

Four-sample Mesa GLES3 and the original expanded Three r187 materials. Both registered cameras, unchanged reference church and ground, same native scene and original body. Thresholds were frozen before rendering the simplified candidate. Opposed QA palettes reveal resolved fractional coverage without supplying texture or changing the published model.

| 984×600 view | Old → simplified equivalent covered pixels | Weighted IoU | Area ratio |
|---|---:|---:|---:|
| Existing scale-only | 4 → 3.25 | .6111 | .8125 |
| Same radius, 28° companion | 5.5 → 3 | .5455 | .5455 |

Required: IoU ≥ .70 and area ratio .80–1.20 in **both** cameras. Nearby support was within one pixel with no colour spill, alpha change or restore drift, but both silhouettes missed the overlap criterion and the companion lost too much area. Keep the detailed iron ornament; no player scenery, flight distance rule, or runtime physics was changed. This tests one authored ornament in two detached views, not all phases along real flight.

[v2-literal-crops.png](v2-literal-crops.png) shows the original and reduced shape at native scale. The lossless source frames, exact shader/camera receipts, paired-scene restore and numerical scores are in `actual-v2/`.

## Replaying the held pair

Use Node 24 and the repository's locked Three.js (r187). First run the offline setup in the parent README (including its local symlinks). From this directory link `node_modules` to the repo's installed modules. Set `ROOT` to the repository checkout and run:

    sha256sum -c NATIVE-PAIR.sha256
    node --disable-warning=ExperimentalWarning pack.mjs "$ROOT" reference > high.json
    node --disable-warning=ExperimentalWarning pack.mjs "$ROOT" lod ../src/flight-silhouette.ts makeChurchFlightSilhouette > low-v2.json
    python score.py high.json low-v2.json actual-v2/reference actual-v2/lod replay-score.json

The replay emits metrics with a normal process exit; the qualification decision in the receipt is HOLD. To run the independent scripts, provide an external review directory with an independently emitted `v2-native-src.packet` and a byte-identical rebuild of the parent compact JSON named `v2-reemitted.json`. Pass `thisDirectory reviewDirectory` to the optical script and `parentDirectory reviewDirectory thisDirectory` to the geometry script. No network, cockpit camera, or downloaded photo is part of this test.

The publication removes trailing whitespace in three files from the frozen detached package. The original detached seal and the affected original digests are retained in detached-original-seal.txt; emitted geometry and native comparisons are unchanged.
