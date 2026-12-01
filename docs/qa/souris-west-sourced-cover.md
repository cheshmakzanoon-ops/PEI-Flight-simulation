# A lower survey-informed roof profile on Souris’s waterfront approach

The Standard Souris waterfront approach now treats one large source shell as a
low mass instead of a tall checkerboard of windows. The original atlas perimeter,
ground-contact vertices and wall/roof topology stay in place. A broad low-slope
roof and restrained matte finish replace the old visible silhouette and generic
façade. This is not a survey of the roof edge, an identification of its occupant,
or a reconstruction of the shopfront.

## Evidence

- [Natural Resources Canada’s 1 m HRDEM Mosaic][nrcan] supplies a co-registered
  digital surface model (DSM) and digital terrain model (DTM). Contains information
  licensed under the [Open Government Licence – Canada][ogl].
- The raw 42 × 60 pixel window covers AEB building tile `q130331`, feature 182.
  In the `EPSG:3979` survey grid, 546 valid interior samples at least 1.5 m inside
  the source outline put the median surface height at 20.42 m, versus the old
  simulation’s constant cap at 22.35 m.
- A spatially held-out check at least 4 m inside the outline compared 88 samples excluded
  from the fit in spatial blocks. The low-slope surface had 95th-percentile
  absolute error of 0.018 m there, against 2.017 m for the old cap. That number
  describes error against the supplied data, not external survey precision.
  Including samples as close as 1.5 m from the edge raises this error to 0.902 m;
  the model therefore preserves the existing outline and adds no measured eave,
  parapet, overhang, storefront, glazing, or signage claims.
- The old recessed windows on two other buildings and the surfaces of the two
  separately released roads are unchanged.

## Verify in the player

Use the existing `?departure=souris-waterfront-pass` bookmark and begin a
Standard flight in Chase at 1080 × 700 CSS pixels and device-pixel ratio 1.
The checked scope is two natural Chase views with the unchanged 16-window
geometry and original companion wall. A source-cover plan that is missing,
invalid, or not ready at Begin does not hold up departure or replace the
published window material. If the original optional façade package itself is
absent, the player retains the original shell. The separately released asphalt
finish does not depend on either package. Outside this tested view the original
scenery remains the supported fallback. This is not province-wide coverage or
a measured performance claim.

The live native comparison checked the same camera, road, geometry and draw order with the original surface, the new surface, and an exact original restore. The independent projected roof/wall regions showed measurable changes in both views; no RGB changed outside this shell's old and new projected support, and alpha was unchanged.

[Road finish scope](souris-west-road-asphalt.md) · [Recessed window scope](souris-waterfront-recessed-windows.md)

[nrcan]: https://open.canada.ca/data/en/dataset/0fe65119-e96e-4a57-8bfe-9d9245fba06b
[ogl]: https://open.canada.ca/en/open-government-licence-canada
