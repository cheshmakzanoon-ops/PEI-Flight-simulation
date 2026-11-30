# Kensington /236: texture-only flight LOD1

The exact, untouched original detached studio whole building has SHA-256 `464af9f68b2cdce5e14c3839acd0a287954d1281446f1767f3f3c9e3bc44eca3`. LOD1 is a separately generated portable Three r187/GLB derivative, not a substituted studio master, geometry simplifier or a route change. Use the original for genuinely close or higher-DPR close scrutiny. Use the derivative to investigate a future locally bounded flight installation only through its own placement and linkage qualification.

## Exact preservation

Only the six embedded PNG images and consequent buffer offsets/size fields change. All 52 non-image BufferViews are byte-exact; all 13 opaque material definitions, meshes/primitives/nodes/transforms, accessor layout and bounds, UVs, indices/implicit triangle order, flags, samplers and per-material distinctions are identical. This includes all 5,236 triangles, real original recesses, old roof, protected other optical surfaces and separately authored threshold. Nothing adds an absolute placement to the detached asset. Tested with the actual Three r187 GLTFLoader; the common packed map object is shared by AO, roughness and zero metalness in both loaded assets.

The original embedded atlas PNGs have wall 1536×1188 and roof 770×498. LOD1 retains the same normalized UV chart and puts each base at the original nominal first mip dimensions, wall 768×594 and roof 385×249. `make-lod.py` uses equal-area 2×2 filtering on actual decoded colored base. Base color is converted sRGB → linear, averaged, then encoded sRGB. Packed AO/roughness/metal are averaged linearly without tint or palette changes. Active normals are decoded in tangent space, vector-averaged, then normalized and quantized. Deliberate all-zero blank normal padding remains blank. Mixed blank/painted normal patches average only the true normals: all 396 such wall mip texels are outside each of the 1,536 active UV triangles even after accounting for the base-level bilinear footprint and four additional LOD1 texels. Later minified device footprints are not asserted by this UV check. No imported picture or invented full-resolution relief.

## Budget and range

| | Existing studio | Flight LOD1 |
|---|---:|---:|
| GLB file bytes | 3,145,964 | 1,329,188 |
| RGBA8 six complete mip chains, bytes | 35,326,968 | 8,828,232 |
| Same submitted model triangles | 5,236 | 5,236 |

This is a 75.01% reduction in a precise **nominal memory estimate**, not measured WebGL memory, transfer verification, renderer latency or guaranteed driver allocation. It assumes one four-byte chain per unique uploaded image, including sRGB or linear roles, no allocation padding or duplicate caching. GLTFLoader independently finds exactly six texture object/Source pairs, and the original sampler remains trilinear.

The physical UV and position derivatives give about 34.01–34.58 original wall texels and 28.02–28.03 roof texels per metre. An illustrative 760px-high 53° centered, perpendicular view at 100/250/500m uses original nominal wall mip level ranges 2.16–2.18 / 3.48–3.50 / 4.48–4.50, roof 1.88 / 3.20 / 4.20. The LOD1 indices are just one lower in this model. This demonstrates useful expected scale at flight ranges, **not** actual gameplay/camera visibility, visual equivalence, survey, approved mounting or native mip selection. A higher-DPR closer lens can need level 0 and requires a different qualification. Before world activation require actual validated same scene P/UV/ownership, texture uploads/resident memory, signed original-vs-derivative rendering, stable switching without seam shimmer, and human 1× check.

## Reproduce without graphics

Provide the exact SHA studio model, Node + pinned repo `three@0.187.0`, Python 3.12, Pillow 13 and NumPy 2.3.

```sh
export KENSINGTON_236_EXACT_STUDIO=/path/to/broadway-236-corner.glb
sha256sum -c SOURCE.sha256
sha256sum -c BUILD.sha256
node --test lod1.test.mjs
OUT=$(mktemp -d)
python3 make-lod.py "$KENSINGTON_236_EXACT_STUDIO" "$OUT/lod.glb" "$OUT/lod.json"
cmp "$OUT/lod.glb" models/broadway-236-corner-flight-lod1.glb
cmp "$OUT/lod.json" LOD1.json
python3 flight-projection.py "$KENSINGTON_236_EXACT_STUDIO" | cmp dry/FLIGHT-FOOTPRINT.json
```

No HTML, shader modification, browser, game install, multiplayer/live checkout, Git or publication participates in this offline stage.
