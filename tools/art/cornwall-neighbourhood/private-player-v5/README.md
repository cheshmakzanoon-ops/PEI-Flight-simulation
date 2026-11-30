# Cornwall and Kensington: a private combined flight preview

The local update adds one original shingle material on the exact original
pitched roof in Cornwall. It does not alter that roof’s geometry, silhouette,
eaves, walls, surrounding buildings, aircraft or landscape. A separate
Kensington launcher option preserves the earlier four façade scene.
The Broadway option preserves the earlier separate corner scene.
The latest Lacardy façade models and Maple Lane experiments are not part
of this build.

The Cornwall option warms the exact old q031111 owner in Dispatch, pins
all six original geometry lanes and its material, and uses a typed marker
on only the 12 old cap vertices. One true preview click opens the existing
Scenery camera; it never changes physics. Only an authenticated, still
current owner at flight distance 155–370 m can draw. Leaving the view
retires the preview for that flight. Ordinary Begin uses original scene
materials. These builds are local previews, not updates to the standard
player or universal driver compatibility claims.

## Reproduction

Start with the exact private V4 source basis. Apply
`source/cornwall-player.patch`; run the locked TypeScript/Vite toolchain.
`source/SOURCE.sha256` and `source/BUILD.sha256` describe the sealed
scoped development build. The signed dynamic module uses normal rendering,
not a native test API or pixel readback. The independent test harness reads
actual WebGL state from a distinct testing browser.

Use `update/assemble-v5.py` with the original V1 ZIP, the built source root,
the verified V4 inner asset manifest, the old V4 launcher, and a fresh
folder. The output archive has deterministic order/metadata and was rebuilt
byte-for-byte. End-user launch uses only the original V1 archive and V5
update; there is no dependency on installing V2–V4 first.
See [start instructions](update/START-HERE.txt). The original manifest,
every file and the exact update identity are checked before the launcher
starts serving localhost.

## Exact playable acceptance

The exact extracted original V1 and V5 pair ran at **1200 × 760** and
**1280 × 720** with DPR 1. Trusted Begin produced advancing gain-one
native Cornwall positions with the expected linked roof shader. Native
positions remained original; the six original payloads and one exact
cap mask did the work without replacing geometry. Real V retired the
preview before Scenery was entered again within the flight range.
Ordinary Begin on the preview URL and the separate original-only launcher
profile stayed entirely stock.

At 1280, the positive and ordinary cases completed together; the
original-only control completed separately against the same exact ZIP
after the observer was taught the exact inherited optional hedge ranges.
The final three accepted cases at each raster recorded no request or page
failure. Prior consumed stops remain distinct from those passes.
[1200 native result](qa/NATIVE-1200.json) ·
[1280 combined exact results](qa/NATIVE-1280.json) ·
[Kensington and Broadway compatibility](qa/legacy-compatibility.json)

These tests verify the actual typed buffers, linked program, camera
movement and trusted controls, not hardware-general compatibility, FPS,
or an opinion about shimmer at every motion rate. Use the ordinary
launch or V to return to the stock path.
