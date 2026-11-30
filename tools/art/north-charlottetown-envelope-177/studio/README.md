# Detached cedar envelope 177

This original Three.js/TypeScript specimen dresses a residential-sized **virtual**
envelope, not a property reconstruction. No site coordinates, engine mount,
photographs or inventory changes. The authored side entry, grouped sash, smaller
service lights, cedar, rubble, roof finish and eave/rake accents are original
illustrative work, not observations of present or past building materials or
openings.

## Source and fit

The signed q12000133 /177 row [10371,10413) is a four-wall plan of
212.49760665209033 m². The original contour varies 0.6648111343 m at the toe;
the two original gable slopes rise 2.9700002670 m above the eave. The raw roster
contains eight lower-wall, four pitched-roof and two gable infill triangles.
For the detached exterior, the inward-wound cap/gables are re-oriented without
changing the original triangle geometry or diagonals. The exact signed virtual
shape has no added ridge or pitched volume. Its unseen bottom is merely a
closure at the original toe; it is not mapped topography or a floor plan.

The existing cedar panel [10371,10377) had the declining base in reverse
orientation. A **single lateral reflection** seats it, correcting triangle
winding while retaining the five .22 m deep illustrated recesses, prior .115 m
sill relief and all three original image bytes. No stretch, slope editing,
opening enlargement or surveyed orientation is inferred. The other faces
retain their original structural support; additional relief has an explicit
bounded plan prism (new outward limit .081 m). 42/42 original coordinates
round back to the signed source; only relative GPU float quantization remains,
at most 0.000000344471 m from the rigid reframe. Original whole typed hashes
and row hash are in the generated source; no absolute origin is emitted.

The new three-face finish has seven real opaque .22 m recesses for grouped sash
and narrow service lights, one recessed fielded side entry, a grounded stone
palette, and two plaster-free timber gable accents with actual molded joins.
Independently authored .161 m cedar courses use staggered plausible varying
widths. Roughness and tangent relief have their own filtered meter-space maps.
The true original roof carries a quiet signed-shape graphite finish; roof
geometry is the same as in the control. No lighting from photos, baked glazing
illumination, displacement of the terrain, eave extension or steps.

## Verified outputs

- `dist/models/cedar-177-envelope.glb`: self-contained exterior GLB with
  1,652 triangles, 20 primitives and nine original PNG maps.
- `dist/models/cedar-177-control.glb`: 16-triangle closed structural control
  with original catalogue pigment, **not** a live player-shader control.
- Both carry no placement/transform. Each has a corresponding JSON receipt.
  The studio support slab is deliberately neutral and not exported.

With the pinned toolchain (Node 24, Three r187, TypeScript and Vite), regenerate
without install into an isolated copy. The generator writes only fresh files:

```sh
mkdir -p /tmp/cedar-177-replay
node --no-warnings --experimental-transform-types export-envelope.mjs finish   /tmp/cedar-177-replay/finish.glb > /tmp/cedar-177-replay/finish.json
node --no-warnings --experimental-transform-types export-envelope.mjs control   /tmp/cedar-177-replay/control.glb > /tmp/cedar-177-replay/control.json
cmp /tmp/cedar-177-replay/finish.glb dist/models/cedar-177-envelope.glb
cmp /tmp/cedar-177-replay/control.glb dist/models/cedar-177-control.glb
node --no-warnings --experimental-transform-types --test envelope.test.mjs
./node_modules/.bin/tsc --noEmit
```

The exact local shell provided here can additionally be regenerated with
`node extract-envelope.mjs RAW-OWNER CANONICAL-owner.generated.ts OUTPUT.ts`.
`RAW-OWNER` is the authorized original 7-lane q12000133 capture (including
the *unchanged* original spans JSON); that whole capture is not duplicated
here. `verify-body.mjs RAW-OWNER` is an independent rigid inverse check;
neither script emits a world placement.

The compiled studio, when separately authorized, opens
`?mode=finish|control&lens=front|wing|roof|detail`. Use a loopback static
server or HTTPS so the studio can verify the exact GLB SHA using Web Crypto.
Ready (`window.envelopeStudyReady`) includes checked bytes, transforms,
framebuffer/sample layout and counts after a synchronous real render. A
native 1× visual judgement/measurement is **not** part of this source packet.
No browser, gameplay, broader asset or placement authority is assumed.
