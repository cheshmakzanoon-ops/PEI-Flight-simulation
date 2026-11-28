# Holman Centre | which pavement is really there?

**The existing western road can be nearly 0.8 m above the drawn ground. The
southern parking surface, in contrast, follows it to within its own 17–40 mm
cap.** This is a rendering diagnosis, not a proposed change to the building or
a measurement of present-day curb or pavement height. The authored Holman
exterior is still off the flight map.

We followed an ordinary Summerside `spinnakers-low` departure in the stock
Chase camera. At 9.52 m and 294.19 m of travel, a read-only observer recorded
the original road and parking draw calls, linked shaders, native vertex
buffers, draw ranges, uniforms and view matrices. The application did not add
a surface, change an input or reposition the camera. Both original materials
used four raster samples, depth testing and alpha-to-coverage. An on-screen
triangle need not be the frontmost visible pixel.

| Holman-side surface | Cells touched / centres inside | Physical top above the stock N112 ground, complete source piece |
| --- | --- | --- |
| West: road record 2841 | 5 / 5 of 12 | 0.201–0.790 m; area-weighted mean 0.460 m |
| West: parking `way/1573499843` | 1 / 1 of 12 | 0.017–0.040 m |
| South: `relation/20414875`, piece 36 | 16 / 15 of 18 | 0.017–0.040 m |

The parking relation occupies **two** independently submitted source pieces in
this tile. The second one does not touch a southern check cell. Road 2822 to
the north/east is separate: its full strip runs 0.139–0.803 m above stock
ground. Road IDs here are ordinal records in the pinned road network, not
OpenStreetMap way numbers. Piece numbers are zero-based source-roster slots.

* **No mesh name shortcuts.** The observer followed the original objects from
  their construction owners through `renderBufferDirect` to `gl.drawArrays`.
  Every captured attribute matched the bound native buffer byte for byte. The
  complete old road array (12,990 vertices), parking array (23,268 vertices)
  and all parking material/edge attributes were independently reconstructed
  from the repository's inputs and matched in both flight windows.
* **No grade fitting.** Each complete candidate source-row vertex stream had
  to match a unique triangle-aligned native span. All 38 emitted parking
  pieces also reassemble the whole drawn buffer exactly. We tested the real
  centres and quadrilateral footprints of the existing 66 one-metre cells.
  The earlier protective roster conservatively flags 11 road cells and one
  parking cell not intersected by that native class. That is not permission
  to alter neighbouring facilities or sidewalks.
* **What is above what?** The clearance replay clips each physical source
  primitive against the independently signed old 8-13 N112 terrain facets
  before taking vertical minima, maxima and area-weighted means. It neither
  projects the regular bare-ground error onto the road nor measures the
  position of a real-world pavement. At the five western road centres, the
  drawn top is 0.276–0.330 m above the 2020 bare earth even though the old
  bare-ground residual there is negative. A uniform shift is not justified.

## Replay, offline

Install the repository's locked dependencies with `npm ci`. Use Node with
experimental TypeScript transforms and Python with GDAL/OGR and NumPy. No
raster download, browser, external account or photograph is required.

```sh
p=tools/geodata/holman-native-receivers
PYTHON=/usr/bin/python3 bash "$p/replay.sh" "$(mktemp -d)/holman"
```

`result.json` gives the four expanded numerical fingerprints. GPU/producer buffers and linked shaders must match byte-for-byte. The final numerical reports use seven decimal places to avoid machine-dependent sub-micron floating-point noise. The
archive contains only the two-window capture metadata and four linked shader
sources, not map images, raw geographic meshes or a secret key. The replay
regenerates all geometry from the existing assets and cross-checks their hashes.
The original frame hashes remain in the receipt for provenance; they are not
used as evidence of visibility. To repeat the actual player observation from a
full Git checkout with pinned history (optional), set `CHROMIUM` to a local
Chromium executable, install Python Playwright and run `recapture.sh` with a
new directory. `recapture.sh <new-directory> --build-only` verifies the
instrumented application fingerprint without launching a browser. Frame times
and screenshots may vary across machines.

[Original ground and building qualification](../../../docs/art/holman-centre-exterior.md) ·
[NRCan road network](https://open.canada.ca/data/en/dataset/3d282116-e556-400c-9306-ca1a3cada77f) ·
[NRCan bare-earth source](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995) ·
[OpenStreetMap parking provenance and licence](../../../data/odbl/parking-surfaces/README.md).
Generated WebGL programs include Three.js MIT code; see `THREE-LICENSE.txt`.
