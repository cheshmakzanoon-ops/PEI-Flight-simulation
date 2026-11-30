# Four Kensington façades: local flight preview

This separate local package gives the pilot a brief unobstructed port-side
look at two-stage window recesses, frames and sills across parts of four real
mapped building footprints. Ten selected wall planes receive original
architectural interpretations. Existing roofs, other walls, roads, terrain
and flight physics are unchanged. This is neither as-built imagery nor
island-wide photorealism.

In the local V4 launcher, choose **Begin with four detailed façades · Port
view**. The view follows the normal Kensington Broadway low departure
without changing its physics. The scope is a bounded passage 190–320 m from
departure. A pause retains the view; changing cameras retires the detail
for the rest of that flight. Ordinary **Begin flight** uses the original
scenery, including when the pilot manually cycles into the same side camera.
The plain launcher also accepts `--original-building`. The independent
`--broadway` launcher profile uses the previous Broadway branch, not the
new four-wall branch. These modes do not layer replacements on the same
resident building tile.

## Geometry

The patch authenticates the original mesh, captures a short-lived lease and
constructs a 28,626-index complement, retaining the original six attributes
and original index order aside from 60 excluded vertices. The authored
932-triangle shell is an ordinary native PBR submission; no per-frame GPU
probe, override material, depth change or data upload is added by the
preview after resident geometry is initialized. The draw swaps a scoped
mesh pointer, then restores its original value and stock callback in
`finally`. Offscreen or no-longer-current geometry falls back to the
original complete owner. The authored runtime packet contains only its
source geometry pins and construction inputs.

## Rebuild and launch

1. Apply the documented local V2 patch, followed by
   [the V3 Broadway patch](../../../flight-pilot-v3/replay/v3b-source.patch)
   (relative to the Kensington tools root), then
   `git apply replay/port-player.patch` at the resulting application root.
2. Use the repository's existing TypeScript/Vite/Three.js configuration.
   `tsc --noEmit` and `vite build` must succeed. Carry forward the original
   signed Broadway model at `pilot/broadway-236-corner-flight-lod1.glb` to
   support the V3 option.
3. From the V4 source root, run the archived `assemble-v4.py` against the
   original V1 ZIP, the fresh V4 source root, the previous V3 `assets-v3.zip`,
   the archived V3 launcher template and a new destination folder.
4. Read [the end-user instructions](update/START-HERE.txt). The update
   uses only the original V1 archive at launch, not V2 or V3.

The [stationary pixel comparison](../native-positive/before-after.png)
establishes visible detail at one actual 1× view. It is a separate frozen
measurement, not a replacement for playable-package lifecycle evidence.

## Exact packaged-player verification

The real split ZIP and original V1 archive passed separate sealed launch
suites at **1200 × 760** and **1280 × 720**, each at device pixel ratio 1. Both
Cold Dispatch suites used trusted controls and validated seven advancing
same-frame matches of the native authored vertex buffers and retained
stock element buffer. Leaving via the real V key produced at least 13
advancing original draws; entering the view again kept original geometry.
Regular Begin on the armed URL and the launcher’s original-only switch
also stayed stock throughout physical camera cycling. Neither positive
run depended on a diagnostic API in the app, and the exact candidate
bundle used its signed closure.

[1200 × 760 audited receipt](qa/NATIVE-1200.json) ·
[1280 × 720 audited receipt](qa/NATIVE-1280.json) ·
[Acceptance checklist](qa/V4-PRIVATE-ACCEPTANCE.md)

These runs do not establish general device support, pavement updates,
province-wide art, public deploy status, FPS, or measured current façade
detail. The original V1 ZIP plus the exact private V4 bundle were the
tested local artifacts, not files served by the hosted simulator.
