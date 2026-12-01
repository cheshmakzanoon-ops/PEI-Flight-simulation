# Souris | One road-edge join

A sharp bend in an existing paved road ribbon left a small wedge where
its original straight sections met. The join adds one triangle between
the original endpoints. It doesn't change the route, its mapped road
centreline, terrain, lane markings, width, handling or nearby roads.

Use the ordinary `?departure=souris-waterfront-pass` bookmark with
Standard, Chase, and a 1200 × 760 content viewport at device pixel
ratio 1 on the supported four-sample WebGL 2 renderer. The existing
**Begin flight** does not wait for the join. If its road owner is not
ready when you start, it stays original for that flight. Leaving the
camera or supported viewport returns to the original; returning to
Chase alone does not re-enable it. Choose a departure again to prepare a
fresh start.

- [First native before/after crop](cut-0-actual-1x.png)
- [Second native before/after crop](cut-1-actual-1x.png)
- [Compiled player smoke](player-positive.json)
- [1280 × 720 original fallback smoke](player-1280-stock.json)
- [Four-town development study](../../../tools/art/road-bend-continuity/)

The matched A/B was captured at two advancing positions in the real
normal Souris flight. Exactly 35 and 42 pixels changed, all within the
projected repair; repeated original, repeated new, and restored original
frames matched. The two views independently observed the same active
road shader and all four appended GPU attributes. The ordinary compiled
player independently submitted the one extra triangle at both physical
views, returned to old geometry on changing cameras and after returning
to Chase, and reacquired it after a new Dispatch. The unsupported 1280 × 720
check retained the original 8,424-vertex draw in Dispatch and through
49 observed flight draws. This is a small local
seam fix, not an island-wide pavement update or verified road survey.

The automated local fixture stores the four original
road arrays from the native verification, in this order: Float32 position, normal and RGB,
then normalized Int8 road surface. Their original data source is the
project's compatible [road assets and attribution](../../WORLD.md). The
fixture only exercises exact source/fallback handling; it is not served
by the player and adds no runtime data.
