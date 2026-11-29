# Measured grassland contours · Prince County

In Standard, select **Prince County · grassland pass** and wait for
**Measured terrain is ready** before pressing **Begin flight**. The
surveyed contours are used for that flight when the original terrain and
survey both verify. A flight begun sooner stays on the original ground
even if the download finishes later. Select **Use original ground** in
Dispatch, or use `stockPrinceLandscape`, for a comparison. The earlier
explicit `princeLandscapePreview` link still works.

![Two matched Standard and measured Chase views of Prince County grassland](matched.webp)

This is a dated, local shape correction on roughly **6.55 hectares** of
existing mapped grassland. It changes the visible terrain and local
simulator ground contact. It does not replace the satellite colour,
shoreline, vegetation, roads, or neighbouring buildings. The measured
appearance is modest at the route’s normal altitude. It is not a claim
about today’s terrain or a real-world navigation aid.

The documented [NRCan 16 m overview](../adaptive-relief.md) supplies the
heights. In a separate check against the [named 2020 NRCan 1 m bare-earth
tile](https://datacube.services.geo.ca/pgstac/api/collections/hrdem-lidar/items/PEI-Prince_Edward_Island_2020-1m),
the core’s 90th-percentile absolute vertical error was **0.46 m**, versus
**2.22 m** for the original mesh. This comparison used 35,817 native
centre samples, with no height offset fit and no change to the preview
after scoring. The 10,831 rim samples improved from 2.03 m to 1.79 m at
the same percentile. These are results on this exact footprint against
a finer product from the same historical survey, not field accuracy
everywhere or a new acquisition. The same
original 112-cell terrain draw retains every triangle outside the 23
selected cells, including the original unsplit perimeter. Contact fades
back to the old sampler **inside** the approved scope, with no changed
contact outside it. Measured visual and contact values can differ in
that narrow feather.

In the [native comparison](render-receipt.json), 62,417, 53,028 and
23,155 pixels changed by more than two RGB code values at three matched
approach points. No pixels outside the actual touched primitives
changed; alpha remained exact; the whole image restored byte for byte.
The later image was identical to stock even though the tile still
submitted the preview geometry. The preview adds 624 triangles, no
extra draws, and no new photographic texture. All flight steps ran,
with software-rendered submissions reduced only between scored frames.
The logged counts are not a hardware frame-rate claim.

Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).

## Standard admission and fallback

The original source, 23 cells, mesh and contact feather are unchanged.
Standard offers the same field only on this departure, with a supported
renderer and a verified, displayed Dispatch readiness message. The
actual **Begin flight** action checks that readiness again. Early starts,
other departures, the original-ground comparison, and incompatible
scenery profiles do not install the field. A later download cannot
change the ground under an aircraft already in flight.

When active, the field's simulated contact and rendered shape travel
together through each frame. If the renderer loses the original terrain
owner before physics or before the frame is shown, the flight can return
to the original ground only when its measured motion proves that no
different ground contact was possible. A low failure holds the previous
flight state and asks the player to return to Dispatch. It does not
silently change the ground beneath the aircraft. The [height
bounds](all-cell-height-bounds.json) and a [fast descent
counterexample](fast-dive-counterexample.json) document why the fallback
checks all simulation steps rather than just the camera or start altitude.

The [ordinary flights](standard-flights.json) checked the ready start,
late download, original-ground comparison and selection from a
different departure. The [separate test fault
injections](standard-terrain-loss.json) exercised low losses before
physics and before painting, and one high loss that safely continued on
the original ground. The faults were artificial and were exercised in a separate test build.
The fault-injection tool is not part of the player. These are
simulator checks, not operating or navigational advice.


## Matched visual check in ordinary Standard

![Same ordinary flight frame, original ground above and surveyed contours below](standard-contours-matched.webp)

In two unchanged, trusted Chase views, the contours changed **64,956**
and **51,350** pixels by more than two RGB codes. The same field draw
submitted 624 more triangles, with no added draw. The previous and measured
frames both restored exactly, including alpha.

The [original fragment marker check](standard-native-marker.json) flagged
122 and 87 boundary pixels, each just one RGB code. That result is preserved.
An [independent closed projection](standard-native-closed-projection.json)
found no difference outside the unpadded old and measured triangle union.
A separate [four-sample coverage calibration](standard-msaa-coverage-calibration.json)
used those exact triangles and saved camera matrices. All 209 flagged pixels
had real sample coverage from the field triangles while the fragment-position
marker still omitted them. This diagnoses the marker at antialiased edges;
neither original flight view was re-rendered or selected again to obtain it.
The [independent calibration replay](standard-msaa-coverage-independent.json)
records exact isolated sample support, not the per-sample contributions of
the full scene or a guarantee across all renderers.

Returning to Dispatch starts a fresh readiness check for the same route.
The [browser reentry check](standard-reentry.json) flew the measured field
twice from the same original launch point, then selected the original
ground and verified that no terrain source was requested. Unrelated North
Cape comparison options stayed selected throughout.
