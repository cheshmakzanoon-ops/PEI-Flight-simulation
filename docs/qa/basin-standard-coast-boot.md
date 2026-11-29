# Basin Head combined Standard-family boot, explicit preview only

This is a **separate optional Standard-family scenery setting** pairing a mapped
inlet with historically surveyed dry-bank elevations. It does
not change default Standard terrain or the earlier `basinChannel`
preview. The wharf, cannery finish, stock sand controls and Detail
remain separate. Its recorded native scenes and source limits are below.

Use the existing Basin Head low pass at
`?departure=basin-head-low&basinStandardCoast` in the simulator.
The original Standard comparison omits the final token.
`&stockBasinSand` is an optional **independent** paint comparator, not a
fallback for missing terrain. Keep the same original start at 46.37296°,
−62.10574°, heading 338°, 96 virtual metres. Dispatch says whether
historical terrain and local contact are ready. Selecting another
departure, an Atlas jump, or recovering from a source hold reopens the
original graph. No already-started flight can be upgraded by a late download.

## Exact inputs and owners

- Original 4096×2720 province elevation (decoded `661f78b0…`) and Cover
  (packed `46a4f473…`, decoded `e5055290…`). No new source acquisition.
- Existing ODbL mapped inset, 58,495 bytes packed / 985,986 bytes decoded,
  original decoded SHA `5fb177952ea7ef0b0dcd9e50a0f11fdb64f5939a7122f1ea775af7e0cd99f142`.
- Existing NRCan historical 2020 fine bank, 8,205 bytes packed / 85,725
  decoded, original SHA `9af209461de9bbd0919b9d119e34c9ee79cc9ef4a2a9f29924f747b6f3de251d`.
- Both paired requests must be authenticated as either exact packed or
  exact decoded bytes. Their shared preflight has a 2.4 second optional
  I/O deadline, bounded wire/decode buffers, strict response framing and
  an abortable reader. Either refusal, unknown owner, or bad foundation
  keeps the full original graph; a failure assembling the candidate
  World before the first paint reopens the original URL. Neither packet
  independently writes to live state.
- Original foundations and actors: 1,466 finite floor probes, 4 bridge
  parts / 4,968 triangles, and 8 cannery parts / 1,460 triangles. Exact CPU
  actor buffers, origins and indices match the existing legacy-authoring
  factories, not guessed siting or new façade work.
- Near terrain owner is `29-13`, 22,030 vertices / 41,618 triangles
  (25,088 prior triangles for the ordinary N112 owner). Only the original
  camera-based selector determines which LOD is visible. When N56/N8
  is selected, the cached fine mesh is detached and invisible. Tested
  lower LOD P/N/UV/E are identical to original; admitted lower
  geometries can also carry the pre-existing all-zero bank survey
  weight attribute. About 844,518 bytes of exact signed-terrain typed
  arrays stay resident for the optional fine owner, excluding the
  bounded shore, props, renderer and any GPU allocation. No FPS claim.
- Original dry coast value persists for all retained dry queries.
  Independent analytical bounds allow no wet-to-dry promotion and only
  19 of 2,379 original positive sand cells to intersect the newly wet
  subarea (481.908–498.176 m² continuously bounded, not an assertion about
  whole cells or native samples). Retained dry sand inputs and old
  cutoffs stay, while real measured grade can change normal-dependent
  shading. Existing general DuneSand is separate.
- Reusing the existing vegetation path does **not** mean unchanged
  vegetation. Independent CPU ground-cover screening identified 9 of 516
  eligible local original regular roots removed by the wet conversion
  and 36 retained roots re-seated on ground, at −1.841 to +2.552 m.
  A separate check of 1,679 packed hedge stems found no admission change
  or >1 mm admitted-stem height shift. Source photos/colors, original
  tree selection code, guard against new quota spill, and actual shadow
  receivers must all remain in custody in the native comparison.

## Simulation fence and precommitted rendered acceptance

Each fixed solver step samples the simulator's existing scalar center
position, with its original +1.40 m gear height. The supported contact
region is the closure of the two signed source boxes plus a 32 m frame
sweep reserve; a frame's maximum 12 ordinary steps, 160 m/s planar
speed and original breeze fit inside this reserve. Actual N112 must be
resident, attached and selected there, never merely cached. A renderer or
source fault before stepping holds without integration. If the subsequent
World update loses the required owner, discard the speculative pilot
state and simulation clock/accumulator before any further paint. The
last canvas is left untouched; no renderer-state rollback after a
submitted draw is claimed. Do not change contact under an airborne flight
to recover it. Original water and newly classified water use the same
−0.055 m plane; no tide, bathymetry, real navigation or bridge-deck
collision is implied. Historical dry bank contact can legitimately differ
from old N56/original coarse-source contact, and the collar retains the original
visual/physical difference while tapering it.

