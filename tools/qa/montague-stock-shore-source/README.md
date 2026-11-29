# Stock Montague riverbank seam study

This is an **unmounted source study**. It changes no scenery, collision,
roads, building appearance or default departure.

The large dry shelf below the bridge is an old geographic mismatch.
The existing optional foundation wets 857 independent archived class-9
water samples there, but it also lowers old contact by 1.335–5.100 virtual
metres. Do not paint the shelf blue or silently install a partial terrain
override. The existing measured bridge preview and its separate road/ground
authority remain exactly as before.

A different, much narrower issue is the set of pale gaps along the coarse
old curtain. This study fits a prospective extra clear-depth-only strip
on only the five prior signed shoreline cells against the **old stock**
terrain. It uses six analytic zero branches, 101 axis-bounded arc pieces
and 204 candidate triangles, with no new material texture or survey data.
The horizontal chord error bound is 4.472 cm and the added vertical fit
bound is 3.786 mm. The old disabled renderer has not been altered.

The old RGB at 292 and 701 geometrically covered centers in the two
candidate frames is only a correlation. Equal clear-depth also does not
identify the source of a pixel. Do not propose a runtime mount until a
fresh original-source optical test attributes the exact narrow support
to real sky, independently of the background clear, and keeps existing
land, water, curtain, bridge, vegetation and aircraft pixels intact.

Start with the [source review](review/README.md), the
[prelocked test requirements](review/PRELOCK.md) and
[the detached geometry and shader source](review/stock-clear-curtain.ts).
This archive includes no third-party photographs.

## Replay without touching the player

Use a temporary checkout of `fec1a4171bde2395f707ed2aee44d6d3e868a9bc`,
install its locked dependencies, and copy this archive's `review` directory
to the root of that scratch checkout. Then run, from that root:

```sh
sha256sum --strict -c review/SOURCE.sha256
node --experimental-strip-types --test test/strict-shore-arc.test.ts review/stock-clear-curtain.test.mjs
node --experimental-strip-types review/source-screen.mjs
node --experimental-strip-types review/seat-replay.mjs
```

The native color correlation is optional and requires the two exact legacy
old RGBA panels identified by the sealed replay. They are not redistributed
here. The geometry, contact screen and eight CPU tests do not require those
panels. All public file sources are attributed in the source review and
[existing bridge use notes](../../../docs/montague-bridge-preview.md).

The author source seal was `6ade062838e6f61a455bf1e248411f8b8cb95a31d81f1beeb34d1486d9a2c3c9`.
Only trailing spaces in the copied review README were normalized;
the archive manifest reflects that presentation-only edit.
