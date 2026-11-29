# Three mapped crossings near St. Dunstan’s: stock visibility hold

Three marked crossings in the dated map matched physical road panels near the basilica. The original game still draws its existing 22 crossings. The new three are **not installed**: they had too little visible pavement in both fixed views of the normal Charlottetown waterfront departure.

| Genuine neutral Chase | Closed projected road aperture per candidate | Actual old road-role pixels per candidate |
| --- | --- | --- |
| 18.022 s | 8 / 9 / 6 | 0 / 0 / 0 |
| 22.011 s | 10 / 13 / 7 | 1 mixed / 0 / 0 |

The aircraft advanced 211.2 m between the two captures. The first value at 22.011 s is one partly covered raster pixel from a marked zebra location, not one complete stripe or a marker painted by the game. None of the three areas had even one fully covered original pixel. The projected apertures themselves were tiny, and the original streamed scene further limits coverage; this run does not identify which pixels were blocked by which buildings or vegetation.

The selection kept the three closest independently eligible ways in the previously specified 330 m area, with the original maximum of 12 physical paint slots. Offline replay kept all nine old records on the relevant road tile, the other tiles, geometry and current GPU vertex layout unchanged. In the old-only flight, no RGB marker leaked beyond original pavement support and full alpha, matched original/restore and draw order were exact. A first run refused before acquiring either image because its observer looked for the road mesh under the wrong scene parent. The repaired observer followed the real unchanged road group; the time windows, route, selected roles and no-release result remain fixed.

[Scope and dated data](../../../data/odbl/charlottetown-core-crossing-study/) · [Original-only observation](native.json) · [Independent native role and geographic replay](independent-native.json) · [Reproduce](../../../tools/qa/mapped-crossings-capital/)
