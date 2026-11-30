# Broadway west sidewalk · matched flight, appearance rejected

A detached comparison from four real first crossings, using the simulator’s
existing optional downward Scenery lens. **Left is original. Right is the
rejected surface.** Images are cropped at original pixel scale, with no
resampling or color correction. This comparison is not in the player.

| Real distance | Original / candidate | Clean strong pixels |
| --- | --- | ---: |
| 128.56 m | [View](126-actual-pair-1x.png) | 1,128 |
| 133.57 m | [View](132-actual-pair-1x.png) | 1,250 |
| 182.00 m | [View](181-actual-pair-1x.png) | 2,427 |
| 187.01 m | [View](187-actual-pair-1x.png) | 2,482 |

The mapped pedestrian line is visibly clear of the modeled road, and the
verge reads as separate between them. A fresh, signed old-terrain and
shape witness preceded each render. The comparison retained the original
198 / 198 / 197 / 197 ordered draw submissions and added one path draw only
in the labeled arms. The original, neutral and restoration images agreed
exactly. No changes escaped the independently checked path aperture or
modified alpha. Existing transparent shade can still fall over the path
and was excluded from the clean counts.

The appearance failed. The finish reads as a chalk line, and its far end
breaks sharply at the modeled boundary. Median brightness in the clean
path samples was about 163–165 on a 0–255 scale. The same original ground
was about 70–72. Visibility does not establish that the real path was
surveyed to this width, that its surface is concrete, or that it belongs
in the player. The next surface must reduce glare, preserve the existing
shape and road clearance, and pass a separate matched comparison.

[Independent full-frame score and native checks](INDEPENDENT-NATIVE.json) ·
[Crop coordinates and hashes](CROPS.json)

Exact raw receipt SHA-256:
`2acf8aae501d3784610952daded46cb1267c7a9e8f2387d46488f573eefe260f`.
An earlier technical attempt stopped before Start and produced no frames.
