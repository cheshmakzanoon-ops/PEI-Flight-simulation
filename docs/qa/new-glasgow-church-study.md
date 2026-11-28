# New Glasgow Christian Church: 2012 front and flank

The [Three.js study](../../tools/art/new-glasgow-church/README.md)
reconstructs the photographed gable, windowed side and steeple without
borrowing photograph pixels. It is not installed in the simulator.
At a normal flying scale the silhouette carries the identity; the
iron thistle and recessed window trim are best inspected close up.

To explore the model, run the repository’s usual local Vite server and
open `/tools/art/new-glasgow-church/`. The three views are keyboard
operable. The same source passed keyboard selection and visual checks
on 1200 × 760 and 390 × 844 headless Chromium viewports, with no browser
errors or off-site requests. See the
[workbench browser receipt](../../tools/art/new-glasgow-church/evidence/workbench-browser.json).

![Unresized stock crop on the left and detached art crop on the right](../../tools/art/new-glasgow-church/evidence/stock-and-study-1x.png)

The left crop is the original building in an ordinary Chase flight;
the right crop is the separate historical reconstruction on a neutral
stage from a different northwest view at similar on-screen height.
Neither is resized. This is not a matched in-game swap or a measured
height comparison.

## Why the ordinary building is unchanged

A separate private flight approached the **northwest** front rather
than reusing the public River Clyde departure, which comes from the
other side. The original `q03310/90` source interval was identified
independently by its signed horizontal footprint. The runtime check
observed the original stock owner (9 roof and 22 wall triangles),
not the authored church. At +190.306 and +301.119 m of travel the exact
owner produced 2,847 and 12,876 diagnostic pixels. At +854.988 m it was
fully behind the camera. All three captures kept the original vertex
attributes; there were no changed alpha or out-of-scope pixels, and
restoring the stock draw was pixel-exact.
[Stock flight score](../../tools/art/new-glasgow-church/evidence/stock-chase-score.json) ·
[Horizontal binding](../../tools/art/new-glasgow-church/evidence/stock-horizontal-binding.json)

The [2020 provincial aerial mosaic](https://www.arcgis.com/home/item.html?id=2e9d3e4ce0c548a19cba5327607a4754)
also shows a dark band within the wider mapped building, in an area
that the stock plan excludes. The
[reference measurement](../../tools/art/new-glasgow-church/evidence/2020-ortho-reference.json)
is only image tone inside preselected masks, not a roof material,
addition date, height or footing. The 2012 art is limited to the
observed front and side; the site remains on stock geometry until
the current envelope and ground contact can be verified.

## Dated height evidence

The [2020 raster and point-cloud follow-up](../../tools/geodata/new-glasgow-church-source/)
found a compact group of native building-class returns up to **17.88 m
above local ground**. The one-metre raster in the same footprint peaks at
**14.03 m**, so it would cut the tall silhouette short if used alone.
No support was found for lifting the whole roof to that height, and
the larger mapped outline still cannot authorize a replacement.

## The iron thistle, close up

[Inspect the 2012 wrought-iron study](../../tools/art/new-glasgow-church/forged-tower/README.md)
to compare the old block-in with the two-tier scrolls, channelled leaves and
bracted flower. Both use the original illustrative socket and apex, with the
unchanged church around them. The [three-quarter comparison](../../tools/art/new-glasgow-church/forged-tower/proof/paired-quarter.webp)
is a matched native close view; it does not place the new mesh in flight or
turn the 2020 point cluster into a measured ornament.

The [independent forged-iron review](../../tools/art/new-glasgow-church/forged-review/INDEPENDENT-REVIEW.md)
also checks the native unscaled overview. In that 80 × 77 pixel detached
subject, the close-detail model changes only 14 pixels at the apex. It
needs a cheaper silhouette tier before an in-flight replacement.
