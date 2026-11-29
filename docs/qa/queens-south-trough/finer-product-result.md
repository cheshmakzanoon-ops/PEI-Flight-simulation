# Queens inland trough: finer-grid check, not released

**The proposed contours stay out of the game.** The frozen 16 m overview-derived model matched the 2020 one-metre product much better than the original renderer. Its error nevertheless exceeded two limits specified before the fine heights were read. No scenery, terrain or wheel contact changes here.

| Check against the same one-metre grid | Original | Detached proposal | Proposed mesh requirement |
| --- | ---: | ---: | --- |
| 90th-percentile absolute height error | 2.051 m | 0.747 m | At most 0.400 m and 68% of original |
| Median signed height error | +1.148 m | +0.204 m | Absolute value at most 0.150 m |
| Mean absolute height error | 1.227 m | 0.315 m | No parent mean error may rise by over 0.150 m |

All 2,646 preselected native raster centres were valid: paired medians represented 2,270 separate one-metre metric bins in 38 fixed windows. No location, interpolation rule, elevation offset, source or pass threshold changed after scoring. The descriptive interior-core result was 0.359 m absolute P90; the taper result was 0.816 m. The **whole** registered area is the decision, not whichever portion scored better. The stock terrain remains at this location.

The exact same 30 selected perimeter edges are uncut, but that alone does not make the interior strip stationary. The proposed drawing is already 0.129 m lower than the original at a checked point 1.99 m inward. Preserving each of the complete original triangles that touches the closed rim would protect all 38 faces and leave no interior face to modify. This failed design is not an argument for weakening the collar or touching neighboring fields. Ground contact is a separate release gate.

**Source:** Natural Resources Canada’s [High Resolution Digital Elevation Model](https://open.canada.ca/data/dataset/957782bf-847c-4644-a757-e383c0057995), exact Prince Edward Island 2020 one-metre bare-earth project object, in CGVD2013. Contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). The 16 m overview and 1 m grid may share survey inputs. This is consistency against the finer product, not independent acquisition, contemporary accuracy certification, or navigation data. The bounded run read seven byte ranges totaling 2,148,236 bytes. No raster, imagery or individual heights are published.

[Complete aggregate result and publicly identifiable source custody](finer-product-result.json) · [Rules fixed before reading values](../../../tools/art/queens-south-trough/reference/protocol.md) · [Offline tests](../../../tools/art/queens-south-trough/reference/README.md) · [Original native scene](stock-native.md)
