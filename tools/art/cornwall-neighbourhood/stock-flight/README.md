# Cornwall neighbourhood: original flight and roof scope

A new private stock-only low approach uses the ordinary fixed-step
aircraft and existing Scenery camera. This diagnostic never substitutes
a camera position, holds a render for the observer, or alters the
neighbourhood. The original route is not added to the default player.

The 1200 × 760, DPR 1 run used a real Start and three real V controls.
It took two advancing cuts at 222.829 m and 286.125 m of flight, about
76 m above the ground. Both cuts contained the exact original bound
31,812-vertex Cornwall building tile, with GPU P/V/M captured and
matched to the live scene. Neither case had a page or request failure.
The [stock 1× crops](evidence/old-roofs-1x.png) are not a new roof finish.

## What the elevation data support

Three anonymous building roles in q031111 have historical 1 m
LiDAR-supported roof **interiors**. The fitted surfaces and adjoining
wall models share vertices, but their held samples are at least
0.999, 1.490 and 1.326 m inboard. They do not measure eaves or overhangs.
The modeled perimeter would raise some wall tops by 0.77–1.91 m.
Current shapes and original building materials therefore stay unchanged.
An improvement must not mislabel a modeled roof rim as an independent
survey measurement.

[Independent closed aperture](evidence/ACTUAL-APERTURE.json) distinguishes
the much larger /404, measurable /537 and smaller /554 under the actual
recorded camera. Untouched building overlaps exclude material at /537
and /554 from an unqualified replacement. It is geometric scope, not
actual per-sample visibility, HUD coverage or permission to install.

The derived geometry source comes from Natural Resources Canada
[High-Resolution Digital Elevation Model](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995)
and [Automatically Extracted Buildings](https://open.canada.ca/data/en/dataset/7a5cda52-c7df-427f-9ced-26f19a8a64d6),
under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
No photo, physical fixture or current occupancy was inferred.

## Reproduction

Apply the isolated `replay/stock-only.patch` on the documented private
Kensington V3 source basis for this audit. Build with the locked project
tools. The local observer loads original published assets only and requires
pinned source, build, browser and readback identities. The companion CPU
tools document the route registration, accepted sample independence
and modeled seam limits. Replaying them fully requires the exact preceding
geometry and native witness fixtures.
