# Borden-Carleton shoreline continuity

Standard scenery now has a local visual repair for the small sky-coloured gap seen from some low passes near Borden-Carleton. It applies to one signed atlas cell, about 47 m across. It does not change the coastline data, terrain elevations, water level, collisions, departure list, or flight model.

The repair follows the computed bilinear contour of the existing cover grid and seats a narrow mesh against the current rendered terrain and water. It only colours samples that still have the default clear depth after the regular opaque scene. At a few edge pixels, a bounded one-pixel pass checks the independently signed terrain, shoreline, and sea intersections. The original shoreline and scenery always render normally.

The repair is conditional. It uses the default-framebuffer WebGL 2 path with four multisample samples and the recognized Three.js r187 draw state. Unknown material or foreground coverage, an unsupported context, missing current source data, and uncertainty while the vegetation roster uploads all leave the regular scenery in place. The renderer does not wait on an unfinished GPU fence. Add `stockBordenCoast` to a normal Standard URL to compare with the original; it does not turn off other Standard features.

## Verified views

| Frozen view | Old connected gap | Residual | Result |
| --- | ---: | ---: | --- |
| Southwest | 6,523 pixels | 17 pixels (0.26%) | Pass |
| Harbour | 593 pixels | 20 pixels (3.37%) | Pass |

The same build changed 1,875 pixels on the southwest flight sample and 949
and 889 on two harbour samples, all inside the original sky mask. Both
moving routes preserved all alpha and reproduced their stock images exactly
when the translucent overlap was inserted. These are Chromium/SwiftShader
results for the bounded repair, not a device-performance claim or a
province-wide shoreline result.

## Replay

With the repository installed and Python Playwright, Pillow, NumPy, and SciPy available, run the source-preserving native replay with a Chromium executable:

```sh
python tools/qa/borden-fixed-coast.py --checkout . --out /tmp/pei-borden-check --chromium /path/to/chromium
```

The two frozen 980 × 630 views are checked against a 5% residual-sky threshold across the old gap, exact original colour and alpha outside the sky mask, and a separate opaque overlap that must return the entire image and draw count to stock. Repeat with disjoint output directories and `--stock` or `--no-msaa` to check the independent fallback cases. The numeric [centre-ray regression](borden-centre-rays.md) checks the signed geometry separately.

The motion check uses two temporary local departures and ordinary Chase flight. It samples four travel distances on each heading and verifies exact stock fallback for a real translucent overlap at a positive view, stable publication outside the repair, and an unchanged original scene when the patch is out of view:

```sh
python tools/qa/borden-flight-coast.py --checkout . --out /tmp/pei-borden-flight --chromium /path/to/chromium
```

These replay seeds exist only in the disposable test copy; they are not player departures or real-world flight guidance.

## A later pass with Standard aerial tile seams

![Matched ordinary Harbour Chase crops showing the gap and the verified correction](borden-orthophoto-continuity.webp)

The current Standard render sometimes submits additional terrain variants
for the transitions between aerial tiles. Two exact variants in this view
are now recognized by the existing opaque-depth guard. They change the
ground colour only: the vertex body, depth path, linked program profile,
current geometry, and unknown-owner refusals are unchanged.

At **111.47 m** through the same virtual Harbour flight, the repair changed
877 pixels in the original sky mask; 875 no longer show sky. It changed no exterior
RGB, output alpha, or existing scene geometry. Temporarily refusing only
those two exact source bodies brought back the byte-identical stock frame.
A real translucent object crossing the protected view still vetoed the
repair and preserved the complete original frame.

The earlier 12 m and 45 m checks on this current build still returned stock
under separate resident-geometry guards. This later test does not replace
the legacy early-positive test or change those guards.

The [counterfactual witness](../../tools/qa/borden-orthophoto/) records the
ordinary camera, exact shader hashes and raw-frame comparisons.

### Ordinary rendering without a comparison readback

The propeller participates in the late-colour geometry check. Its two
immutable buffers now enqueue their existing fences from the real upload
callback rather than when the first nearby repair tries to draw. The
renderer still uses a zero-time poll, then checks the original buffer
identity, version, and actual uploaded bytes. No forced wait, flush,
unverified buffer, or new material is used.

In the reference native Chase run, the two buffers authenticated once at
79.05 m. Twelve ordinary frames then submitted the certified fill between
79.05 and 127.40 m. By 139.34 m the render was back to the original
unmodified scene. These are natural renderer submissions, not extra
same-frame renders or readbacks. Earlier frames can still keep the
original shoreline while their separate woodland buffers are pending.

The [passive witness](../../tools/qa/borden-orthophoto/) records the normal
frame counts and exact upload checks.
