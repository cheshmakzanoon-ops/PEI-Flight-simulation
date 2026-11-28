# Wood Islands-inspired coastal bank | detached material lab

An original procedural look at a low, worn rust-coloured bank. Softer eroded earth, partially buried angular fragments, intermittent firm face edges, patchy dark moisture at the toe, and a thin organic transition under the top edge are meant to read together. No copied texture, photography, map pixels or traced geometry.

**Detached appearance study only.** It is not a surveyed Wood Islands bank, measured rock or soil colour, storm reconstruction, tidal model, terrain/shoreline correction or in-game capture. The camera and metre coordinates are illustrative; they have no real or game-world location. Existing simulator terrain, cliff curtain, vegetation, water, other owners, contact and collision are not inputs. The surrounding illustrative sky/sea/beach/turf stay identical within each test. A real foreground identified as anything other than a natural weathered bank is not a candidate for this finish.

## See the comparison

Full 1080×700 before/after frames and lossless **literal 1:1** paired crops are in [studio/](studio/), plain at left, authored at right. The two low obliques reverse the along-bank view; a third angle shows the close fragment/edge treatment. Each pair uses one identical synthetic mesh, lens, light, raster path and shared neutral material program with a single bank gain toggle. The baseline is plain synthetic sediment, **not** stock PEI rendering. The sculpted fixture was authored independently for the final lab; its shape is identical in the two halves.

| View (camera to aim point) | Pixels with any bank contribution | Pure bank pixels with any RGB channel changing >3 codes | Median candidate toe / dry linear Y |
| --- | ---: | ---: | ---: |
| Low oblique, 90.64 m | 33,246 | 31,219 | .09258 / .17450 |
| Reciprocal low oblique, 138.92 m | 27,021 | 24,738 | .10371 / .17309 |
| Close, 27.95 m | 119,542 | 116,990 | .05326 / .13800 |

These are actual software GPU raster results using Three.js r187-expanded sources on Mesa EGL/GLES 3.2, RGBA8/D24, four samples. This is studio rendering, not Chromium/device/playtest or an exact hardware-sample survey. Markers use the same positions, opaque geometry and depth/culling, with a final luminance override for one role. Colour change outside any bank contribution, pure neighbouring roles and alpha was exactly zero. Both gain 0 rollback and gain 1 repeat are byte-exact before RGB export, the protected role rasters are exact, and there was no sky inside an occupied bank column. Quarter-pixel image-phase changes in the authored-minus-plain response have linear-luma RMS .00585/.00562/.00456 in the shared pure bank. That is only a small raster stress test, not temporally stable moving flight.

The material makes separate shallow ledges and patches of drier face legible, strongest close. At 139 m the cues read more as tones on overall mass than as individual chips by design. Homogeneous silhouettes, the uninhabited backdrop, and shallow radiance-only texture still limit realism; it is not a photo or a release/placement candidate. It has not been judged on an actual shoreline/camera in the simulator.

## Implementation

- `makeWoodBankStudy()` in [bank-material.ts](bank-material.ts) returns the detached `mesh`, `geometry`, `material`, `setGain(0|1)` (starts at 0), and `dispose()`. Identity transform, local metres, Y-up. Use only in an independent scene; there is no geospatial/live binding. Set `ACESFilmicToneMapping`, exposure 1 and sRGB output to match authored studio light. [CAMERA-REGISTER.json](CAMERA-REGISTER.json) lists fixed cameras.
- The two local fragment scales use bounded nearby jittered sites with distances in along-bank X / vertical Y metres. Their signed relief response and separate angular half-plane chips influence pigment, small apparent normals and occlusion. The largest sample-footprint singular value from screen derivatives fades fine wavelength contributions and widens local transitions. Patchy toe and top contact follow the synthetic local profile; nothing changes depth. This is a metre-aware filter for the controlled rig, not a general arbitrary transform guarantee.
- The entire backdrop plus bank uses one 63,638-triangle UInt16 indexed opaque studio draw, 34,455 vertices, 1,518,843 uploaded attribute/index bytes, no texture/checker image and no linked sampler. The bank gain affects only the bank colour calculation, up to 18 neighbour-site visits per covered bank fragment for its two scales when actually resolved. Bench software timing is not a browser or device frame budget.

## Repeat the proof

From the repository root with installed Three.js r187/TypeScript and Node 24:

```sh
A=tools/art/wood-islands-bank-study
(cd "$A" && sha256sum -c SHA256SUMS)
./node_modules/.bin/tsc -p "$A/tsconfig.json"
node --experimental-transform-types --test "$A/bank-study.test.mjs"
python3 "$A/compare-capture.py" "$A/studio"
OUT="$(mktemp -d)/fresh"
bash "$A/capture.sh" "$OUT"
python3 "$A/compare-capture.py" "$A/studio" "$OUT"
```

Capture needs Linux Mesa EGL/GLES, NumPy and Pillow; it has no networking and refuses to overwrite an existing output. Exact decoded image replay is verified on the recorded Mesa/r187 setup. The separate scorer re-derives the pure role, inactive/exterior and toe/dry counts from lossless exports, not from the README table.

## References (viewed, not shipped)

The [2022 Gordon Leggett lighthouse approach](https://commons.wikimedia.org/wiki/File:2022-09-10_01_View_of_Wood_Islands_Lighthouse,_Prince_Edward_Island,_Canada.jpg) (CC BY 4.0) shows the irregular exposed face, sporadic grass contact and an adjacent pale band. His [2021 ferry entrance view](https://commons.wikimedia.org/wiki/File:2021-08-21_04_MV_CONFEDERATION_-_IMO_9050008_entering_The_Cut_at_Wood_Islands,_PEI_Canada.jpg) (CC BY-SA 4.0) shows a low rust-toned cut and portions of a darker apron. **The grey engineered boulder piles are separate**, not evidence of this art's small embedded fragments or a natural bank everywhere. [Canadian Sailing Directions ATL 108](https://publications.gc.ca/collections/collection_2023/mpo-dfo/Fs74-50-2023-1-eng.pdf), ch. 3 §§113–114, corroborates sandstone to seaward regionally. None identifies a specific simulator draw, metre width/height/colour or current condition. Source authorship, versioned reviewed-preview hashes and precise exclusions are in [SOURCES.json](SOURCES.json); no photographs are included.
