# PEI Flight Sim

**Prince Edward Island, Canada, in a browser flight simulator.**  
A province-wide, metre-scale world built in TypeScript and Three.js.

[![Verify flight build](https://github.com/cheshmakzanoon-ops/PEI-Flight-simulation/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/cheshmakzanoon-ops/PEI-Flight-simulation/actions/workflows/verify.yml)

Follow the north shore from Cavendish, fly over Summerside and Charlottetown, or cross Kings County toward East Point. You can start in the air or depart from a runway, switch from chase view to the cockpit, and reposition from the in-flight atlas.

[Download web build](#download-the-web-build) · [Build from source](#run-locally) · [Pilot guide](docs/FLIGHT.md) · [Scenery guide](docs/SCENERY.md) · [World data](docs/WORLD.md) · [Aircraft](docs/AIRCRAFT.md) · [Production gates](docs/PRODUCTION.md) · [QA record](docs/QA.md)

> **In development.** You can fly across all three counties at metre scale. Geography comes from real data, but detail varies: selected sites have surveyed relief and original models; most buildings and close scenery are still approximate. This is not a navigation or training tool.

![Chase view above the fields and shoreline near Cavendish](docs/media/cavendish-low.webp)

*An in-engine low pass over the Cavendish coast.*

## Download the web build

Open the [successful GitHub builds for `main`](https://github.com/cheshmakzanoon-ops/PEI-Flight-simulation/actions/workflows/verify.yml?query=branch%3Amain+is%3Asuccess).
While signed in, select the newest successful run and download **pei-flight-sim-web** from its **Artifacts** section.
For changes newer than that build, [run the current source locally](#run-locally). The ZIP is not a hosted game.

Extract the ZIP and run a static server from the extracted directory. For example:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open `http://127.0.0.1:8080` in a WebGL 2 browser. Do not open `index.html` as a file.

## Run locally

Use **Node.js 22.12 or later** and a WebGL 2 browser with hardware acceleration.

```sh
git clone https://github.com/cheshmakzanoon-ops/PEI-Flight-simulation.git
cd PEI-Flight-simulation
npm ci
npm run dev -- --host 127.0.0.1
```

Open the local address printed by Vite. The simulator loads its geographic assets from the project, without an API key. For a deployable build, run `npm run build` and serve `dist/` over HTTP(S). Opening the HTML file directly from disk is not supported.

## Fly the province

| First flight | What you'll see |
| --- | --- |
| **Cavendish** | Follow PEI’s north shore and switch from Chase to Cockpit with **V**. For the detailed dunes and lake approach, choose **Cavendish Dunelands · coastal pass**. |
| **Charlottetown waterfront · low pass** | Start over the harbour, then use the atlas (**M**) to reposition. For a runway start, use Charlottetown or Summerside and follow the [pilot guide](docs/FLIGHT.md). |
| **Confederation Bridge** | Start over Borden-Carleton and follow the crossing toward New Brunswick. See the [LiDAR-fitted eastern approach](docs/qa/confederation-east-grade.md) and [continuous deck markings](docs/qa/confederation-deck-paint.md). |
| **Victoria-by-the-Sea · seaport light** | Look right after Begin flight for the [museum tower](docs/qa/victoria-seaport.md), its [timber approach](docs/qa/victoria-timber-approach.md) and [east grove](docs/qa/victoria-east-grove.md). |
| **Paul’s Bluff · Wrights Front Range** | Start offshore and look right for the [small timber tower and its ground shadow](docs/qa/wrights-front-bluff.md). This is a separate site from the museum. |
| **Georgetown harbour · low pass** | Follow the shoreline inland over the tree belt. The [Georgetown woodland comparison](docs/qa/georgetown-woodland-air/) shows the same flight with near trees and ground intact. In a supported Chase session, **Preview Georgetown distant woodland** opens the optional terrain-matched airlight pass. Standard stays unchanged. The separate [neighborhood façade preview](docs/qa/georgetown-neighborhood-facades.md) is available in a supported local build. |
| **Wood Islands · harbour pass** | Start above the strait, northwest toward the harbour. Use standard ground or enable [Wood Islands dry terrain](docs/qa/wood-islands-dry-flight.md) in Dispatch. The option changes local ground contact. |
| **Cape Egmont · coastal pass** | Begin offshore and fly east toward the lighthouse on [the original Prince County coast](docs/qa/cape-egmont-coastal-pass.md). This route uses the original atlas scenery. |
| **Tignish · neighbourhood pass** | See a [LiDAR-fitted roof](docs/qa/tignish-neighbour-roof.md) north of the church. |
| **Summerside waterfront · low pass** | The [low-pass street grade](docs/qa/summerside-spinnakers-street.md) grounds a local stretch next to the mapped concrete sidewalk in Standard Chase at 1200 × 760 and 1×. The same departure can show [modeled window reveals on four additional building shells](docs/qa/summerside-four-facades.md) alongside the [original waterfront façade](docs/qa/summerside-waterfront-bays.md). The [First Street matte asphalt](docs/qa/summerside-first-street-asphalt.md) uses the same profile. A [larger waterfront building](docs/qa/summerside-waterfront-masonry.md) has individual recessed bays and warm masonry on the same view. |
| **Charlottetown · northern rooftops** | See the [measured roofline](docs/qa/charlottetown-north-roof.md) above the existing fitted façade. Four nearby buildings also show [distinct residential façades](docs/qa/charlottetown-northern-street-facades.md) when their artwork is ready. The same approach shows [weathered asphalt](docs/qa/charlottetown-northern-road-asphalt.md) between two original crossing panels. The [larger masonry block](docs/qa/charlottetown-northern-masonry-block.md) keeps its original roof and replaces the printed window grid with recessed framed openings. Low passes here and in Summerside also reveal [mapped pedestrian-crossing paint](docs/qa/mapped-crossings.md). |
| **Charlottetown · Dalton Hall roof preview** | On a local build, open the simulator with `?departure=dalton-studio-campus`. Choose Standard and Chase, wait for Ready, then select **Begin flight**. Only the [survey-checked roof and upper joins](docs/qa/dalton-campus-roof-preview.md) change; the [Heritage Quad art study](tools/art/dalton-hall/quad/) is separate. |
| **Montague · former Town Hall** | On a local build, open `?departure=montague-civic-bays` at either validated browser viewport, 1080 × 700 or 1280 × 720, in Standard/Chase. Wait for **Former Town Hall scenery: Ready**, then select **Begin flight**. All three former fire-truck bays are visible on the north approach. Unsupported views or missing scenery use the original Montague River departure. [Flight views and limits](docs/qa/montague-civic-bays-departure.md). |
| **Kensington · Maple Lane pass** | Fly over [three modeled street fronts](docs/qa/kensington-maple-frontage.md), [recessed windows on a stepped building](docs/qa/kensington-folded-frontage.md), [weathered asphalt](docs/qa/kensington-maple-asphalt.md), and [foundation shadows](docs/qa/kensington-maple-ground-light.md) in Standard Chase. Road shape, roofs, and terrain elevations stay the same. |
| **Kensington · eastbound** | See [weathered pavement](docs/qa/kensington-east-course.md) on the original dry road, with [foundation shadows](docs/qa/kensington-east-foundation.md) and [recessed frontages](docs/qa/kensington-east-recessed-fronts.md) on three nearby buildings, plus [more varied wall finishes](docs/qa/kensington-east-block-fronts.md) on six others. Use the eastbound Standard Chase pass at 1200 × 760 and 1×. |
| **Souris · waterfront pass** | Fly inland from the harbour. At 1200 × 760 and 1× in Standard Chase, see the [three-arm asphalt finish](docs/qa/souris-junction-asphalt.md) and [two rebuilt house façades](docs/qa/souris-two-houses.md). |
| **Elmira · passenger station** | Fly past the station’s [LiDAR-fitted hipped roof and dormer](docs/qa/elmira-station-flight.md). The lower façade is still approximate. |
| **Charlottetown · runway 10** | Roll east along the crosswind strip to see its [paired white blocks from the 2020 survey](docs/qa/cyyg10-white-blocks.md). |
| **Eastern Kings · turbine skyline** | Approach the eastern end of the island from the sea. Standard includes [both generations of the Eastern Kings turbines](docs/qa/east-point-phase-ii.md). |
| **Prince County · grassland pass** | Wait for **Measured terrain is ready** for [surveyed field contours and corresponding ground contact](docs/qa/prince-field-contours/). Choose **Use original ground** to compare. |
| **New Glasgow · field-edge pass** | Start 42 metres above the terrain and fly southwest across mapped farm hedges. See the [route guide](docs/qa/new-glasgow-field-edge.md). |
| **New Glasgow · River Clyde pass** | Cross the river with the Mill site on your right. Use the [River Clyde route guide](docs/qa/new-glasgow-river-clyde.md). |
| **Prince County · mapped farmland pass** | Start in the air over an inland field. The [Standard farmland departures](docs/qa/province-fields.md) show close furrows in Prince, Queens and Kings. |
| **Prince or Kings County · inland meadow pass** | Select the route in Standard Dispatch and wait for **Survey-based woodland sizes ready** before beginning. See the matched woodland views in [Prince](docs/qa/prince-dispatch-woodland.md) and [Kings](docs/qa/dispatch-woodland.md). |
| **Queens County · woodland view pass** | Select the low Queens route in Standard Dispatch. The [mapped woodland guide](docs/qa/queens-dispatch-woodland.md) explains how the existing inventory sizes are used when ready. |

Standard combines LiDAR-derived terrain with 245 near-detail imagery
tiles, 19,465 mapped road segments and 85,866 detected building
footprints. Those footprints and heights are not facade surveys.
[Eight inland image windows](docs/qa/expanded-inland-aerial-joins.md)
recover continuous ground sampling using the original imagery.
[Bookmarked departures](docs/qa/forest-departure-preflight.md) warm
available mapped woodland heights before the first flight.

The original high-wing aircraft has a modeled cockpit, animated controls
and propeller, and a fixed-step flight model with stall, ground-roll and
landing behavior. Standard supports keyboard, touch, and browser gamepads.

### Scenery previews

The [scenery guide](docs/SCENERY.md) lists what's already in Standard and
how to enable or compare the individual scenery studies. The opt-in
**Use detailed preview** profile keeps the same province, departures and
flight controls. Select **East Point · lighthouse pass** or **Summerside waterfront · low pass**
in Dispatch to see the optional roof preview for that route.
At **Summerside runway**, the **Hangar 9 apron finish** offers a separate
Chase-view comparison of one wall on the takeoff route.
For a low town flight, open **Optional scenery studies** and select
[**Preview shadows**](docs/qa/local-building-shadows.md). This alternate
profile turns off some usual scenery layers. Select **Turn off** to
return to your original profile.

### Streets and buildings in development

On a build from this source, choose **Georgetown harbour · low pass** and
**Begin flight** to see the differentiated façade finish when the local scenery
is ready. It applies only to selected ordinary building faces, not the roofs,
footprints, St. David’s Church, or the school. The checked Chase view is
1200×760 or 1280×720 at 1×. Starting early, changing views, or resizing keeps
or restores original scenery without interrupting the flight.

The [Georgetown comparison](tools/art/ordinary-envelope-lab-v2/evidence/georgetown/)
shows the finish in two matched flight views. The
[Kensington sidewalk study](tools/art/broadway-west-walk/) is detached from
the playable scenery. The previously packaged private updates are unchanged.

On **Souris · waterfront pass**, Chase at 1080×700 or 1280×720 (DPR 1) can
use the authored [harbour-facing façade](docs/qa/souris-harbour-facade/)
when Dispatch shows that it is ready. At 1280×720, a separate optional finish
adds restrained weathering to the same building’s flat roof if it is ready when
you begin. An early departure does not wait for that finish. No other buildings,
street surfaces, or terrain are changed.

At **1200×760 and 1×** on the same route, a separate [five-building frontage
finish](docs/qa/souris-harbour-buildings.md) gives the original shells individual
siding, frames, and real recessed openings. Their roofs, existing road, and
terrain stay in place. When the companion [roof finish](docs/qa/souris-harbour-roof-finish.md)
is ready, it adds distinct tones and seams to the same original thirteen cap
triangles; the façades do not wait for it. The same pass can add [recessed windows on one side wall](docs/qa/souris-framed-return.md).

On **O’Leary · railway station pass**, Chase at **1200×760** (DPR 1) can
use [authored Main Street asphalt weathering](docs/qa/oleary-main-street/)
on a short part of the existing paved ribbon. The road finish does not widen
the pavement or add markings. If it is not ready, Begin Flight uses the
original road immediately. A separate [asphalt service turnoff](docs/qa/oleary-service-turnoff.md)
follows the mapped alignment beside the parking lot without delaying Begin.
On the same standard route, two models can also
show [authored siding and recessed windows](docs/qa/oleary-two-facades.md)
without moving their footprints or replacing their roofs.

On **Souris · waterfront pass** at **1200 × 760 and 1×**, two additional houses have
[modeled windows and entry recesses](docs/qa/souris-two-houses.md) tied to the
signed original terrain. For a direct approach open
`?departure=souris-waterfront-pass` in Standard Chase. Give Dispatch time to
prepare the scenery before selecting **Begin flight**. If the optional finish
is missing or unfinished, the previous building, roof and ground still render.

The matching Souris waterfront route also supports a
[ground-contact finish](docs/qa/souris-harbour-ground-contact.md) beneath five
existing buildings. It softens their edges against the land without changing
the road or grade.

At **1080×640 and 1×**, the explicit Charlottetown low-harbour bookmark has
a [weathered roof finish](docs/qa/charlottetown-harbour-weathered-cap.md)
on one originally flat cap. Its outline, height, surrounding façades and
streets are unchanged. Other views keep the original material.
The same pass now has a [rebuilt lower façade](docs/qa/charlottetown-harbour-facade.md)
for that building, with larger window bays and the same roof. It is verified at
1080 × 640 and 1280 × 720 in Standard Chase at 1× display scale.

### Essential controls

| Action | Keyboard | Gamepad |
| --- | --- | --- |
| Pitch / roll | Arrows or WASD | Left stick |
| Rudder | Q / E | Right stick left/right |
| Throttle | Hold + / − or ] / [ | Right / left trigger |
| Ground brakes | B | South face button |
| View / atlas / pause | V / M / P | Start pauses |

Press a gamepad button while the simulator has focus to activate it in the browser.

## Development

```sh
npm run check                # Flight tests, TypeScript and production build
node tools/verify-world.mjs  # Asset hashes, formats, extents and counts
```

| Directory | Responsibility |
| --- | --- |
| `src/sim/` | Map scale, terrain queries, flight dynamics and runway data |
| `src/render/` | Three.js world, aircraft, roads and streamed building geometry |
| `src/app/` | Flight deck, controls, atlas, telemetry and sound |
| `public/world/` | Runtime scenery packs and source manifests |
| `tools/geodata/` | Reproducible geographic-data processing |
| `test/` | Flight and terrain regressions |

CI verifies the data, flight regressions, production build, and a Chromium smoke route across all three counties. Next targets are finer coastal terrain, remaining close-range vegetation and façade detail, an externally benchmarked airframe, and real-device flight and graphics benchmarks. See [acceptance gates](docs/PRODUCTION.md) for the criteria used to judge those passes.


## Scenery gallery

The [Therese Mair House studio study](tools/art/therese-mair-corner/studio/) models Georgetown’s historic corner shop and separate dwelling with recessed sash, a projecting bay, and a bracketed cornice. The model and GLB are detached; the original building remains in flight.

The [Souris Town Hall exterior study](tools/art/souris-town-hall-study/) records the original frontage asset and its open verification issues. It is not enabled in the simulator. The [Quintin Court Fish House study](tools/art/north-rustico-fish-house-study/) compares two reference periods in original Three.js models; waterfront placement remains unverified.
The [New Glasgow Christian Church study](docs/qa/new-glasgow-church-study.md) compares an original 2012 frontage model with the existing stock building at native pixel scale.
The [Bowley Pond timber float study](tools/art/bowley-float-study/) shows one original boardwalk section. It is not placed in the simulator because the present water and bank alignment is unverified.
The [MV Confederation exterior study](tools/art/mv-confederation-exterior/)
contains reciprocal native-size ferry views and a separate static visor
model. It is a detached artwork, not an active sailing or a berth model.

| Charlottetown Harbour | Confederation Bridge |
| --- | --- |
| ![Approach over Charlottetown Harbour](docs/media/charlottetown-harbour.webp) | ![Survey aircraft above the Confederation Bridge](docs/media/confederation-bridge.webp) |

| East Point Light Station | West Point Light Station |
| --- | --- |
| ![White octagonal lighthouse and fog house at East Point](docs/media/east-point-review.webp) | ![Striped lighthouse and adjoining inn at West Point](docs/media/west-point-review.webp) |

These are in-engine development captures, not reference photographs. The
[landmark notes](docs/landmarks/lighthouses.md) explain what is measured and
what was interpreted. See the [matched before-and-after evidence](docs/qa/LANDMARK-VISUAL-GATE.md).

## Credits and use

Contains modified Copernicus Sentinel data 2025. Contains information licensed under the Open Government Licence – Canada. [Source, processing and attribution details](docs/WORLD.md). No Google Maps or Street View content is included.

Built for exploration and recreation. Not for navigation, flight instruction, or airport operations.
