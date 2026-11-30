# Current V3 pause: stale presentation-clock hold

A new same-context yard comparison recorded byte-identical original,
gain-zero and restore frames in a real V3 pause after advancing flight.
It later rechecked the just-rendered original before attempting positive.
The new original and original restoration were still pixel-exact. All
181 native ordered peer commands, old ground material and texture
handles, draw state and the camera matched, but the original terrain's
detailClock uniform advanced on the wall clock while the aircraft pause
held. Therefore the exact original comparison refused activation.
**No positive draw occurred.** This is not an optical/art decision.

The original shader uses that scalar in the terrain detail-arrival fade.
The independent analysis found all nine actual affected old tile/neighbor
deadlines already saturated, explaining the same pre-gain raw result.
Do not overwrite or force this consumed test. A separately locked protocol
can observe only a terminal monotone change on that one known scalar,
require exact old pixels and all other physical fields, then render
another original/zero comparison inside the same paint before permitting
the local diagnostic. No live release or implementation change here.
