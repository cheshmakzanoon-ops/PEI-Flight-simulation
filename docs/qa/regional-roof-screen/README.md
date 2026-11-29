# Where to check real roofs next

This screen extends the scenery work to an established route in each
county. It starts with the original Natural Resources Canada building
footprints already in the game and the exact stock Three.js geometry.
These are **candidates**, not new models or a claim that any present
roof has been surveyed or changed.

| County / existing flight | Preliminary clear candidates | First two untouched roof records |
| --- | ---: | --- |
| Prince · O’Leary railway pass | 29 | q20213 / 124 and 180 |
| Queens · Hunter River trail pass | 2 | q03132 / 217 and 24 |
| Kings · Georgetown harbour low pass | 14 | q11220 / 148 and 130 |

The [initial screen](screen.json) uses fixed-time stock flight positions
and an estimated Chase camera, so it is not a screenshot or native
visibility count. The [stock Three.js emitter](actual-old-roof-shapes.json)
confirmed that the shortlist's baseline caps were flat. The independent
[owner and sightline review](peer-owner-and-visibility.json) accounts for
already authored roofs, shared geometry and nearby structures before
adopting the six recorded candidates. It is still an offscreen check,
not terrain, aircraft, vegetation or optical clearance in the browser.

## First real flight checkpoint: O’Leary

![Original game crop and the same crop with diagnostic registered roof pixels highlighted](oleary-first-view.webp)

In an ordinary neutral Chase frame at **18.044 s**, the exact old
O’Leary roof roles covered **534 and 130 pixels**, respectively.
The live batch includes the existing compound roof's 192 earlier
vertices; its target lanes are [8631, 8769) and [12765, 12867).
The stock roofs were flat, and the color-only role controls left
lighting elsewhere, draw costs and alpha exact. Restoring the old
frame reproduced the exact original bytes.

This is [one completed viewport comparison](oleary-first-view.json).
The process wall cap ended that initial run before a second finished
image. The [completed recovered replay](oleary-native-pair.md) preserves the
same two simulation-time windows and source, with an actual second
frame and independent original-shape checks. The first incomplete
run is kept separately and is not substituted for either finished
frame.

The [independent historical roof check](oleary-historical-core-hold.md)
kept both stock roofs. The better candidate did not meet the
predeclared whole-roof accuracy limits.

## Georgetown: an actual visibility veto

The [fixed Georgetown pair](georgetown-stock.md) found no visible stock
roof pixels in the first view and partial coverage only in the second.
Both stay in Standard; no Georgetown survey body was read.

## Hunter River: two original window-of-flight passes

The [two fixed Confederation Trail Chase views](hunter-stock.md) saw both
original roof roles in both frames. Row 217 stays out of its registered
gable family even though it is visible. The [independent historical
row 24 test](hunter-historical-core-hold.md) rejected its proposed gable
on one held strip and the absolute gain requirement. Both original
game roofs stay in place.

## Source custody

The [coordinate possibilities](candidate-tile-locators.json) only guide
source lookup. HEAD metadata for three exact official objects was
[verified without reading a point-cloud body](publisher-headers.json).
Future intake still verifies the exact project, coordinates, immutable
conditional ranges, original classification and separate held-out
measurements before editing a model. The terrain screens do not
change ground contact, aerodynamic behaviour or Standard rendering.

[NRCan CanElevation catalogue](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947) ·
[Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada) ·
[Reproduce the project-side screen](../../../tools/qa/regional-roof-screen/).
