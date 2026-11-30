# Broadway west sidewalk | modeled terminal contact

A detached geometry alternative to the hard, raised square cuts flagged in
[the actual cast-concrete flight](../cast-mineral/). The earlier matched
finish changes color and lighting at the same 396 vertices. It cannot
change geometric contact.

This model keeps the three independent clipped runs, the source stations at their termini, the
original centerline, and the model's 1.35 m maximum width. It reshapes only
the terminal 1.25–2.35 m: the modeled concrete narrows inside the existing
strip and settles from 8.2 cm to 1.8 cm above the original virtual floor.
The final northern tip is narrower than the side-street approaches. None
of these shapes asserts a real sidewalk dimension, accessibility ramp,
footprint change, verified current construction, or field-surveyed grade.
The road gaps and north open end stay disconnected.

Caps are subdivided on both the modeled station sections and the original
regular N112 floor facets. The skirt uses those exact split cap boundary
points and goes below the old floor. The detached model does not move,
replace or repaint the receiver, adjacent roads, vegetation or buildings.
It uses opaque, outward-facing Three.js vertex-colored material with
no extra asset download. Back skirt faces are culled to avoid overpainting
the cap, while the receiver stays unchanged; this is not the certified cast-concrete shader and no
native appearance, performance or runtime release is implied.

## Local CPU replay

Use the same pinned OSM and original virtual receiver inputs from
[the full continuation replay](../README.md). Save its directory, including
the extracted plan, measured virtual-floor source receipt, and protected
interval JSON. With the repository's pinned dependencies and Node 24:

```sh
node --no-warnings --experimental-transform-types \
  tools/art/broadway-west-walk/continuations/terminal-contact/terminal-contact.test.mjs \
  "$PWD" /path/to/continuation-output
```

The test uses the actual stock CPU terrain, coastal and cover sources.
It checks each emitted vertex against its earlier sealed interval and width,
tests split caps against continuous stock terrain at edge/centroid samples,
replays each attribute byte for determinism, and tests all-or-nothing
fallback and one-time disposal. It uses no browser and doesn't mount the
new object even in its CPU world. The [independent continuous fit](INDEPENDENT-FIT.json)
replayed all six CPU and conservative Float32-world cases, found all mirrored
cap-to-skirt seams intact and at least 0.720 m clearance to the signed old
road triangles. Float32 overlay bounds can extend up to about 2.33 mm outside
the ideal half-width; no exact support equivalence is claimed.

A fresh independently reviewed visual
flight is required before establishing that its geometric ends read better.
