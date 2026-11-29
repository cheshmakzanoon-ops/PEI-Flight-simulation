# Montague measured river cohort: source and readiness hold

**No shipped change, no browser trial.** This records why a larger Montague
riverbed correction cannot be treated as a texture-only or road-only change.
The existing, explicit [measured Montague option](../../../docs/montague-bridge-preview.md)
and both existing Hall views remain unchanged.

The exact signed coarse and measured terrains admit the same neutral stock
north start. The [CPU flight replay](virtual-path.json) produces identical
aircraft state at all 1,350 fixed solver ticks in the first 15 seconds.
The original and optional terrain center clearance both stay over 40.73
virtual metres; their sampled ±15 m ground-patch envelopes remain above
39.99 m. Contact heights on that path are not identical, and those are
simulator source values, not actual flight or collision safety guidance.

The larger measured shelf correction naturally changes the geometry of
two adjacent signed buildings when their original emitter samples the new
ground. The [paired building audit](montague-measured-peer-audit.json)
finds:

- 567 Main retains all **1,935** vertices, but 1,836 tuples change after
  ground seating. The roof and upper parapet source lanes remain exact.
- 571 Main goes from **3,657 to 3,111** vertices. The roof lanes stay
  exact, but the existing terrain-dependent siding, trim, glazing and
  return sections change.

The [whole original tile replay](montague-measured-q103301-audit.json)
reproduces the six stock geometry attributes, then changes from 41,529
to 40,983 vertices. The same six lower Hall panes retain their exact
original XZ and ordinal pairs, but their Y coordinates move. Neither
the stock visibility nor prior pixel attribution transfers.

That violates an invariant-building comparison. No candidate proof was
retimed, no actor heights were frozen over measured ground, and no native
launch was made. Any future whole-cohort study must set new prospective
tests for these two naturally changed owners and feature visibility, not
quietly relax the old stock owner contract.

The [actual road factory rehearsal](atomic-rehearsal.json) uses the exact
signed 19,465-road source, old owner tile `8,7` and eight bridge meshes. It
also injects a local test exception after valid preview terrain is known:
the road factory leaves no bridge behind while the input cover is already
measured. In a separate **detached CPU rehearsal**, the whole constructed
optional scene is accepted only when the road and bridge are complete;
a fault returns the stock terrain and stock road scene together.
That is an integration requirement, not a newly installed implementation
or native WebGL readiness proof.

## Replay

Use the exact approved current player source at
`fec1a4171bde2395f707ed2aee44d6d3e868a9bc` with locked dependencies.
Make a scratch copy of these scripts alongside a `node_modules` symlink
to that checkout; the first two scripts load `three` from there.
Run:

```sh
node --experimental-strip-types atomic-rehearsal.mjs /path/to/repo /tmp/road-replay.json
node --experimental-strip-types virtual-path.mts /path/to/repo COURSE.json /tmp/flight-replay.json
node --experimental-strip-types montague-measured-peer-audit.mjs /path/to/repo /path/to/shore-review-scratch > /tmp/peer-replay.json
node --experimental-strip-types montague-measured-q103301-audit.mjs /path/to/repo stock-node-role-profile.json > /tmp/tile-replay.json
```

The third argument on the paired building script is the scratch root with
the `review` directory prepared as documented in the
[stock riverbank seam study](../montague-stock-shore-source/). It shares the
signed physical inputs, not that study's proposed optical scope.

The whole tile tool uses the included original Node stock geometry profile;
it can also be rebuilt independently with:

```sh
node --experimental-strip-types emit-stock-node-role-profile.mjs /path/to/repo /tmp/original-stock-role.json node
```
