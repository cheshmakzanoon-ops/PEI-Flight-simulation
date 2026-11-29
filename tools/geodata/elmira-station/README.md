# Reproduce the Elmira upper shell

After `npm ci`, use Node 24 with TypeScript stripping (verified on 24.22.3), and Python 3 with Pillow:

```sh
node --experimental-strip-types tools/geodata/elmira-station/bake.mjs "$PWD" /tmp/empty-elmira-shell
python3 tools/geodata/elmira-station/finish.py /tmp/empty-elmira-shell
node --experimental-strip-types --test test/elmira-station.test.ts
```

The bake authenticates the packed building atlas, compressed q1331/195 source row’s 284-row chunk, ordinary DEM, and named upper positions emitted by the [original roof study](../../art/elmira-station-study/roof/README.md). It splits all upper half-edges at shared vertices before finding the twelve outer rim intervals and four internal height steps. It clips the original eight stock wall triangles at Y39.50, retaining their affine surface attributes, and drops all old roof/gable-end faces. The output `elmira.generated.ts` is the runtime packet, while `numeric.json` matches the [compact geometry record](geometry.json). The upper triangle receipt is `ad6b913a201e61acbf480b7a2716c9d63aed0bb3f258c30fcb15756f25f2d759`.

The albedo and tangent-normal/roughness inputs originate entirely in the original procedural shingle art. No photographs, online tile services, or fresh point-cloud files are used. The Python step checks exact decoded texels; different lossless WebP library versions can produce different encoded bytes for the same pixels. The flight build uses the distributed pair with exact byte hashes.

Two separately observed stock projection layouts are accepted. A one-ULP change in the longitude projection scale shifts this tile origin X by 2.91×10⁻¹¹ m and changes 112 tiny UV values outside the station. Each complete origin plus all six attribute hashes must match its own locked tuple, never a mix. The roof’s world transform uses the actual accepted tile origin; all 108 upper vertices retain their original local and global positions. See [the flight gate](../../../docs/qa/elmira-station-flight.md) for the geographic and rendering limits.
