# North Cape lighthouse low pass

In Standard, choose **North Cape · lighthouse low pass** in Dispatch. If you
want the modeled lighthouse, wait until **North Cape lighthouse preview ready**
appears, then choose **Begin flight** and stay in Chase. Starting sooner,
starting from the Atlas, or using an unsupported renderer keeps the original
scenery. After losing the verified ground, changing to another camera or
restarting, return to Dispatch for a new check.

**Use original scenery** in Dispatch keeps the same offshore course without
loading the lighthouse. Use **Show Standard lighthouse** to restore it, or add
the bare comparison flag `?departure=northcape-light-low&stockNorthCapeLight`.
The existing explicit `?departure=northcape-light-low&northCapeLightPreview`
link still opens the same course. The separate North Cape wind-farm departure
and its ordinary turbine scene remain unchanged.

The baseline tower and lantern glazing use the
[original art and terrain source notes](../../tools/art/north-cape-lighthouse/).
The model is aligned to a tower-shaped cluster in the archived CanElevation
surface, distinct from the taller nearby mast. That cluster is not a surveyed
foundation or compass orientation. The tower is seated on the inland side of
the existing signed regular visual terrain. This is approximate, historical
simulator scenery, not navigation information. It does not change the original
terrain, collision, roads, buildings, water, or wind treatment. There is no
working light, exterior ground shadow, new imagery, or in-game measurement
layer.

## Actual Standard flight evidence

The current build flew the unchanged offshore course from its actual 57 m,
270° departure with the pilot's inputs neutral. Captures are 1,080×700 at
1×, with native WebGL2 four-sample coverage. At each true Chase frame the
same renderer compared its completed draw with just the two lighthouse
submissions suppressed. These distances are travel from spawn, not range to
the model.

| Travel | Strong RGB changes | Pixels with lantern-glass contribution | Added draws / triangles |
|---|---:|---:|---:|
| 287.973 m | 921 | 48 | 2 / 3,924 |
| 407.799 m | 3,282 | 159 | 2 / 3,924 |
| 611.858 m | 0 | 0 | 0 / 0 |

All visible changes stayed inside independently reconstructed projections of
the original art. The alpha channel, exterior pixels, old ground draw and
two same-frame restorations were exact. A separate opaque-foreground test
hid both submitted lighthouse meshes without leaving a pixel behind. The
exit is normal out-of-view culling, not a tested transition to the separate
middle-distance mesh. These are local scene facts, not hardware timing.

![Same original Chase paint, stock on the left and the original lighthouse inserted on the right, unscaled close crop](../../tools/qa/north-cape-standard-proof/north-cape-407-native-pair.webp)

See [the frozen gate](north-cape-lighthouse-standard-gate.md),
[the native captures and checked poses](../../tools/qa/north-cape-standard-proof/native-v2-receipt.json)
and [the independent pixel, geometry and foreground replay](../../tools/qa/north-cape-standard-proof/independent-native-v2.json).
The [older explicit-preview record](../../tools/art/north-cape-lighthouse/ordinary-route/)
remains historical evidence, not this release's proof.


## Lifecycle and original-scene fallbacks

The [unmodified compiled browser check](../../tools/qa/north-cape-standard-proof/compiled-dispatch-receipt.json)
covered a real return from Cockpit to a fresh Chase departure, the stock
button without a lighthouse download until restored, the same-route Atlas
start, a synthetic click and a deliberately delayed asset. The ordinary
wind-farm route retained its 16 registered turbines and made no lighthouse
request. The latter three early/alternate start cases did not acquire the
model during an ongoing flight.

On two real native trials both original materials used their exact warmed
program handles. A [nested foreign zero-intensity light](../../tools/qa/north-cape-standard-proof/nested-zero-light-fault.json)
or [bit-identical temporary ground-buffer replacement](../../tools/qa/north-cape-standard-proof/bit-identical-ground-fault.json)
removed both materials before the affected real paint. The rest of the
scene and flight continued, and restoring the source alone did not mount
the model again during the same flight. Read the [offline stock facet
audit](../../tools/qa/north-cape-standard-proof/stock-seat-v2.json) for the
exact 20151 receiver face and the separation between the old visible
ground used for seating and the unchanged flight surface.
