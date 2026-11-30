# Souris /50 | Selective harbor-facing wall geometry

This is a detached, playable-integration candidate for **one** harbor-facing
wall of the [full original art specimen](../). It keeps the other five
original wall sides, flat roof, footprint, terrain, and separately rendered
Crockett building unchanged in the signed old indexed geometry. This folder keeps the original detached authoring proof.
See the [separate player validation](../../../../docs/qa/souris-harbour-facade/)
for the limited ordinary-flight use.

The source-only derivation retains three genuinely recessed joinery groups
on side 4 of the signed virtual envelope. It uses 494 authored triangles and
59,280 bytes of position, normal, color, and roughness data in a single
opaque, texture-free Three.js geometry. The shell matches all 48 original
wall and roof positions under the same proper rigid transform; native
contained placement is still unverified. Exact signed original indexed
order is preserved except the six words for side 4, rows [3525,3531).
The prior named-building exclusion is preserved and the remaining
34,197 old original indices are emitted without mutating their source.

The projected aperture was sufficient to plan a future check from the
archived virtual aircraft cameras. It is not a newly observed result;
protected ground, canopy, HUD and moving geometry still need fresh
native tests. The edge-on return and its door are explicitly excluded
from the new asset. Neither scope implies a survey, real businesses
or construction, or the full studio texture and material fidelity.

## Detached replay

Use a fresh directory to replay the exact signed banks:

```sh
project="$PWD"
path="tools/art/souris-ordinary-envelope-50/harbor-wall"
scratch=$(mktemp -d)
cp -R "$path/." "$scratch/"
cd "$scratch"
sha256sum -c ARCHIVE.sha256
tar -xzf source-bank.tar.gz
ln -s "$project/node_modules" node_modules
sha256sum -c SOURCE.sha256
./node_modules/.bin/tsc --noEmit
node --no-warnings --experimental-transform-types --test tests/*.test.mjs
node --no-warnings --experimental-transform-types emit.mjs --verify
sha256sum -c OUTPUT.sha256
```

The original relative shell inherits the historical virtual building source,
Natural Resources Canada Automatically Extracted Buildings, under the Open
Government Licence – Canada 2.0. All building detail is original authored
artwork, not image-derived copies.
