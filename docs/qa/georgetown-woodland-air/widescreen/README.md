# Georgetown woodland: the 1,280 × 720 Chase view

![Matched native views of the original trees and the optional distant woodland lighting](actual-chase.webp)

The [existing distant woodland option](../flight/) now works in a **1,280 × 720 game viewport at 1× device pixel ratio**, with WebGL 2 and four-sample antialiasing. In **Georgetown harbour · low pass**, choose **Preview Georgetown distant woodland**, wait for Ready, and take off in Chase. Without that choice, Standard draws the original trees. The 1,200 × 760 and 960 × 608 high-density profiles remain supported; this does not enable every 16:9 size.

| Actual Chase time | Visible original woodland pixels | Fully covered pixels with more than two levels of color change | Changes outside the woodland |
| --- | ---: | ---: | ---: |
| 14.089 s | 11,816 | 9,620 | 0 |
| 18.044 s | 23,290 | 18,997 | 0 |

The trusted flight advanced 199.4 m between views. Like the previous formats, the same real woodland shader softens one distant belt using the atmosphere's height and distance. Geometry, current canopy atlas, terrain, aircraft, shadows, and transparency remain unchanged. The independent replay compared two distinct active WebGL programs and authentic streamed geometry on the same camera. No performance or photograph-based model claim.

An exact width, height and device-ratio match is required for this new format when the renderer submits a frame. Changing to another size while flying, including another supported size, switches this flight back to the original appearance. Returning to the old dimensions does not turn it back on. To use a different format, reload at that format and start another ready flight. The actual uninstrumented checks exercised the visible opt-in, one-pixel and other-supported-size transitions, a live pixel-ratio change and incorrect startup size/ratio.

[Native frames](native.json) · [Independent source and camera replay](independent-native.json) · [Uninstrumented controls](viewport-controls.json) · [Reproduce](../../../../tools/qa/georgetown-wide-viewport/)