Before an optional release, freeze 1080×700 DPR1 native 4× MSAA Chase and
the first paint after genuine unassisted travel of 160, 318 and 393 m
from a trusted Begin, each up to +6.5 m; record 490 m +6.5 m forward
window separately. No camera retiming, pose adjustment or route change
to rescue a miss. Old journey and new natural journey must stay exact
before using a matching-camera comparison. Record linked land and sea,
actual trimmed and seated shore, 4 bridge and 8 cannery parts, projected
normal/ground roles, locally affected original crowns and shade, and
neighbour controls. Keep matched old/new off/repeat/restore, opaque
role colors with original coverage, no unassigned spill, and original
retained dry sand on/off in the same candidate pose. Guard wide far N56/
N8 resources, clean foreign/restart navigation, malformed/conflicting
profiles, missing/late/corrupt sources, exact older inlet/wharf, and
controlled pre-solve plus post-World-update local faults before any real
submission. Test true gear contact separately; a pleasant high view
does not certify contact or wet/dry boundaries.

The separately reproducible CPU/source evidence runs:
`node --experimental-strip-types --test test/basin-standard-coast.test.ts`.
It uses the original repository payloads, not a download or copied source,
and tests actual Three geometry, World LOD transitions, one fixed solver
step and the real frame fence, plus the signed boot negatives.
See [the existing channel study](basin-head-channel.md) for the original
OSM ODbL geometry and [the existing bank study](basin-head-sparse-bank.md)
for the historical elevation scope.

## Recorded Standard-family moving proof

The original Begin button and neutral controls produced the first real Chase
frames in the fixed windows, at 1,080×700, DPR 1 and native four samples.
The matching palette and sand-off renders use each same completed scene and
camera; they do not set its flight position.

| Travel | Bridge pixels | Cannery pixels | Newly wet pixels | Strong existing sand contribution |
|---|---:|---:|---:|---:|
| 163.802 m | 0 | 92 | 3,197 | 14,661 |
| 319.186 m | 192 | 968 | 11,776 | 49,206 |
| 394.068 m | 403 | 1,905 | 21,824 | 35,382 |
| 490.529 m | 0 | 0 | 35,959 | 0 |

The mapped inlet, bridge and cannery are all visible at the 318 and
393 m windows. Four bridge parts were submitted at the first view without visible
bridge samples, and four cannery parts were submitted at the last without
visible cannery samples. Strong sand response means an RGB difference above
two codes when only the existing sand gain is turned off at matched depth;
no fully newly wet pixel carried a sand difference. Alpha, the real paint
and the same-scene restore were identical. The different natural views of
the old game are not cross-subtracted as exact matching cameras.

![Actual neutral Basin Head Chase view with measured inlet and original pale beach](../../tools/qa/basin-standard-coast-proof/basin-318-actual-chase.webp)

A deliberately bit-identical ground-buffer replacement **after** World
update stopped the next scene submission at 318.618 m. The prior actual
flight state, time and accumulator returned to the frame before the
speculative solver work. The previous scene paint count did not advance.
This does not rewind private renderer caches, confer bridge deck collision,
or verify a real-world landing.

[Read the scoped raw and independent native replays](../../tools/qa/basin-standard-coast-proof/).

The unmodified compiled player also opened the original complete graph
after 404 on the bank or a corrupt channel archive. The measured coast
and the sand comparison each loaded the same two authenticated packs;
the original clean Standard loaded neither. Switching to a foreign
departure from either Dispatch or the Atlas reopened the original map.
The intact earlier `basinChannel` comparison still used its own legacy
profile, without borrowing the combined sand option.

The original sand shader is not changed. One strong pixel at the second
window is just outside the strict CPU-positive texel projection. At the
same projection and view matrix, a separate native pass reproduced the
paint at that pixel and marked it with the original shader’s native
sampler predicate. No sand-only RGB change escaped that native marker
in the separate check. This is a fragment-sampling boundary, not added
sand on fully wet samples or a widened geographic threshold.

Separately rendered stock and preview context frames align optics and
the diagnostic water/terrain clock, not asynchronous vegetation and
Detail histories. They are useful visual comparisons, not a claim of
bit-identical full-frame scenery outside the measured coast. The map
ownership, fixed-LOD bytes, and same-scene signed scopes were checked
separately. The overlay of the nearest original mapped paved ribbon
against the exact old and new ground found a change under the sampled
road footprint of at most 24 μm, and no reclassification to wet across
2,961.17 m² of original pavement inside the mapped inset box. Original
road-to-ground grade mismatch remains.
