# Kensington V3 ZIP flight checks

The local update is a split-acquisition install. It uses the original Kensington
Playtest ZIP, unchanged. The earlier V2 update is not needed. No public release
or default scenery is altered. The top-level archive is 975,154 bytes:

    e8d0b14cd76fc84f4d5b195242df8a999c51cc4caac6e0ecfe14c15d7bda7ba3

The included update launcher pins the original ZIP, the complete runtime asset
map, and each asset. A browser only connects to the loopback server. The handler
returns an empty 416 for an unsatisfiable byte range and can then serve a valid
byte range on the same connection.

The exact final archive was extracted and the real opt-in button clicked at
[1200×760](EXACT-ZIP-NATIVE-1200.json) and
[1280×720](EXACT-ZIP-NATIVE-1280.json), native DPR1, with diagnostics off.
Each flight recorded nine camera poses with the intended retained index,
one house-batch draw per pose and 13 signed corner-building primitives per
pose. This verifies those two viewport starts in a local software WebGL
browser, not arbitrary devices or broader production FPS. The ordinary houses
have detailed selected walls, not new whole-building models. The road remains
stock in this playable update.

At 1200×760 the [extracted launcher lifecycle check](EXACT-ZIP-REENTRY-1200.json)
also flew advancing exact stock geometry after a real camera exit and
through a Scenery reentry, with no further authored submissions. An
independent fresh browser context used the ordinary Begin button and
recorded only native stock geometry over nine advancing poses.
