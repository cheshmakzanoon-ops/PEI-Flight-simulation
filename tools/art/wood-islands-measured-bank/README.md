# Wood Islands | measured terrain geometry study

**The old bank has the wrong shape in the low pass.** Drawing the exact
original game geometry and the registered 2020 bare-earth surface with
the same neutral finish makes the difference visible. The new sample
runs inland across a sloping ramp instead of dropping on one upright
row of coast quads. This is a detached Three.js geometry comparison,
not the original game's lighting, a replacement installation, or a
claim about the present-day waterline.

![Native flight camera, original shapes on the left and dated sampled relief on the right](evidence/literal-1x.webp)

Both columns reuse the original native low-flight camera from the same
frame. The second pair is an explicitly separate detached camera. No
axis exaggeration, perspective editing, rescaling or photographs are
used. Blue is the simulated flat sea, not chart depth; the renderer
intersects that plane with the new source surface to reveal its shape
only in this workbench. Empty geometry outside the surveyed crop is
intentional. The right panel does not authorize water for those cells
in the game.

![For the entire source footprint, a separate oblique shows the broad change in bank profile](evidence/oblique-1x.webp)

## Geometry and cost

The full survey mesh uses 94,302 triangles. A deterministic adaptive
mesh reduces this to **56,332** (40.3% fewer) while retaining every
original open-boundary edge at the same position. It also retains
each authored rectangle edge's original rounded metric coordinates,
so shared boundaries have two oppositely directed copies of each
edge. Rectangles never bridge a NoData cell. The largest checked
height discrepancy at the original source grid nodes is **0.116 m**
(P90 **0.026 m**). This is sampled geometry error, not a proof of
continuous surface error between all vertices.

In the two same-pose native comparisons between full versus adaptive,
747 and 1,694 RGB pixels changed by more than five codes. Some
individual boundary pixels changed by up to 76 because the experimental
flat sea meets the new mesh at a slightly different sample. This is
not an exact-silhouette, exact-depth, or frame-rate guarantee.
See [mesh receipt](evidence/mesh.json), [fixed views](evidence/same-views.json)
and [full capture provenance](evidence/full-capture.json).

**Do not mount this mesh as an overlay.** The
[prior bank receiver replay](../../../docs/qa/wood-islands-coast/bank-receiver/)
showed joins in the limited area that miss old ground by multiple metres.
A production version needs a measured core, a separately qualified
transition to the old terrain and a coupled test of the actual water
and land draws. This package does not change the playable project.

## Repeat locally

Use the locked Node/Three.js dependencies plus GDAL/NumPy for the
packet. For rendering QA, use Python Playwright and a local Chromium
binary. Retrieve the paired DTM input and its source header using the
[bank source profile instructions](../../geodata/wood-islands-bank-profiles/).
Use the [actual paired Wood QA harness](../../qa/wood-shore-paired/), not
a stock screenshot, to obtain the original terrain and curtain buffer
paths and captured camera. Then:

```sh
repo="$PWD"
a="$repo/tools/art/wood-islands-measured-bank"
w="$(mktemp -d)"
mkdir "$w/public"
cp "$a"/{build.mjs,index.html,shore.ts,capture.py} "$w/"
ln -s "$repo/node_modules" "$w/node_modules"
python3 -B "$a/source-packet.py" /path/to/native-paired /path/to/dated-window "$repo" "$w"
python3 -B "$a/adapt-relief.py" "$w/public" "$w/reduced" > "$w/mesh.json"
(cd "$w"; node build.mjs; find dist -type f -print0 | sort -z | xargs -0 sha256sum > BUILD.sha256)
```

Serve the disposable `dist` folder on localhost port 4714, then run
`python3 capture.py "$w" /path/to/chromium` from the disposable folder.
Run the same in a second fresh copy after replacing just the two
`dated-*.bin` files from `reduced`. The exact archived crop RGB
hashes can be checked with `python3 verify-crops.py`. For exact
comparison against the full-size render, pass its `captured`
directory as the only argument. Native driver output can vary.

Data from [Natural Resources Canada HRDEM](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995)
under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
The raw terrain window and native capture buffers are not duplicated
in this study. No third-party map imagery is used.
