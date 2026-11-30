# Kensington native neutral host (detached, r187)

Diagnostic only. This does not add a site, change timing, display a role witness, enable road/verge art, or authorize a later render. The copied implementation under `street/` is byte-identical to the independently sealed street source. References in `reference/` are the **full native stock-linked** vertex and fragment texts from the signed original north CAST, not unexpanded Three shader templates. Supply them exactly as:

```ts
import roadV from './reference/road.vert?raw';
import roadF from './reference/road.frag?raw';
import groundV from './reference/ground.vert?raw';
import groundF from './reference/ground.frag?raw';
const host = await createKensingtonNeutralHost(street, {
  road: {vertex: roadV, fragment: roadF},
  ground: {vertex: groundV, fragment: groundF},
}, () => false); // permanently false for a neutral run
```

Use the existing route/current original scene, 1200×760 physical RGBA8/depth24 default framebuffer with alpha and four samples, no active XR or renderer shadow map. House and any competing diagnostic wrappers must be off and original object hooks restored. Before calling, the separate fixture must verify the genuine original Dispatch/Start/Scenery view, neutral input and agreed first advancing cut, real CSS size/DPR and unchanging original scope. Call `host.cold(epoch,{holds,stamp,draw})` **instead of** that frame's ordinary render, never in parallel or nested. `draw` must be the literal same `renderer.render(scene,camera)` leaf with no input polling, simulation/world update, HUD advance, or other diagnostic pointer borrowing. `holds()` verifies live same pose and ownership; `stamp()` supplies an exact finite primitive tuple including live pose/time/travel/view and actual camera matrices (wrap state as a caller-held snapshot, not an artificial replacement). When the host does not run it still calls ordinary draw once; do not draw an extra fallback at the call site.

The one cold attempt is four synchronous native default-framebuffer paints: original, independent road-zero, independent ground-zero, and original restore. Both signed original sorted owners must natively appear in every arm. Each zero borrows only its enrolled original slot and the original mesh geometry, not scene or sorting identity; the other is original. `krGain` / `kvGain` never become positive in this host. Both neutral links, ABI allocations/actual bytes, matrix/raster/material state, actual stock sampler bindings including a null sampler-object slot, and old texture/source identity must match the original profile. Unattributed active sampler owner/placeholder, unsupported native program/texture variant, callback takeover, changed original peer program/VAO/command order, or any non-opaque or nonidentical RGBA is a HOLD, not a substitute profile. The selected alternate program/VAO alone may differ in its own arm. No promise that a prior stock host proved this path.

`status()` shows phase/error and whether partial buffers exist. `await receipts()` produces a frozen exact evidence-only receipt (no automatic grant), or returns no receipt on HOLD. `raw(phase)` is copied physical bottom-up RGBA; `archive(phase)` returns copied full draw trace/owner GLSL/matrix/stock-uniform/native-buffer evidence for independent verification, even on eligible partial paths. Texture handles and other pointer IDs are ordinal attestations confined to the current context. Original/restored mark none. Caller owns the evidence transport, real chronology and any fresh native review.

Do not call `authorize` from the neutral fixture. A later independently approved exact in-context receipt would have to name allowed lanes and a real reviewer; archived bytes do not become authority. There is no proof on future paints without rechecking existing live owner pointers, exact programs and actual submitted VAO/sampler/state. `current(epoch)` supplies a narrowly scoped permission object to the unchanged `street.paint` only after that separately supplied approval. No further readback, full GPU copies or shader-source hashing on the steady callback. This is not protection against arbitrary foreign mutators or a performance or photometry claim.

CPU/mock call-state tests, not a native browser gate:

```sh
node_modules/.bin/tsc -p tsconfig.json
PEI_STREET_SEAL=/path/to/exact/previous/pei-kensington-street-live \
  node --experimental-strip-types --test host.test.mjs
```

That earlier seal supplies seven authentic issued typed lane buffers to the test; it does not authorize native output. No browser/renderer was launched to produce this package.

## Distinct post-V4 aggregate-only inquiry (never launched)

This successor does not change the stock renderer, either graft, physical
pose/cut, four paint order, packed scene sources, opaque/alpha guard, receipt
permission callback, or old numerical criteria. The consumed V4 receipt is
83eaa68bb7065a12bb331bf81d2c26a33645a81a664eff8e667f8b1b1f840c89:
original and restored each submitted 178 native commands and matched
physical RGBA b7396fbf9c8a728e4b78c20776ea0b0ced690d79adb6a6c859d05e3ef2bcc1af.
It held at original aggregateMap, with no zero arms and no art. Those
outputs grant nothing to this successor.

