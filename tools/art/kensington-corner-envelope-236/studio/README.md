# Broadway corner 236 | detached architecture study, seated-threshold variant

This packet is original architecture art over one verified **virtual** old
Kensington shell. It does not identify a civic property, business, present
condition, cadastral geometry, measured windows, heights or materials. No
app, runtime placement, gameplay/route alteration, or new native imagery.

## Why this virtual shell

The large pale stepped block visible beside Broadway in both original standard
Scenery North measurements has one exact owner, **q032122/236 [15333,15417)**.
It is not the station (owner /149), a measured roof handoff or /192 behind
it. Current stock source reproduced all 28,686 GPU-readback position vertices
at each archived old 190/235/330 measurement. The exact published signed
wire and archived old road -7,1 readbacks were checked. The authentic rendered
road triangles stay 10.644 m from the selected virtual footprint, and the
nearest adjacent old AEB owner /192 is about 5.809 m away, before any art.
Original side #8 physically faces the authenticated road toward NRN ordinal
3760, to within the recorded old direction and contour, not a geocoded
entrance. #5 and #3 are the routinely visible wing walls; #7 is the connecting
short corner face to #8. The entrance is intentionally on the road-side
face even though the original steep down-looking flight sees it edge-on.

`dry/OWNER-LOCK.json` gives the source legs, proper role names and original
camera checks. The old 193.136m and 237.332m poses have 7,833 and 13,594
five-witness first-hit samples of the owner against the same exact old AEB
tile; #5/#3/#7 walls account for 5,656 and 9,020 of them respectively. This
is CPU optical opportunity, not native pure color-role qualification or
authority that vegetation/HUD/aircraft doesn't touch any particular sample.
The complete old owner leaves one common homogeneous viewport side at the
historical negative. No retiming, canopy suppression or camera movement is
suggested or authorized.

## Illustrative entry contact correction

The immutable original art (`186071a3…`) was already detached and is
retained, but its illustrated #8 sill would be 13.3–38.6 mm below the
old virtual receiver. Do not mistake it for a placeable exact doorway.
This separate variant raises only the existing nominal side-8 sill from
1.424 to 1.584 local m at the unchanged station/width/head. Its .092 m
original outward allowance and bounded cast threshold extend down into
the old ground; there is no standalone step, stair, ramp, shadow/terrain
or floor modification. The full rectangular .137172 m² threshold pad
falls in one authentic native-readback old N112 facet, row 12196.
Independent full continuous clip at all three archived captures and
both physical model conventions gives 0.1024–0.1467 m visible
step-up envelope without a floating lip: lowest outside face starts
at least 19.3 mm below the existing old receiver. These are modeled
simulation clearances, not as-built or building-code statements.

`dry/ISOLATION.json` proves 4,914 other triangle tuples unchanged,
all six original textures/decoded digests byte-identical, same unchanged
outer roof, toe, relative source and 36-triangle control, and no change
to the 34 other illustrated apertures. Only the lower side-8 aperture,
attached stone foot and its planar splits differ. Nothing has been
rendered or mounted in any live scene.

## Artwork

- Ten exact old lower wall planes, both wing setbacks, the original toe
  profile, and the existing flat eight-triangle cap. All 84 source positions
  round back to the original through one unplaced rigid reframe. Openings
  refacet only their illustrative cuts; the old eave/grade support is fixed.
  The relative virtual 229.939 m² plan and .73145 m toe variation are not a
  physical field survey. The unseen bottom is just a structural closure.
- Original weathered sandstone foot and lime-washed mineral render, soot-dry
  graphite roof in the original cap, quiet moss-colored wood, muted molded
  lintels. Independent boxed pigment/normal/roughness-AO maps with guarded
  texels and glTF mips, all original procedural material. No copied photo,
  texture download, roof drain invention, sign, steps, machinery or roof
  height change.
- Two visible wings get intentionally unequal grouped display bays, shorter
  serviced panes, and quiet upper sash. No full-window graph paper. The
  physically backed glazing uses three muted roughness/pigment families;
  opaque and not labeled actual glass in the original area. The one #8 door
  has real paneled depth and a modest illustrative stone threshold, not a
  raised external stair. True windows are recessed .247m in the local model.
  138 documented wall prism supports and a maximum .093m accessory allowance
  protect the represented plan and neighbor. No device or scene facts
  are inferred from the studio lighting.

Both studio arms are portable zero-transform Three r187 GLBs. The finish is
5,236 triangles, 13 opaque primitives and six embedded original PNG maps.
The control is a closed 36-triangle exact old outline with catalogue pigment,
not the original game ShaderMaterial. The neutral pedestal outside the GLB
is invented studio context only. No model or camera has world coordinates.

## Verification and replay

Strict TypeScript, Vite, eight geometry/loader tests, and byte-exact package
replay. Important checks include all original roof and toe seams, same
original triangle positions/order in the control, full owning prism on each
added face, real world-space inward ray depth and deliberately varied pane
material, zero external GLTF dependencies, and real Three r187 CPU
GLTFLoader plus lossless PNG decode.

With pinned Node 24/Three r187, in this directory:

```sh
./node_modules/.bin/tsc --noEmit
node --no-warnings --experimental-transform-types --test specimen.test.mjs
mkdir -p /tmp/broadway-236-replay
node --no-warnings --experimental-transform-types export-corner.mjs finish \
  /tmp/broadway-236-replay/finish.glb > /tmp/broadway-236-replay/finish.json
node --no-warnings --experimental-transform-types export-corner.mjs control \
  /tmp/broadway-236-replay/control.glb > /tmp/broadway-236-replay/control.json
cmp /tmp/broadway-236-replay/finish.glb dist/models/broadway-236-corner.glb
cmp /tmp/broadway-236-replay/control.glb dist/models/broadway-236-control.glb
```

The original private input replay is optional. `emit-old.mjs REPO DEST NATIVE`
requires the signed stock local files and the untouched original Broadway
native archive (no web or new render); `select-owner.py DEST` replays
metrology, and `extract-shell.mjs DEST NEW_RELATIVE.ts` returns the same
already-provided world-free shape. Historical full atlas captures are private
analysis inputs and are neither GLB assets nor bundled with the viewer.

If root separately authorizes a look, static preview supports
`?mode=finish|control&lens=front|street|roof|entry|detail` on localhost or
other Web Crypto secure contexts. `window.envelopeStudyReady` is filled only
after source bytes are checked and a real synchronous paint; contains exact
camera, physical raster, counts and detached labels. No such paint occurred
in this source packet. A later favorable studio look still isn't an ordinary
flight role pass or approval to install.

For the optional exact isolation replay, use the frozen previous detached
archive and original archived native Cast readback (not a new render):
```sh
python3 verify-threshold.py PRIOR-STUDY AUTHORIZED-OLD-NATIVE-CAST
node --no-warnings --experimental-transform-types verify-isolation.mjs PRIOR-STUDY
```
