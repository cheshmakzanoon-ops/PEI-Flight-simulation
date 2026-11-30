# Kensington three-building local flight preview

The optional Broadway low pass seats one authored corner building and three
ordinary wall faces across two nearby house envelopes. The two houses keep
their stock roofs, all other walls, footprints and terrain. This is original,
illustrative art, not measured façade dimensions on the real properties.
The road, flight dynamics and island-wide default scenery are unchanged.

## Single stock owner

Both assets are admitted for the exact same original nonindexed tile, after
the six native building attributes and transform match. Replacing the two
old ranges separately would make one replacement restore geometry the other
is still using. Instead, keep 28,584 original vertex IDs in one U16 index in
original triangle order. Only the three ranges below are excluded:

- 5901–5912: two /85 walls;
- 8718–8723: one /132 wall;
- 15333–15416: the /236 corner envelope.

The immutable residual keeps original material and six independent vertex
buffers. The two authored roots keep independent local frames. Admission
checks that the manually transformed house root and its child reach their
signed world coordinates before either one is eligible for visibility
testing. An unmarked Three.js matrix is not sufficient on the first detached
update. On submission, the actual expected hero and house culls are counted
separately. Stock pointer, render callbacks and scene memberships are
restored in the draw's finally block.

The detailed button is opt-in on the signed local route; the ordinary button
stays stock. Physically leaving Scenery immediately retires the optional
preview, and switching cameras back does not re-enable it. The application
does not fetch or stage it when the ordinary public route is entered without
the preview URL. This is evidence and a local alternative, not a public app
update or an island-scale production performance claim.

## Replay

Apply the archived flight-pilot-v2/replay/pilot.patch to its documented
baseline first, then apply replay/v3b-source.patch. From the resulting
application root run the included index-unit.mjs with node
--experimental-strip-types --test. Set KENSINGTON_STOCK_FIXTURE to the
directory containing the six exact old.* lanes to include the first-frame
transform and GPU-position fixture test. The recorded build used the
repository's existing TypeScript, Vite, and Three.js versions.

Package the small update from the original Kensington Playtest ZIP and the
fully observed served-asset receipt. Read the matching START-HERE.txt before
launching. No Google Maps imagery was used or embedded.

## In-flight evidence

At 236.198 m on the actual pass, one authorized Scenery frame drew the
signed retainer, all 13 corner-building primitive buffers, and the one
ordinary-wall batch. The original and restored native pixels and trace
match exactly. The three buildings changed 29,576 RGB pixels and none
outside the independently projected original-plus-candidate geometry.
There were 14 additional draw calls and 5,496 net extra triangles at
this cut, including the entire earlier hero model; ordinary walls alone
add one draw and 288 net triangles over the earlier hero-only preview.
These are primitive counters under the test browser, not a hardware FPS
measurement. Real camera input retired the preview and entering Scenery
again did not reinstate it.

Inspect the unscaled [corner](evidence/PLAYER-V3B-hero-1X.png),
[first house](evidence/PLAYER-V3B-lot85-1X.png), and
[second house](evidence/PLAYER-V3B-lot132-1X.png) comparisons, plus the
[matching independent scope check](evidence/PLAYER-V3B-COMBINED-INDEPENDENT.json).
The initial extracted launcher also showed all three participating actors
over 9 advancing draws at 1280×720. That receipt records its own update
archive SHA and must not be used for differently packaged releases.
