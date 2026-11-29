# Western Prince terrain: an isolated render comparison

This check asks what the existing `?surveyRelief` option contributes to one
terrain tile in the western part of Prince County, not whether the whole
option or the western island is finished. The regular simulator is unchanged.

## Source and actual flight

The stock map and the normal optional mode were flown separately from the
same detached QA coordinate, with the ordinary Chase view and a trusted
**Begin flight**. The latter streamed signed tiles **7-8** and **7-9** from
the original 535,813-byte pack. Both ordinary option checkpoints had 91
refined parents across the pair. The original stock and option draws numbered
175 and 174 at the two checkpoints. Those flights do not share identical
camera matrices and should not be subtracted as an optical comparison.

The existing terrain builder preserves all original position and UV words in
tile 7-8 and adds 1,806 triangles to the full tile. In eight preselected
terrain cells, the measured-source mesh is **0.83–1.86 m** higher at cell
centres than the old planes. Those are changes from the previous simulator
geometry, not errors against a field survey, notice of new coverage, or
aviation safety information. The source is the existing 16 m overview of
the Canadian bare-earth DEM. See [the signed relief documentation](../../../docs/qa/adaptive-relief.md).

## Matched comparison design

The paired test starts the normal live option and waits for the original
loader to install both tiles. For one instant at each preselected distance,
it renders the exact old base still held by the selected tile, then restores
the naturally installed geometry. The adjacent tile, all other scenery,
materials, original camera and flight state are unchanged. The option’s
physics stay enabled in both arms. This is a rendering comparison, not a
physics-off comparison or a new flight departure.

In each isolated pair the tool reads back the real GL position, UV and index
buffers, checks the old and active primitive length, and preserves all
ordered peer draw arguments, linked program identities and vertex-array
identities. The ordinary option frame, repeated option frame, and restored
option frame must have identical decoded RGBA. The registered support is
the projection of the old and new triangles that actually differ on tile
7-8, with two pixels of conservative raster allowance. The independent
unpadded check reports closed pixel-square intersection across double-
precision and multiple Float32 matrix associations. The eight-cell region
is only a projected screen aperture, not independent proof that the
frontmost object at every pixel belonged to those eight particular cells.

## Result: not a visible scenery upgrade

| Distance traveled | Actual draws per arm | Change in submitted tile triangles | RGB changes ≥4 in the conservative eight-cell aperture | Frozen locality |
| ---: | ---: | ---: | ---: | --- |
| 301.424 m | 175 | +1,806 | 465 | HOLD (one changed pixel outside the registered approximation) |
| 654.598 m | 174 | +1,806 | 1,253 | Pass |

At both distances the original option repeated and restored byte-for-byte.
Alpha did not change. The separate closed square-intersection check counted
zero RGB pixels outside its unpadded support at either distance. It does not
replace the original pre-registered test. The stock and option crops below
retain their original pixels at 1:1 (stock left, optional right). The change
does not produce a clearly recognizable new landform in either crop. No
client behavior changes here.

![Near pass with stock and survey relief side by side](300-crop.png)
![Farther pass with stock and survey relief side by side](650-crop.png)

See the [ordinary flight receipts](ordinary-flight.json), [matched receipt](matched-evidence.json),
[frozen score](optical-score.json) and [supplementary nearest-within-tile estimate](frontmost-tile.json).

## Reproduce

Use the repository's locked dependencies. A literal native replay also
needs the recorded OS-aligned environment, including the binary digests
in [environment.json](environment.json) and versions in
[requirements-replay.txt](requirements-replay.txt). A different Pillow
build can change this exact historical screening mask. For review,
[start with the independent comparison](independent/REVIEW.md), which
sends the same preprojected polygon bytes to two Pillow versions and
explains the original one-pixel HOLD without rewriting it. Start from
commit `d0636fd62ed016bd981e284823baf2b07b2fe2aa` with its dependencies
installed. Supply an output path that does not exist; the test creates a
temporary development clone of the source only inside that path. It does
not modify the tested checkout. The native driver renders on a loopback
server, with software WebGL2 and the original 4× render context.

```sh
python tools/qa/western-survey-optics/replay.py \
  --checkout /path/to/q660-checkout \
  --out /tmp/pei-western-survey-matched \
  --chromium /path/to/chromium
```

Use `--stage-only` to verify the exact detached build without opening a
browser. `--environment-only` tests the playback environment, including the
Pillow native raster binary and Chromium executable SHA-256, without
building, creating an output or starting a browser. Runtime Vite never
imports the comparison module in this folder.
No Google Maps or Street View pixels or models are used here. Contains
derived information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
