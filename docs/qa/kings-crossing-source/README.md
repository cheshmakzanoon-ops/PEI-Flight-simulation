# Kings County: what the crossing data can support

The signed road network shows road centrelines. It does not by itself say whether paint exists, where a crossing runs, or which style it uses. The renderer’s existing [mapped crossing layer](../mapped-crossings.md) continues to show the original 22 approved markings; this review does not add any in Kings County.

| Fixed search around an existing landmark | Crossing nodes in the dated map | Declared crossing footways | Passed existing source and geometry rules |
| --- | ---: | ---: | ---: |
| Georgetown, 350 m around the courthouse | 0 | 0 | 0 |
| Souris, 375 m around the Main Street study | 0 | 0 | 0 |
| Montague, 350 m around the hall | 2 | 0 | 0 |

At Montague, one node says only that markings exist and the other labels zebra bars. Neither is connected to a mapped crossing footway in this dataset. Without a matched footway and the same declared style, the map cannot control the direction and position of paint well enough. Nothing was rejected for geometry in those three areas because no record reached that stage. This is an evidence gap, **not** a finding that those towns have no marked crossings.

The original province-wide replay processed 2,220 crossing nodes and 1,550 crossing footways, qualified 462 before the local cohort filters, and regenerated all 22 shipped records and their actual road-buffer registrations unchanged. These are counts from a dated extract, not a live travel or safety guide. The [source result](source-result.json) does not include imagery.

**Source:** [Geofabrik’s November 1, 2026 PEI OpenStreetMap extract](https://download.geofabrik.de/north-america/canada/prince-edward-island/). Adapted evidence © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/); see also [the existing project attribution](../../../data/odbl/mapped-crossings/README.md). The separate official roads retain their [Canada open license](https://open.canada.ca/en/open-government-licence-canada). No raw extract ships with the game.
