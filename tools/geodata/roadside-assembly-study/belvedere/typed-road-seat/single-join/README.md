# Belvedere #796: one detached road-join triangle

The earlier isolated untextured neutral benchmark passed its own old/fitted
geometry controls. Its pointed pale notch is separately traced to a missing
road primitive at two adjacent original rendered cap edges, not bad shade or
a ground plane poking through the fitted road. Those prior frames and gates
remain unchanged. This package creates only the proposed geometric connection;
it does not claim a newly rendered result or mount anything in the game.

## Source and exact seat

- Statistics Canada National Road Network, PEI edition NRN_PE_22_1, under the
  Open Government Licence – Canada 2.0. The shipped signed PEIR source is
  `72528a1b…`. Historical ordinal #796 is paved nonbridge record 11.
  `input/nrn-796.bin` is the literal audited 35-byte row at offset 21830.
  Node #2 has packed words (186880,125491). Both old cap midpoints recover
  that same source node within 0.07 mm; the frozen continuous cap-line
  intersection is 0.8271 mm from that decoded point. Placement uses the
  exact intersection of the rendered stock caps rather than shifting a
  branch to the raw centerline point.
- Original q1,5 caps use old rows [12770,12773] and [12774,12775]; accepted
  fitted road faces 4281 and 4283 still own those full cap segments with
  exact packed endpoint lanes. The original eight quads remain signed,
  including previous untouched ends. New geometry is a single top only.
- The convex new triangle stays completely inside signed regular N112
  terrain tile 16-16 face 866, indices [436,549,437]. Its vertex lift over
  that affine surface spans 0.06200044–0.06200062 m (target +0.062 m).
  Those vertex extrema bound every point on that one plane. The two
  nearest-fitted outer P/N/C/S endpoints are copied bit-for-bit. The
  maximum residual to either neighboring fitted affine plane over the
  triangle is 0.670 µm; no claim of perfect coplanarity or raster parity.
- Exact-rational XZ clipping against all 12,420 stock and 12,454 fitted
  old triangles finds zero positive area in the ideal wedge, which has
  1.381635475 m² plan area. After normal round-to-nearest Float32 local
  position storage, area is 1.381619450 m², with a single admitted
  0.000220842308 m² rounding sliver over old face 4257 / fitted face 4281.
  This is not exactly disjoint in the physically stored model; no part
  was shifted across the opposite cap to hide the sliver. Both radial
  distances stay within the old model’s 4.8 m half-width. No native
  occlusion, depth conflict or pixel-level seam claim follows.
- This is an exact reproduction of the stock virtual tarmac lane ABI:
  linear Float32 C borrowed from the exact fitted caps; packed normalized
  Int8 roadSurface [0,64],[127,64],[127,64]; no new shader, paint,
  crossed-slot record, colors, curb, widening, shoulders, or survey
  inference. The source establishes a historical centreline, not current
  painted markings, measurements, asphalt shape, drainage or grade.

`out/WEDGE.json` includes before/after world/local finite vertex triplets,
both original/fitted cap pairs, peer IDs, analytical support and per-lane
hashes. Five tiny files contain 120 bytes of signed-ready detached lanes.
Use `prepareBelvedereWedge` in Three r187 for the standalone triangle,
or its separate `combined()` factory to obtain an exact cloned virtual
one-draw geometry with 37,413 vertices and 37,365 U16 elements. The latter
appends [37410,37411,37412] after *all 37,362* existing EBO words and
retains every old signed fitted P/N/C/S row. Both use the original
tile translation [7500,0,27500]. Existing app draw, material, terrain,
collision, travel, markings and paired-control geometry are not changed.

CPU-only replay (Three r187 and Node type transform, no browser/WebGL):

    ./node_modules/.bin/tsc --noEmit
    node --no-warnings --experimental-transform-types --test tests/*.test.mjs
    node --no-warnings --experimental-transform-types emit.mjs --verify
    sha256sum -c SOURCE.sha256
    sha256sum -c OUTPUT.sha256

`emit.mjs --emit` only writes to a freshly empty `out/` in a copy.
A separate later observed rendering would have to preregister a distinct
support aperture and check old/identity/restore plus same new scope. The
previous narrower benchmark does not authorize this new triangle or
change any previous success/hold.
