# Kensington Broadway: reverse-view sidewalk forecast

A separate southbound virtual sightseeing line checks whether the already mapped
western walking path can read as a physical object from a low, genuine Scenery
view. This is a CPU-only route and area forecast, not an addition to the playing
scene, approved flight route, or a claim about present-day width or curb design.

The dated OpenStreetMap centerline is way 1285029105. The existing modeled
162.999 m study has an illustrative 1.35 m width, with no new crossing or
property access. Independent reconstruction fitted 18 cap triangles against
26 signed overlapping pieces of the earlier real renderer's N112 ground.
The cap sits near +0.082 m over that *virtual* ground. The directly drawn
original NRN road ribbon is at least 3.0128 m away in plan. Neither statistic
is a physical survey of the sidewalk or road.

At the preregistered first two ranges, the CPU forecast keeps 735–745 and
2,650–2,675 conservative original-source-only projected cap pixels. The two
ranges share 40 longitudinal bins of 2 m, not 80 m of demonstrated continuous
visible pavement. At the terminal range the unchanged cap and its conservative
envelope are out of all modeled projections; the conclusion covers the open
investigation's cap, not every earlier sidewalk design and its returns.

The supplemental exact boundary is one 20-edge loop with 17 oppositely
wound interior joins. A full-screen-square check counts single geometric
components of 1,042–1,064 pixels and 3,564–3,590 pixels across three numerical
projection paths at the two ranges. It removes unnecessary erosion on internal
triangle diagonals but deliberately does not incorporate actual trees, road,
aircraft, stock decals, or current per-fragment depth. The two algorithms
answer different questions, so neither number is actual visible path area.

## Reproduction

The reusable kernel tests shared seams, concavity, folded and disconnected
cases using synthetic triangles. Repeat the signed projection with NumPy and
SciPy:

    python replay/cap-union-kernel.py
    python replay/cap-native-union-crosscheck.py evidence ORIGINAL_SOURCE_EXPORT

The second argument is the previously retained signed native source packet,
containing **BROADWAY-EXACT-SOURCE.json**, **subject-cap.f64** and the pinned
**depth-broadway-actual-old.py** projection kernels. The script checks their
published identities before interpreting them.

The first strict new stock-only native capture stopped before genuine Begin on
two failed optional requests. It produced no camera input or frames and is
not native approval. Future native comparison must validate current terrain,
road, tree and flight roles separately. No runtime, terrain, road or render
change is included here.

Underlying separate source data © OpenStreetMap contributors, ODbL; old
terrain and National Road Network geometry under the Open Government Licence,
Canada. See the existing parent sidewalk study for precise source distinctions.
