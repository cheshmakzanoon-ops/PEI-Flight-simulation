# Dalton Hall roof preview: explicit virtual flight

To request the virtual campus pass, open the atlas with
?departure=dalton-studio-campus. Standard may be omitted or set explicitly
with &scenery=standard. The existing bare &diagnostics flag (or an empty
value) is optional. Other flags, repeated controls, aliases and Detail do not
admit the preview. Dalton is not part of the ordinary departure catalogue.

Use the original Chase view. Wait for “Dalton Hall roof preview ready” and
press Begin flight. The Dispatch render itself is original; the Ready
message records a completed original opaque sorted render-list entry with
the authenticated owner. Beginning before Ready, automated/synthetic Begin,
map travel, another camera, an unsupported rendering path, missing proof,
or leaving the signed owner all keep or return to original scenery. A clean
return to Dispatch can stage a new Begin; resuming, a late packet or a return
to Chase cannot automatically turn the roof on. The aircraft can still fly
the island; the preview does not constrain flight. Applying a scenery
reload while this private departure is selected reopens ordinary
Charlottetown Harbour instead. A deliberate reload of the exact opt-in URL
requests another local session. Not for navigation.

## What changes

Only the signed, compressed q1200031 row 112 may replace its original
flat cap with the previously fitted four-plane main hip. The upper wall
closure meets that roof; the original wall feet, footprint, material,
ordinary window pattern, texture set and other buildings retain their
existing authority. This is not the separate authored façade, a new survey,
current premises, or a claim about individual windows. The route uses the
same measured existing game terrain/Cover, coordinates, virtual heading
77° and 56 m AGL as the private optical test. It changes no terrain,
collision, water, plane, camera path, or lighting.

There is no new fetch, draw/pass, material, texture or global Capital/
Tignish permission. A valid opt-in prepares one second CPU geometry from
the same original 18,543-byte stream chunk and validates every untouched
vertex byte. It contributes 52 extra triangles in the same original opaque
draw while active. The replacement adds about 1.16 MiB of typed attributes
at that tile (1,220,982 bytes, before allocation/driver overhead); the
original fallback remains resident for the same tile lifetime. No hardware
timing or GPU-memory measurement is claimed. Original geometry is restored
before natural Three traversal on retirement; nothing is swapped only at
renderBufferDirect. The unmodified r187 upload, culling and sorted opaque
draw path remains in charge.

## CPU replay

After normal local dependencies are installed:

    npm test
    npm run build
    node --no-warnings --experimental-transform-types --import ./test/private-stock-loader.mjs --test test/dalton-campus-source.test.mjs test/north-cape-stand-private.test.mjs

The source replay uses checked in terrain, Cover and Buildings assets only
and tests actual stock+candidate emission, exact original shaders and each
typed attribute, wrong-but-decodable wire, unsafe ground and registry loss.
It cannot qualify native pixel output or the DOM trust/timing checks.

## Native geometry replay

Historical *detached* natural-path native receipt SHA-256
378c0c213c1fd3ddb750d151857e3ac2ea07b3a6aaa97da1db0520a49bced9a3:
1080×700 DPR1 four-sample normal Chase, 1,147/3,106 changed RGB pixels
with zero exterior, aircraft or alpha spill. That establishes output
isolation and visible shape for the source geometry; the additional runtime
smokes below exercise the installer itself. Other viewport or back-end
configurations were not tested.

Use only first genuine 4× normal-Chase paints in original [200,208) and
[320,328) m travel windows; no lens/movement/clock change, retime or second
choice. Require received literal signed q byte range and shader, genuine
completed stock Dispatch before the trusted real Begin, and the active
candidate's actual native draw in both live windows, not just readiness
or an accumulated counter. Verify the real typed VBO upload layouts and
bytes of the exhaustive six lanes, same sole mesh/material/program/sort slot
and physically unpadded original/candidate triangle aperture; same-frame
old controls are diagnostic and must use natural traversal, too. Retain
the original paired role maxima/minima, no unintended alpha/hull/other
exterior and exact restored control. The original lower wall role is
retained, not a zero pixel change assertion on the upper roof join.

Test separately: plain and Detail/foreign/duplicate queries cannot list
the private route; early genuine Begin before an exact signed read cannot
late-arm; camera exit and return do not resurrect; Atlas travel/restart
and foreign Dispatch are stock; deliberate same-route return needs a new
completed Ready and trusted Begin; in-flight offscope eviction unloads
the optional arrays. Any refusal stays recorded. No production adoption
decision is implied solely by the test.

The shipped scope is deliberately narrower than full scenery coverage. The
same geometry has a two-view [native comparison and compact evidence](dalton-measured-main-roof.md).
To replay the actual compiled preview on a known four-sample Chromium
setup, build the application, then run the following from the repository
root with Python Playwright and access to a local Chromium executable:

    python tools/qa/dalton-main-hip/production-native-smoke.py --dist dist --out ./dalton-smoke-result --chromium /path/to/chromium

The observer reads only existing, authenticated uploads on the simulator
canvas. It does not insert a mesh, supply visibility, force a camera,
or modify the application. It checks signed ordinary stock and alternate
draws, activation during genuine flight, camera restoration without
resurrection, Atlas state, and rejection of a conflicting Detail URL.

Two independent compiled-application replays, also at 1080×700 DPR1 with four
samples, are attached: [flight and camera
scope](../../tools/qa/dalton-main-hip/production-route-receipt.json) and
[Dispatch and Atlas lifecycle](../../tools/qa/dalton-main-hip/production-lifecycle-receipt.json).
The first checked native signing before and after trusted Begin, increasing
signed draw counts at two flight apertures, original buffer restoration on
camera change, and a fresh incompatible URL. The second held one original
HTTP asset intentionally: early Begin and later delivery stayed stock, a
synthetic click did not arm it, real fresh Dispatch and Begin armed it, and
actual **Fly from here** into Cavendish stayed stock until the campus was
explicitly selected and begun again. To reproduce that separate controlled
negative and reentry test, substitute `production-lifecycle-smoke.py` in the
command above and choose a different output directory.
