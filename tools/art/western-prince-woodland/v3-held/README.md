# Westerly Prince · existing stand live-crown structure
This separate original 3D studio study uses existing Western Prince assets. It does not change the simulation, province, tree counts, earth, map, satellite imagery, routes or flight system. No photographs were sampled or embedded. The fixed two-eye crops and exact old N112 264-face local terrain are continuous with V2. V1 and V2 remain art holds in their original native-size study. A first V3 vertex-only remap additionally failed its 3D joint integrity check; the separately sealed V3-RIG-PRELOCK describes the forward design. Do not use the failed initial branch model.

This design preserves all model roots, actual stem geometry, actual apex, foliage X/Z, pigments, E/order and ground. The PEI EFI 2020 20 m grid supplies base-to-live-crown fractions used to place lower living foliage at the corresponding ratio of the actual virtual tree height above its original grade. These are modeled stands, not observations of individual tree locations, species or present condition. Two original broadleaf rows are unsupported and retain exact V2 geometry and vertex irradiance, not a filled or averaged estimate. The 1,056 non-subjects remain unchanged. No tree, facet, shadow pass, or density asset was added. Re-rigging the old synthetic closed woody connections moves branch bases by up to 0.16 m horizontally, inside the existing tree extent only. Actual V2 pigments/soil remain constant; only the contained solar attenuation changes in the independent final control.

The three looks use the same static old cameras and grade: (1) the existing complete V2 studio model, (2) the new crown structure against exact V2 soil/radiance, and (3) the same crown with recomputed solar attenuation on the same ground material. All comparative forecasts are CPU geometry, not optical evidence or hardware performance. No photorealism or delivery claim. A separate future genuine optical and native co-owner assertion is needed.

Rebuild in the study directory:

    npm test
    npm run build -- --base ./
    node --experimental-strip-types tools/connectivity.mts
    node --experimental-strip-types tools/rig-proof.mts /path/to/exact/earlier/V2
    sha256sum -c STUDY.sha256

The archive includes exact copies of pinned source input and stand report. To reproduce the latter with original published game assets locally only:

    node --experimental-transform-types tools/replay-ratios.mts /path/to/exact/q660-era-checkout "$PWD" /tmp/replay-ratios.json
    cmp stand-crown.json /tmp/replay-ratios.json

The source dataset is published through the Province of PEI Enhanced Forest Inventory under the Open Government Licence – Prince Edward Island. See the original woodland-crown-base QA note for qualification and translation of blc/domht. Source-faithful streamer math does not add provenance to the artificial earlier crown silhouettes, camera timing or missing woodland cohorts.
