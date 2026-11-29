# Historic crosswind pavement · Prince Edward Island

This is a **scenery** observation, not an aerodrome chart. The only accepted observation is the larger pair on the simulation's Charlottetown 10 end. No photo pixels are distributed.

* **Authority.** [Natural Resources Canada, LiDAR Point Clouds (CanElevation Series)](https://open.canada.ca/data/en/dataset/7069387e-9986-4297-9f55-0288e9676947), PEI 2020, [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Eight named public COPC objects, object lengths, multipart ETags, exact byte intervals and interval SHA-256s are in [study-ranges.json](fixtures/study-ranges.json). The acquisition year is from the project, not reconstructed from GPS week-time or the server’s modification date.
* **Registration.** The existing three runway lines and the game's metric frame were frozen before inspecting returns. [The original 10/28 registration](../../../docs/qa/charlottetown-runway-28.md) documents the separate OSM map line and current game's declared strip size. Neither the strip, its thresholds nor its solver was refitted. Common geographic points were transformed from EPSG:2961 into the existing game frame. The small affine approximation used for conservative queries is not used as the final point registration.
* **No selective successes.** The six ends, dimensions, symmetry, controls, source families and disjoint training/validation split were fixed in [the protocol](LOCK.md). The [stock inspection clarification](ERRATA.md) records why this is a replacement, not extra paint. Duplicated cross-fold GPS pulses would be rejected in both folds; none occurred among the selected first returns. Pooled count: 1,157,174 distinct first-return records. The large and small groups at the CYYG 10 end were the only geometric pairs reaching validation. Only the larger pair passed. A strict 80% minimum quarter veto is applied alongside the base scorer. All six outcomes and actual rejection fields are [retained](fixtures/feasibility.json).
* **What it observed.** The two frozen rectangles run from station 299 to 344 m. Transverse limits −18.75…−9.75 m and +8…+17 m are relative to the existing simulated strip. The larger pair contains 161 and 147 held 1 m cells (1,077 and 943 laser returns). Every such cell exceeds its same-line pavement control P80; the two raw median differences are 18.91 and 17.71 times the local pavement IQR. All four station and width quarters pass. Both share **one** source line, ID 27575; this is not temporal or multitrack validation. Shifts smaller than a source pixel/observation bin are not survey accuracy. Two narrow 448 m boxes had unresolved width quarters and remain unmodeled.
* **Independent reference.** The [GeoREACH Lab at UPEI](https://projects.upei.ca/geolab/resources/pei-map-resources/aerial-photo-surveys/) supplies a 2020 georectified [Government of PEI aerial layer](https://www.arcgis.com/home/item.html?id=2e9d3e4ce0c548a19cba5327607a4754). It shows two long, pale, filled rectangles in the LiDAR-derived locations. Median luminance in fixed interiors is about 69/73 code values brighter than adjacent pavement. This was an independent visual check, never a texture or a source of fitted coordinates. The markers are not evidence of current condition, practice or official painted dimensions.

## Replay

The metadata-only check needs Python 3 and writes nothing:

```sh
python tools/geodata/cyyg10-white-blocks/replay.py /tmp/unused
```

The full census needs Python, NumPy, SciPy, pyproj, laspy with lazrs and Pillow. Create an empty output folder on a filesystem with about 100 MB free. The source reader checks the matching object and range SHA before accepting any body, requesting about 53 MB across eight objects, not whole provincial point clouds. Use the same package versions if searching for exact compressed bytes; the default decision replay checks the numerical outcomes. Optional `--reference` downloads two dated public reference JPEGs to your local work folder only; an image-service change is not new evidence.

```sh
python tools/geodata/cyyg10-white-blocks/replay.py /tmp/pei-runway-replay --survey --reference
```

The official tile-index subset with the eight selected URLs is already pinned. To regenerate the spatial query independently, place `runtime.json` in a work folder and run `tiles.py WORK NRCan-official-COPC-index.zip` using GDAL's Python driver. Never treat a rejected group or unscreened visual as surveyed paint.