A single distinct active-linked uniform may be dormant by proven source:
signed native road's scalar sampler2D aggregateMap has exactly two sample
sites. Neither executes at exact positive-zero aggregateGain because both
are inside its uniform >.0001 gate (searched structurally in both exact
shader profiles). The original JS owns a literal null texture with that
+0 gain while gravel has no loaded source, not a generic missing uniform.
At selected native road submission, require stock uniform wrappers, actual
original/own linked program, native +0 and exact original F32 eye, no sampler
object, genuine renderer-owned empty 2D native handle and immutable filter/
wrap/base/max/compare states. To prove the handle with no writes, passively
wrap the two already-called methods for each synchronized arm: exact stock
r187 WebGLState.bindTexture(TEXTURE_2D, undefined, unit) must route a real
native 2D binding in the first original. Later exact state-route cache hits
are allowed only with that same physically observed handle, same unit and
same slot; no imported proof. Both method pointers unwind. If the first arm is
only cached (or never refreshes this selected old original leaf), HOLD;
do not force a bind, trigger upload or change sorting. An initially unused
native uniform with a foreign texture is not accepted on configuration alone.

Every other sampler still requires its original live Texture/Source/native
handle; unsupported active sampler architectures, null elsewhere, wrong
pointer and nonzero original gravel gain with null remain HOLD. An actually
loaded aggregate texture still takes the normal fully checked path, never
the null exemption. Appearing map, wrapper or gain changes invalidate any
previously independently approved dry lease. Art cannot activate in a
neutral integration which permanently refuses approve/authorize. This one
cold observer is evidence only, not a renderer security sandbox or a
performance improvement.

upstream-source.sha256 records readable original app/r187 source references.
TRANSPORT.md keeps two independent network aborts separately unresolved.
A fresh reviewed native attempt and untouched driver request-failure gate
remain required; this source/test package deliberately has no browser driver,
launch token or build mounts.

## Distinct post-V5 native road camera ABI (never launched)

V5 immutable receipt ca33a044221f60df5e7d7e569d28b5b5743e07addc84216d02eba8427bcf1984
again held on its first original native paint, this time at "missing live
linked uniform cameraPosition". Original and restored each issued 178
commands and identical physical RGBA ca958ab3e072a1f4011cdd1b6830b1f466a895f90b3f4715fe543364e809f956.
No candidate draw or completed equal-zeros receipt exists. V5 recorded
eight watched transport completions (two detail catalogue requests and six
hedge ranges), no failed requests and no page errors. It does not clear V4
transport or enable this successor. Its reported error is after uniforms
in the selected source verifier; the rejected frame does not archive that
road leaf, so do not infer which aggregate profile was actually observed.

The exact old Road vertex declares its generic Three cameraPosition but
does not read it. The exact Road fragment contains one possible read,
normalize(cameraPosition - pos), solely under USE_TRANSMISSION, which is
never defined in the exact MeshStandardMaterial profile. PMREM reflects from
camera-space vViewPosition transformed using the real viewMatrix; it does
not use this uniform. The canonical Road graft only adds its physical
metres, gain and gl_VertexID gates (no new cameraPosition read). Conversely
the exact regular ground fragment directly reads cameraPosition both for
distance and final aerial fog, unchanged in the Ground zero. Neither path
is optional. An unexpected active road camera uniform or a missing/changed
ground camera uniform holds.

The single permitted absence is therefore explicit in each exact-source
readback: Road getUniformLocation(cameraPosition) must be null, on the
signed old and signed original-graft zero program. Native Road uploaded
P/M/V/MV and regular Ground P/M/V plus direct cameraPosition remain exact
F32 copies of their accepted CPU inputs. Singular/bad projection/view
pairs hold. Road eye/inverse projection/inverse view fields are labeled
derived F64 from native P/V; they are not fabricated uniforms. A CPU
homogeneous one may differ by bounded binary64 arithmetic roundoff
(existing CAST at 190 exactly records .9999999999999998), but the native
uploaded affine row remains exact and both CPU/native matrix pairs must
be reciprocal. The same accepted program lease demonstrates exact current
P/M/V/MV and no road uniform on a later actual leaf; full inverse
materialization is cold only.

Verification commands besides the prior strict TSC and 11 CPU/mocked tests:

    python3 check-camera.py
    node --experimental-strip-types replay-cast.mjs /path/to/archived/CAST/receipt.json

The first verifies all eight exact authored/original source stages,
preprocessing the ES300 conditional structure. The secondary offline
shaderc pass compiles all eight with only symmetric ES310/legacy average()
compatibility edits and checks camera loads in SPIR-V (Road 0 in all, Ground
fragment 2 both). A counterfactual transmission macro exposes one Road
read and remains unauthorized. The second verifies all seven actual
historical Road/Ground lanes at three CAST eyes and checks matrix arithmetic
against previously captured ground P/V. Neither is native linking for the
new zero materials or a new appearance claim.

For a separately reviewed neutral bridge, the only changed app dependency
files would be host.ts, native-evidence.ts and new camera-abi.ts.
The old variant source, aggregate-bind.ts, street owners, textures,
controls, geometry, itinerary and thresholds are byte-identical. No app,
Browser, network, clearance or approval actions are in this sealed package.
