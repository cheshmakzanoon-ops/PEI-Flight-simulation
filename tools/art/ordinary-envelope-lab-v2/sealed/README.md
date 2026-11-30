# Ordinary wall shader lab · V2

Detached art laboratory only. There is no in-game integration, existing shader behavior change, launch authorization, survey of windows/use/floors, photo transfer, performance claim or sealed beauty result. V1 stays immutable: source d20e80d10acd8583bd525dec073792b52d124e6828eb6a659b585f28b5e2cdf8, build e868a231d460c37ab47c305efa615f48df6c4875d255c56a95e0b80745cc7f0c. The four V1 matched plates showed a washed-out smaller repetition. V2 is a new mass-led, contrast-led proposition, not a changed camera or an edit to those pixels.

## What actually changes

- The complete original Three r187 `Buildings.generate` emits all 138 vertices, normals, metre UV, face tint/roof/style. All six geometry lanes are byte-identical to V1; neither existing shader is retyped or copied. Fixed 1080×700 DPR1, FOV53°, .08–350000m, ACES/1 and sRGB. The same near, middle (~0.41m/px), oblique (~0.34m/px), wide (~0.76m/px), context, subject footprints, shade, and original uncropped image are retained. See `LAB-CPU.json` for exact V/P, crops, shader/lane SHAs.
- One flat Float32 vec4 carries literal old width (m), old eave elevation (m), inferred geometric family and optional synthetic front bit, shell/panel phase word. 84 vertices on 14 complete planar sides are marked; 54 remain exactly four zero words (roofs, angled stock gable infill UV, and very short returns). Any authored/nonzero original style, suspect attributes, missing envelope, bad span, ambiguous profile or incompatible shader falls back or refuses. Building shape is not a claim of use. The synthetic road-facing direction only grants a fictional focal entrance on the fixture. Without an explicit reference direction, no fronts are suggested.
- Compact pitched: unhurried matte painted siding, weighted wall between two sash groups, asymmetric upper rhythm, cooler reveals, weathered foot and one lower panel cue on its test frontage. Low elongated mass: lower entries/casements and a separate upper rhythm, string course, physically shaded foot and nonuniform phase on the three old faces. Tall flat mass: lower belt and plinth, grouped recessed paired glazing/solid piers above, parapet and cornice instead of one grid. Pigments are muted and derived partly from the original tint, not a wash. All depth cues are chiefly in-plane color; no new aperture, material sampler, page asset, cast shadow, shader displacement or geometry draw. Fixed attenuation at d≥812 or very grazing footprints. Tiny lap lines fade where pixel footprints no longer resolve them; primary tone belts and dark/light edges are often several pixels at the middle lens.
- Added derivative expressions are evaluated unconditionally before the existing branch; a true zero-gain or no-carrier arm bypasses every new color operation. All original geometry, lighting, haze, depth, alpha, tonemapping and colorspace code remain. The one extra lane is 2,208 bytes for this lab. It must not be treated as free at province scale.

## Reproduce without a browser

`stock` is a local exact checkout `src` symlink (base 48ea742478b71a774347a924353ae5bdef6d7fe3; current later docs-only checkout gives byte-identical src). `node_modules` uses its installed pin. `bash check.sh` validates SHA manifests, direct production geometry tests, Python control canaries, strict TypeScript and bundle digest. `bash rebuild.sh` rolls into separate scratch and requires identical compiled bytes. Both are offline. Some inactive game dependency chunks can occur in the bundle; the local entry calls no game art loader or transport.

## For an authorized lab operator only

Serve just `dist` on loopback, e.g. `python -m http.server --bind 127.0.0.1 8154 --directory dist`. Wait on `window.ordinaryWallLab.ready`; check `.error` if false. For each view (start `middle`, `oblique`, then `near`, `wide`), use the named arms in order: `original`, `zero` (exact shader with native gain=0), `inactive` (gain=1 and all-zero lane), `active`, `repeat`, `restore` (true original). No RAF/time/tween. Evaluate report and raw canvas PNG synchronously together:

```js
({view, arm}) => {
 const report = window.ordinaryWallLab.set(view, arm);
 return {report, png: document.querySelector('#world').toDataURL('image/png')};
}
```

WebGL2 program-link, exact native gain and actual selected flat Float32 lane layout are checked while the building’s VAO is live, separate from the six original lanes. Canvas/raster details are recorded; four native samples match the prior lens. Save `{view}-{arm}.png` plus unedited `reports.json` shaped `{view: {arm: report}}`. `PYTHONDONTWRITEBYTECODE=1 python verify.py PATH --view middle` verifies matched matrices/draws, exact original/zero/inactive/restore, active/repeat and alpha, and no visible changed pixel outside the union of conservatively projected physical eligible wall faces. It writes `{view}-pair-1x.png`, old vs V2 at unchanged scale. This is a conservative lab screen, not native primitive ownership, alpha from separate gl.readPixels or movement/stability proof.

Judge the material honestly at native 1×: quiet house wall with legible casing, no fake scattered uniform office pattern; lower mass/cap distinction on tall block; adjacent elongated segments not synchronized; no unrelated roof/ground change, graphic paint stripes, oversaturated frames, gleam or loss of readable wall mass. If real imagery still reads like generic placeholder boxes, call it a look HOLD. A passing identity/crop check isn't a visual approval.
