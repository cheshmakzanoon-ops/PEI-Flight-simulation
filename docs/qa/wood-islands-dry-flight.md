# Wood Islands | dry terrain flight option

The regular simulator is unchanged. In Standard Dispatch, choose
**Wood Islands · harbour pass**, then select **Preview** on the
**Wood Islands dry terrain** card. This reloads the same departure.
You can return to stock with **Use original**.

To open the option directly in a WebGL2 browser, add:

    ?departure=wood-islands-harbour&woodIslandsDryGrade=1

In Dispatch, wait for **Wood Islands dry terrain** to show **Ready**,
then press **Begin flight**. A departure entered before it is ready
stays on the regular terrain until a new checked departure.
The option is for Standard only, and does not combine with the separate
Wood Islands shore-gap option. It needs 4× multisampling and a horizontal
drawing buffer at least 900 × 550, at most 1920 × 1200, with aspect
ratio 1.48–1.85. A browser's drawing buffer may differ from its CSS
window size. Unsupported rendering, corrupt data or a different scene
stay with the standard flight scenery.

## What changes

The [dry terrain comparison](../../tools/art/wood-islands-joined-bank/dry-grade/)
documents 16 original terrain cells, all dry in the existing atlas.
They use the 2020 Natural Resources Canada height model, with a smooth
rim and protected road and building margins. The new version submits
30,454 triangles for that original terrain draw, against 25,088 stock.
It does not add a new draw, change the sea classification or height,
or replace the coast faces. No imagery was downloaded for this option.

Near the ground, the aircraft uses the same submitted terrain triangles,
with a separate 7 m transition to the existing contacts at the rim.
Road and building datasets, the base terrain, the coast classifier
and the material have to match the known sources. Default flights do
not request the optional module or its 37.5 kB data.

## Leaving the checked scene

The option keeps geometry and ground contact together. If the checked
scene changes near Wood Islands or during a measured frame, the flight
stops rather than swapping ground under the aircraft. Resizing to an
unsupported drawing buffer can trigger this even while airborne.
**Restart flight** starts a regular stock flight. Reopen Dispatch for a freshly
checked measured flight. The stock ocean and nearby building positions
do not change. This is a simulator scenery option, not an airport,
navigation or current tide product.

## Checks

The [combined-build receipt](wood-islands-dry-flight.json) records an
ordinary 960 × 600 departure with the new terrain, plus the cold stock
control. Separate 1200 × 760 and 1280 × 720 runs exercised an unsupported
resize and the actual restart button. These runs do not establish
performance on every browser or every supported display size.

[Dispatch control check](wood-islands-dispatch-control.json): selecting the
harbour departure alone made no data request. The Preview and Use original
buttons both reloaded the same departure and kept the other supported
query settings.
