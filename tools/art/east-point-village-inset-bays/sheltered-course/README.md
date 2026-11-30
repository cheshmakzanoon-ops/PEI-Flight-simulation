# East Point /193 | sheltered-course body finish (V3)

This detached GLB is a distinct correction after the V2 optical HOLD.
The same two signed authored sides now have a softened lap shoulder and
locally quieter board differences. Original 0.235 m courses, 2.82–3.69 m
modeled stagger, damp field and palette remain, so the wall still reads as
overlapping boards without outlining every lap as a hard line. There is no
survey/access/paint or property-specific material claim. See PRELOCK.md
before any future review; neither V2 nor an existing real-air route is rerun
or approved by this package.

The exact two meshes have 220 authored triangles and ten untouched old
roof/wall triangles. POSITION, NORMAL, TEXCOORD_0, TEXCOORD_1 and the inactive
source-color provenance all remain byte-exact. No draw, geometry, node,
opacity, normals, clipping, render-state or material parameters are altered
relative to V2. Only the two body chart tiles in each of the existing
2048 × 512 maps change; the fourteen other islands per map are byte exact,
including main and return reveals, full trim, ledges, panel and glass.
Textures remain 12-pixel guarded and stable for within-tile L0–L4 support.
The coarser native mip tail can mix charts; no hardware filtering, motion
or real flight claim. At 333,996 bytes this is still one standalone binary
glTF with no URL dependencies; the textures consume about 10.67 MiB
including mips at nominal RGBA8, not measured GPU allocations.

The new wall function integrates the two feathered periodic shoulders over
each texel instead of modulating a hard dark box. The lap contribution is
centered around the V2 cycle mean at locally fixed exposure; no whole-wall
color adjustment is applied. The decoded L0 atlases show adjacent vertical
Y′ P99 26.14→14.93 codes on both walls and mean differences of −0.015 /
+0.085 codes, before lighting, projection, visibility or nonlinear tone
mapping. This is **not** the frozen native 14-code acceptance result.
Roughness fine structure is likewise touched only in each wall-body tile.
All traceable visual changes are original art, with no photo pixels.

Dry reproduction in this directory (Node 24, Three r187 already present):
```sh
sha256sum -c SOURCE.sha256
sha256sum -c OUTPUT.sha256
node --disable-warning=ExperimentalWarning portable.mjs --verify
node --disable-warning=ExperimentalWarning texture-compare.mjs --verify
node --disable-warning=ExperimentalWarning --test finish.test.mjs
./node_modules/.bin/tsc --noEmit --strict --target ES2022 --module NodeNext --moduleResolution NodeNext --allowImportingTsExtensions --skipLibCheck --lib ES2022,DOM materials.ts original/east-bays.ts
python finish_boundary.py original/east-193-inset.glb east-193-inset-sheltered-course.glb
```

No native/browser, app, public branch, photographic data, deployment,
renderer approval, or installed scenery.
