# Souris: asphalt wear on Main Street and Hebrew Avenue

Two existing paved sections near the Souris waterfront now have a more varied
dry asphalt finish. Broad wear and warmer, irregular shoulder tone follow the
original road surface. The change affects 20 original triangles: 10 each on
Main Street (NRN row 12840) and Hebrew Avenue (NRN row 12823). The road widths,
grade, pavement edges, markings, buildings, terrain, and flight physics are
unchanged. No sidewalk, curb, or new road geometry is added.

## Where to see it

Open the player with the existing `?departure=souris-waterfront-pass` bookmark.
Use Standard scenery and Chase at a 1080 × 700 CSS-pixel viewport and
device-pixel ratio 1. Let scenery load, then select **Begin flight**. The finish
uses the original road if the local material is not ready or the view is
unsupported; it never delays departure. The
[recessed waterfront windows](souris-waterfront-recessed-windows.md) remain a
separate optional feature.

## Data and verification

- The original paved road geometry comes from the
  [PEI National Road Network](road-surface-types.md), under the
  [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada).
  The [two ranges](../../src/render/souris-west-road/ROAD-WEST-SOURCE.json)
  select existing paved triangles only. The asphalt colour and wear are
  original art; they do not document current road condition or imply
  photo-derived textures. No Google Maps or Street View imagery is used.
- In two same-camera road comparisons the original geometry and alpha
  remained identical, and disabling the wear restored the original frame
  exactly. An ordinary player build without any test controls separately submitted
  the new road material alongside the published recessed windows and
  their companion wall in both sampled Chase views.
- A second flight from the same build returned a synthetic HTTP 404 only
  for the optional window asset. Both sampled Chase views retained the road
  finish and drew the original wall geometry and companion wall instead.
- These fixed-raster software WebGL checks cover the two sections and two
  sampled views. They establish neither hardware frame rate nor coverage
  elsewhere in Souris.
