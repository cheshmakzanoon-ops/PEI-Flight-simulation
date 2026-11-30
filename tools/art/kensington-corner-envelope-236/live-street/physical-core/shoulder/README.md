# Kensington core: physical roadbed shoulder, not another tint pass

Existing true unscaled V9 evidence shows an ordinary flat narrow ribbon
with a hard jump to the ground. Cooling the pavement did not seat it, and
the narrow colored edge was weak. This new detached fit adds a continuous
shallow physical supporting side layer where Q750 actually lowered the old
virtual road. The canopy, terrain provenance and camera are not inferred
from a screenshot. V9 remains a material/art HOLD, not transferred approval.

## Exact scope and geometry

* Scoped established route kensington-broadway-low, native road -7,1 and
  native regular ground 10-12. The V9 original stock native P/N/C/S road
  and P/UV/E receiver fingerprints match the exact Q750 archive.
* Use only the fully lowered central z=[-15,+15] in the signed Q750 detached
  coordinates. There, the actual pavement is only 37 mm above the regular
  N112 floor. Two irregular, tapered aprons are widths 0.27–0.912 m.
  Their 42.9740 m² belongs only to existing ground faces 12196/12197.
  Preserve all six literal oppositely wound Q750 inner seam edges. The
  outer toes use **the very same old triangle plane and interpolated UV**.
* Remove the exact overlapping area from these two receiving faces and
  partition it in one common mesh. It is not an overlapping flat decal,
  polygon-offset guess or texture-only change. The optional matte finish
  is subordinate to original ground UV, tone and light. Course caps
  terminate with bounded 37 mm substrate returns, not an invented curb
  or a claim that the unchanged lifted tails have physical grade contact.
  Four whole old receiver perimeter edges retain exact vertices without
  T junctions. The two old protected neighboring floor faces outside the
  cut, and all other old floor primitives, are untouched.
* Full Q750 pavement changes across 4 original quads (638–645). The two
  aprons sit alongside only 2 quads (640–643) and 17 actual existing Q750
  core pavement triangles, not three original quads. Max Q750 lower
  displacement .466495 m. Small tails at z[-44,-39] and [35,47] retain
  the original pavement planes; outside them is out of scope. A narrow
  shoulder prolonged to these still-elevated ends would imply steep
  artificial sidewalls, and this design deliberately does not do so.
* Q750 authored XYZ/RGB alone is not commercial texture/shader ABI.
  Existing stock pavement color is inherited, but the exact original
  interpolated normalized edge attribute becomes arbitrary fractional
  at new vertices. An alternate pavement must use properly derived
  Float32 SNORM-equivalent interpolants (Class 64 stays 64/127) or a
  separately validated analytic equivalent; no full-tile recode.
  V9's literal old gl_VertexID art selection does not survive recut
  topology. Using ordinary inherited stock road texture on the pavement
  is different from giving the shoulder asphalt color/opacity.
* No change to terrain/flight/collision logic or ownership. This tests
  virtual render contact only; no actual drainage, grade, surveyed
  shoulder, curb, road markings, junction construction or imagery claim.

## Host accessor/device handoff

prepareShoulderReceiver(immutable originalGeometry, exact Matrix4, exact
FIT UTF-8) authenticates the original 12769 Float32 P/UV + 75264 Uint16 E
and exact model, and produces independent neutral and seated new geometry
in the ORIGINAL ground model basis (-33511.66958390932,0,6568.609494547921).
Original E is available through an isolated oldIndexCopy(); 75258 untouched
index words preserve original order. Only the two replacements follow
that prefix. E totals old/neutral/seated are 75264/75552/75624. No extra
ground draw if a later genuine stock sorted alternate enrolls exactly
these buffers. The four whole exterior vertices copy original P/UV words
literally. Ground caps alter only inside the disclosed scope. Strict
receiver program/raster contract exported: opaque GL LEQUAL, depth read/
write, CCW front/GL BACK cull, no offset, coverage, scissor or new textures.
No geometry or material is assigned to a renderer by the accessor.

Detached shared coordinates are world=R*detached+O (row-major R), exactly
listed in FIT, then translate into the original native floor anchor above.
The author and root's new road comprise two different native anchors:
the eight actual shared stations match in CPU world geometry to 0.065 mm
but can differ by 3.937 mm after separate Float32 model translations
(~.035 px in one sequential replay). Do not claim 1 mm hardware equality.
A narrower future upper-rail-only world-word snap is mathematically
possible in this receipt, but was NOT applied or authorized. Different
P*MV vs P*V*M order still requires an actual joined native pixel/clip proof.
Retain source receiver plane/UV and unchanged outer toes if pursuing it.

Independent per-face coefficient receipt derives from actual generated
F32 position arrays in the exact old model basis, original through
neutral and seated: neutral old plane height error <1.773 µm; seated
lift <=37.002 mm incl caps, maximum modeled derivative change ~.197
m/m at bounded transitions (not a road/vehicle safety figure).
Section and derivative values are receipts, not private scene eligibility.

## Current peer/visual boundaries and replay

Signed cover UV contributors over the complete collar plus one texel
are dry G255, not mapped grass or real present conditions. Exact historical
8 road bodies and 5 AEB plan cohorts have no competing footprint within
the conservatively checked local apron neighborhood. The actual V9 served
original sidewalk and parking packs decoded by production helpers are
far outside its source plan box. Current synchronized peer positions,
foliage/aircraft and actual optical draws must still be authenticated
rather than assumed from static geometry.

Existing true V9 camera, unchanged frame, predicts 1.62–6.24 pixels of
lateral shoulder width and 0.19–0.22 px for 37 mm lips, pre-occlusion.
No new image or optics. If independently eligible, use frozen one-frame
unscaled review only after true raw stock/restore and recut-neutral parity,
native road and ground enrollment, prior texture owners unchanged, no
light/draw changes elsewhere, no bright strip, seam crack, abrupt lip/
square end, collision/road ownership or A2C changes. The road-only seated
arm and then the physically joined shoulders should be isolated. Never
reinterpret this as default, hardware approval, surveyed geography or
release authority.

    export EXACT_STREET_LANES=/path/to/exact/old/lanes
    /usr/bin/python3 fit.py /path/to/q750/road-continuation "$EXACT_STREET_LANES" /path/to/v9/receipt.json /path/to/old/CAST
    node_modules/.bin/tsc -p tsconfig.json
    node --experimental-strip-types --test shoulder.test.mjs
    node --experimental-strip-types coefficient-receipt.mjs
    python3 check-glsl.py

Other deterministic assets: measure.py (road interpolation and camera
scale), peer-source.mjs (exact source packs), joint-cpu.py (actual newly
proposed road vs shoulder on independent model anchors). Four CPU tests and
four stock/derived offline shaderc ES310 compatibility stages; no native,
app edit, Git or browser. The independent reviewer must see the exact seal
and any eventual host/road material/anchor changes separately.
