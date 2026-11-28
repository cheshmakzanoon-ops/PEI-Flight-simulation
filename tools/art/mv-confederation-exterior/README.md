# MV Confederation: detached exterior and raised-visor study

An original Three.js/TypeScript interpretation of the blue-and-white, double-ended ferry seen at Wood Islands. It is not installed in the game. The curved plated hull, two raised end surrounds, stepped passenger decks, deep window returns, central two-facing bridge, end masts and one seated tender are geometry, not a photo or borrowed model. No operator mark, lettering, donor texture, real sailing path or live ship condition is represented. The dated photos establish coherent visible cues rather than dimensions for every detail.

![Opposite 1:1 crops at physical flight scale](studio/reciprocal-apparent-size.webp)

There are two actual **1200 × 760** studio frames from reciprocal local-metre cameras at [311.61 m](studio/oblique-end-a.webp) and [316.39 m](studio/oblique-end-b.webp). They show 12,196 and 11,944 retained silhouette pixels. The [147.56 m deck crop](studio/deck-detail-crop.webp) shows the silhouette's layered rails, glass recess and rough plating. “1×” refers to unscaled native-size device pixels; rendering used a real four-sample software Mesa GLES attachment and exact expanded r187 shaders, not a browser or route capture.

![Matched low-angle closed and static lifted end studies](studio/single-visor-closed-and-raised.webp)

At the **same 84.23 m local camera**, the alternate study raises the original kind of curved shell without floating poles. It has two exact packed joins at the retained lip, a separately closed shell surface and an actual visible backed throat. The centre ray reaches that authored back 10.227 m deeper than the closed face; this is a mesh test, **not a vessel measurement**. Only a single end was treated and the opposite end and lower water-facing shell remained exact in the compared ray test. This is not a reproduction of a working hinge, loading deck, opened height, surveyed vehicle clearance or live berth. The apparent detail is illustrative, including the simple visible stops, glazing and relative cockpit height. No boats, pier or shoreline were inferred behind the bare studio sea.

## Sources and custody

[Transport Canada's vessel record](https://data.tc.gc.ca/v1.3/api/eng/vessel-registration-query-system/canadian-registry-large-vessels/official-number/815540) confirms the 1993 steel carrier, official number 815540 and IMO 9050008, with separate length/breadth/depth fields **96.012/18.7147/12.0396 m**. Only registered breadth is used as a geometric constraint. The illustrated overall tip-to-tip 114.2 m envelope is a different quantity and is not asserted to be the register length or an as-built survey. [TSB's published 2022 report](https://www.tsb.gc.ca/eng/rapports-reports/marine/2022/m22a0312/m22a0312.html) confirms the double-ended type and elevated bridge. [2021 berth photography](https://commons.wikimedia.org/wiki/File:2021-08-21_01a_Ferry_terminal_at_Wood_Islands_PEI_Canada.jpg) and [Northumberland Ferries' dated operator account](https://www.ferries.ca/media-releases/ns-pei-ferry/northumberland-ferries-limited-update-on-mv-confederation) independently support a large opening/visor, not its dimensions, mechanism, exact hue or current condition. Credit, dates and data/license boundaries are in `SOURCES.json`. Nothing was traced or reproduced as imagery.

## Costs and limits

- **10,772 closed / 10,976 alternate triangles**, a single opaque subject renderer draw, no subject texture and no scene mount. A standalone hull has exact opposed paired edges; other fitted components are not claimed to be a single mechanical watertight assembly.
- The studio adds an authored sea and a separate four-sample mirrored pass of the same subject sign-clipped at the studio plane; its framebuffer texture is generated at runtime by the **studio capture only**. No added in-game water or reflection cost is implied. Mirrors never change fully owned opaque ship pixels in these captures. Proxy self-shadowing and patterned water illustrate depth, not any surveyed Northumberland Strait conditions, current tide, next schedule or real wake.
- No accepted placement evidence. A live version needs an explicit safe wet footprint/clearance and protected navigation and shoreline geometry; a true route/camera and tests of real ocean, foreground, reflection, and performance. The [2026 terminal work notice](https://www.canada.ca/en/transport-canada/news/2026/10/government-of-canada-invests-73-million-in-new-infrastructure-at-peis-wood-islands-ferry-terminal-to-support-safe-ferry-service.html) is another reason not to mount against an assumed current wharf. No terrain, physics or app behavior is changed.

The separate [depth compatibility test](depth/) shows why the detached
material cannot be imported directly into the current game's water scene.
Its adapter is verified only in an opaque native workbench, never mounted.

The [stock ocean witness](stock-water/) compares a hypothetical closed-model
projection with actual existing in-game water. No vessel was drawn.

The [native in-flight comparison](in-flight-proof/) rendered the actual closed
asset in a separate private build. The sample ownership passed but light at
the waterline still does not hold up, so this is not a selectable preview.

## Reproduce

Use `makeConfederationDetached()` for the closed exterior. The separate exact option `{studyPose:'static-raised-negative-end'}` returns the nonanimated inspection alternative. The returned local-metre mesh has no parent; use its `dispose()` when done. It does not add a water plane. For a Linux capture: Node 24, Three 0.187 with project deps, TypeScript 5.9, Mesa EGL/GLES unit, Python 3, NumPy, Pillow.

```sh
d=tools/art/mv-confederation-exterior
./node_modules/.bin/tsc -p "$d/tsconfig.json"
node --experimental-transform-types --test "$d/confederation.test.mjs"
bash "$d/capture.sh" ./mv-confederation-new-capture # choose a fresh path
python3 "$d/compare-capture.py" ./mv-confederation-new-capture
(cd "$d" && sha256sum -c SHA256SUMS)
```

The capture regenerates all independent frames, masks and both unscaled contact sheets. The comparator checks full decoded pixels against the retained evidence, not the WebP encoder's byte choices. Different render drivers can produce numerical differences. Captured colour, source SHA, single-pose portal mask and typed data hashes are recorded in `studio/receipt.json`. No external data is needed by any command above.
