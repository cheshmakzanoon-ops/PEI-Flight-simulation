# Replace the repeating house grid at scale

The simulator's signed province-wide building atlas contains **85,866 rows
in 295 tiles**. Of these, **41,112** have the approximate dimensions and
footprint shape for a first pass on smaller buildings, after excluding
entries in the existing house, farm and large-roof tone tables. These are
development candidates, not a count of real houses or stock placeholders.
Other special-case artwork still needs to be checked before any replacement.

The [joinery planner](facade-plan.ts) works in physical wall metres and uses
asymmetric bay widths, recessed sash, larger picture windows, simpler
secondary sides and several siding families. It cannot propose a door when
the signed road centreline is off the wall's outward side or beyond its
nearby bounds. It does not infer a real opening or public access.
Three tests cover 12,000 wall sizes, opening separation and varied layouts.

The first [Kensington](q032122.json) and [Souris](q130331.json) tile replays
link the planned treatment to the existing atlas and road bytes. They
produced 236 and 166 building plans respectively, with no more than one
illustrated door per building. These are advisory wall plans. They have not
been meshed, painted, measured on GPU, or added to the map.

## Re-run

From the repository root using the pinned Node/Three.js dependencies:

```sh
cd tools/art/ordinary-houses
node --no-warnings --experimental-transform-types inventory.mjs ../../..
node --no-warnings --experimental-transform-types signed-town-plan.mjs ../../.. q032122
node --no-warnings --experimental-transform-types signed-town-plan.mjs ../../.. q130331
node --no-warnings --experimental-transform-types --test facade-plan.test.mjs
```

Before activating the plan, verify the rendered wall lanes and existing
owners, test actual near and flight-distance views, and keep the old
art for unsupported geometry. Mapped centreline proximity alone is not
evidence of real materials, front doors or local survey accuracy.
