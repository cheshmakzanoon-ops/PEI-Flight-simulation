# Kensington | two ordinary-house ground finishes

The genuine archived V3 flyby still sets the illustrated houses on one
soft, uniform ground surface. The gray/brown corner on /85 lacks
near-wall material grounding; the small /132 front has a broad dark
patch of bare-looking ground beyond its lower sashes. This kit gives
each a different, concise bit of grade-hugging detail:

* **/85, sides 2 and 3:** an irregular warm-gray mineral splash bed
  around the corner. Its close fold is darker because a real virtual
  wall obstructs some of the sky, with a weathered matte shoulder that
  dissipates into the old ground, not a curb or a stripe.
* **/132, side 3:** one compact uneven planted-ground/turf transition,
  subtly greener than the old ground at the outside lip and muted at
  the wall. No generated ornamental shrub/flower, fence, prop or plant
  species; long-view detail fades to the original rather than stipples.

These are original illustrative planting colors and contour designs
on the virtual building/ground, not a survey of a named real yard, paved
threshold, planting bed or current landscape materials. The V3 window
layout itself was authored, and does not include a certified exterior
door. A driveway, doorstep or private walking connection for either
owner is a **HOLD**, not extrapolated from the nearest public route.
The signed Broadway ODbL centerline has no mapped connection to these
lots. The proposed masks still stop at least 5.93 m and 23.25 m from
that line, 9.30 m and 12.86 m from the nearest old asphalt triangles,
and 18.93 m and 14.40 m from other footprint owners. The full original
V3-served stock walks/parking/trail are separately decoded; their
minimum conservative clearances from the respective rectangular mask
envelopes are +400.71/+425.52, +415.46/+448.36 and +369.02/+388.87 m.
None of these distances is proof of real legal/physical access.

## What is actually sealed

* Exact q032122 old whole typed building P, signed local rings and their
  original height reference, and exact V9-era prior 10-12 N112 owner
  P/UV/E (FIT.json). No altered building geometry, roofs, old toes,
  sunlight, grade, collisions, coast classification, road or walk.
* Complete positive support includes **all** bilinear contributions,
  not just sample centers (center ±whole texel in both axes), with a
  certified body reserve >25 mm across the two modeled coordinate
  conventions. Baked material support: 26.9165 m² entirely on face
  12421 and 16.7892 m² entirely on face 12422. All parent cover bilerp
  taps G255; the resampled broad cover color/category is not proof
  of present vegetation. The original floor lies +.801–.868 m above
  /85's wall toe and +.697–.703 m above /132's; leave both unchanged.
* One 256×256 procedural RGBA8 chart (LOT-GROUND.rgba, 256 KiB),
  4,605 bytes gzip here. Channels are aggregate, planting, bounded
  near-wall diffuse recess and artistic variation. The latter is not
  alpha. No photographs, external pixels, mip levels, ground overlay,
  blend pass, additional geometry or draw. Color treatment in the
  single original opaque ground draw. The typed geometry, original
  lights, output alpha, material state and sort order stay unchanged
  if a separate host proves it. This kit doesn't install/submit.
* Cold prepareLotGround() hashes exact old CPU banks, all 16 model
  words, source and recipe; allocates only the detached texture,
  starts gain at zero. It exports the exact **expanded** offline
  comparison source and safe uniform descriptors. For a new test
  host, spliceLotGround() is a structural source splice, **not**
  permission to treat another shader variant or unsigned peer as old.
  Do not submit a second RawShaderMaterial globally or diff a source
  branch without prelinking/authenticating the exact resident original.
  Acquire actual live GPU floor P/UV/E, indexed call, matrix, old
  textures, sampler/uniform/raster state and original typed peers on
  the same frame. sameReceiver cheaply checks identities, version
  and transform after admission, not an unversioned GPU-write proof.
* Vanilla original shader lighting stays after the splice. Contact is
  a limited matte near-wall diffuse recess, not a new exact cast-sun
  shadow. It takes the source wall shell and floor height into account
  and cannot darken or attenuate by more than 18.5% in its contact term.
  Tint luminance before old tone mapping cannot exceed 1.27× the
  corresponding old diffuse luminance on these disjoint footprints.
  No glass, rough specular, dither or hard alpha. Near-sample fade uses
  the original world derivatives. Outside the exact support or at gain
  zero, the original color calculation is unchanged.

## Plausibility at the archived scale, not fresh visibility

The offline projection uses exact V3 1200×760 archived P/V at d236.198,
and separately the two prior V2 matched wall-only cameras. Four-corner CPU
projected material support after complete signed old q032122 and old road
exclusion is **930 / 696 pixels** for the lots at the V3 pose. However /85
is at the bottom of the view. A separate conservative projection using the
historical 1200×760 HUD boxes widened by 4 px leaves **169 / 696**. This does
not account for fresh actual V3 UI, other translucent effects, aircraft or
trees and cannot prove a native strong-pixel floor or appearance. The
original rendered paired PNGs were read for art direction only, not used as
input pixels.

If separately reviewed, freeze a genuine optional V3 first paint and
retain unmodified live stock and all latest co-owners. Compare old, gain
zero, active, repeat and restore in the same paint; require exact outside
physical mask and on all protected opaque peers, both predeclared 90/75
strong fully covered output pixels, and unresized native crop. Do not use UI
overdraw or partial coverage to reach either number. Weak visible /85, a
bright stripe, hard ring, changed silhouette or suggestion of a route to
a nonexistent door is a hard **HOLD**. Do not move walls, open a new route,
enlarge the pad or move a UI/camera to qualify this study. No measured
material, runtime, optical result, player mount or deployment claimed.

## Reproduce

Use a Node 24-compatible TS loader, the installed project Three r187 and
TypeScript, system Python/NumPy/OGR, and the installed CPU shaderc. Point
node_modules here to the verified version used by the existing repo. Then:

    bash verify.sh "$OLD_Q032122_LANES" "$NATIVE_GROUND_AND_ROAD_LANES" \
      "$V3_REAL_RECEIPT" "$V2_REAL_RECEIPT" "$BROADWAY_EXTRACTED_PLAN" "$PROJECT"

Exact input checks and SHA pins are in the scripts. Rebuilding the
RGBA chart from the five source inputs in fit.py requires a new scratch
directory with unchanged PRELOCK and the optional --emit flag. Verification
does not rewrite anything. No browser or renderer is created. The shader
syntax check uses both exact expanded pairs with a shared ES310 offline
adapter and a reserved-word negative. Strict TS and four CPU tests cover
the typed receiver, disjoint mask, luma bounds, geometry/source rejection
and zero escape behavior.

Reference (not distributed here) from existing V3B actual 1× pair:
receipt 584d5711e992…, original PNG ebc67d48ea81…,
combined V3B finish PNG b85f548e7eb7…. Prior V9 owner/terrain
and existing V3 optical camera provenance are separate statements.
